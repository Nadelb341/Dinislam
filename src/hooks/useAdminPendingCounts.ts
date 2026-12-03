import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import { fetchLoginTrouble } from '@/lib/loginTrouble';
import { compterRendusEnAttente } from '@/lib/correctionsDevoirsLibres';

interface AdminPendingCounts {
  registrations: number;
  sourates: number;
  nourania: number;
  /** ☑️ Lignes Nourania cochées par les élèves, à valider (2026-11-15) */
  nouraniaLignes: number;
  invocations: number;
  messages: number;
  homework: number;
  /** 📝 Rendus de devoirs libres à corriger (tuile à part dans Corrections, 2026-12-03) — PAS comptés dans `homework` */
  devoirsLibres: number;
  recitations: number;
  /** Audios des 99 noms en attente (ligne à part du bouclier, 2026-10-23) */
  allahNames: number;
  /** Exercices et demandes de validation d'Alphabet en attente */
  alphabet: number;
  /** Élèves qui n'arrivent pas à se connecter (pastille sur « Élèves ») */
  loginTrouble: number;
  /** 👨‍👩‍👧 Liens parent ↔ enfant demandés par un parent, à confirmer (pastille sur « Élèves », 2026-11-18) */
  parentLinks: number;
  total: number;
}

const VIDE = { registrations: 0, sourates: 0, nourania: 0, nouraniaLignes: 0, invocations: 0, homework: 0, devoirsLibres: 0, recitations: 0, allahNames: 0, alphabet: 0, parentLinks: 0 };

export const useAdminPendingCounts = (): AdminPendingCounts => {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  // Réutilise le même compteur que l'icône ✉️ du header (même requête exacte côté admin) —
  // évite d'avoir deux requêtes indépendantes qui peuvent afficher des chiffres différents.
  const { unreadCount: messagesCount } = useUnreadMessages();

  const { data } = useQuery({
    queryKey: ['admin-pending-breakdown'],
    queryFn: async (): Promise<Omit<AdminPendingCounts, 'messages' | 'total' | 'loginTrouble'>> => {
      if (!user) return { ...VIDE };

      const [reg, sou, nou, hw, rec, names, alpha, inv, lignes, liens] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('is_approved', false),
        supabase.from('sourate_validation_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('nourania_validation_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        // 📝 2026-12-03 : les rendus en attente AVEC le type du devoir → « Devoirs » et « Devoirs libres » comptés à part
        supabase.from('devoirs_rendus').select('statut, devoir:devoirs(type)').eq('statut', 'rendu'),
        supabase.from('sourate_recitations').select('*', { count: 'exact', head: true }).eq('status', 'pending').not('sourate_id', 'is', null),
        supabase.from('sourate_recitations').select('*', { count: 'exact', head: true }).eq('status', 'pending').not('allah_name_id', 'is', null),
        supabase.from('alphabet_submissions').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        // 2026-11-15 : les invocations envoyées n'étaient jamais comptées (0 écrit en dur) alors que 2 attendaient
        supabase.from('invocation_validation_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('nourania_lignes_faites').select('*', { count: 'exact', head: true }).is('valide_le', null),
        supabase.from('parent_links').select('*', { count: 'exact', head: true }).eq('confirme', false),
      ]);

      const { homework: h, devoirsLibres } = compterRendusEnAttente(hw.data || []);
      const r = reg.count || 0, s = sou.count || 0, n = nou.count || 0, rc = rec.count || 0;
      return { registrations: r, sourates: s, nourania: n, nouraniaLignes: lignes.count || 0, invocations: inv.count || 0, homework: h, devoirsLibres, recitations: rc, allahNames: names.count || 0, alphabet: alpha.count || 0, parentLinks: liens.count || 0 };
    },
    enabled: !!user && isAdmin,
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!user || !isAdmin) return;
    const channel = supabase.channel('admin-pending-breakdown')
      // 📱 2026-11-07 (audit ZAT) : PAS « * » — chaque élève connecté réécrit son profil chaque minute (« je suis en ligne »),
      // ce qui relançait ces comptages ≈ 200 fois/min pendant un cours. On n'écoute que les inscriptions (le reste : relu toutes les 30 s).
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'profiles' }, () => queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] }))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: 'is_approved=eq.false' }, () => queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sourate_validation_requests' }, () => queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'nourania_validation_requests' }, () => queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'devoirs_rendus' }, () => queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'parent_links' }, () => queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sourate_recitations' }, () => queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] }))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'alphabet_submissions' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] });
        queryClient.invalidateQueries({ queryKey: ['admin-alphabet-submissions'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, isAdmin, queryClient]);

  // Pastille de « Élèves » : seulement les élèves qui n'arrivent pas à se connecter (choix de Nadia 2026-10-07 ;
  // les élèves sans notifications ne comptent plus ici, ils restent dans bouclier › Notifs)
  const { data: loginTroubleData } = useQuery({
    queryKey: ['admin-login-trouble'],
    queryFn: fetchLoginTrouble,
    enabled: !!user && isAdmin,
    refetchInterval: 5 * 60 * 1000,
  });
  const loginTrouble = loginTroubleData?.length ?? 0;

  const base = data || VIDE;
  return {
    ...base,
    messages: messagesCount,
    loginTrouble,
    // Chiffre rouge du bouclier. Les messages non lus n'y sont plus (2026-11-15, Nadia : « j'ai déjà l'enveloppe dans le header »)
    total: base.registrations + base.sourates + base.nourania + base.nouraniaLignes + base.invocations + base.homework + base.devoirsLibres + base.recitations + base.allahNames + base.alphabet + base.parentLinks + loginTrouble,
  };
};
