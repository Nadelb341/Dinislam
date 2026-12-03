import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { accesDe, fermerATous, ouvrirATous, type Acces } from '@/lib/cartesAcces';
import { enregistrerAcces } from '@/lib/cartesAccesEnregistrer';
import { useCartesAcces, useAccesEnAttente, rafraichirCartes } from '@/hooks/useCartesAcces';

export type CarteModule = Tables<'learning_modules'>;
type Visibilite = { module_id: string; visibility_type: string; user_ids: string[]; group_ids: string[] };

/**
 * 🗂️ Les cartes (learning_modules) + qui les voit (module_visibility), partagées par l'accueil et le menu du bas
 * (03/12, Nadia : les grandes cartes de l'accueil sont retirées, leurs fonctions passent dans le menu du bas).
 * Même clé que l'ancienne grille → une seule lecture, mise à jour en direct par RealtimeSync (clé « learning-modules »).
 */
export function useModulesAccueil(isAdmin: boolean) {
  const modules = useQuery({
    queryKey: ['learning-modules', isAdmin],
    queryFn: async () => {
      // Toutes les cartes : le filtrage (ouverte à qui ?) se fait sur l'appareil avec la règle unique `carteOuverte`
      const { data, error } = await supabase.from('learning_modules').select('*').order('display_order');
      if (error) throw error;
      return data || [];
    },
  });
  const visibilite = useQuery({
    queryKey: ['module-visibility'],
    queryFn: async () => {
      const { data } = await supabase.from('module_visibility').select('*');
      return (data || []) as Visibilite[];
    },
  });
  const visibilityMap = useMemo(() => Object.fromEntries((visibilite.data || []).map((v) => [v.module_id, v])) as Record<string, Visibilite>, [visibilite.data]);
  const accesCarte = useCallback((m: CarteModule): Acces => accesDe(m, visibilityMap[m.id]), [visibilityMap]);
  return { modules: modules.data, refetchModules: modules.refetch, visibilityMap, refetchVisibility: visibilite.refetch, accesCarte };
}

/**
 * ⋮ Tout ce que l'enseignante faisait avec le menu ⋮ et le glisser des grandes cartes de l'accueil (03/12) :
 * vu par N élèves, ouvrir / fermer à tout le monde, ranger (display_order). Rien n'est chargé pour un élève.
 */
export function useGestionCartes(isAdmin: boolean) {
  const queryClient = useQueryClient();
  const base = useModulesAccueil(isAdmin);
  const { modules } = base;

  // 👁️ Élèves différents qui ont ouvert chaque carte ces 7 derniers jours (idée B du 2026-10-27)
  const { data: visitesParCarte = {} } = useQuery({
    queryKey: ['module-visits', 'week'],
    enabled: isAdmin,
    queryFn: async () => {
      const since = new Date(Date.now() - 6 * 86400000);
      const day = `${since.getFullYear()}-${String(since.getMonth() + 1).padStart(2, '0')}-${String(since.getDate()).padStart(2, '0')}`;
      const { data, error } = await supabase.from('module_visits').select('module_id, user_id').gte('day', day);
      if (error) throw error;
      const sets: Record<string, Set<string>> = {};
      for (const r of data || []) (sets[r.module_id] ??= new Set()).add(r.user_id);
      return Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v.size])) as Record<string, number>;
    },
  });

  // 🌍 / 🔒 Ouvrir ou fermer une carte à tout le monde. 2026-11-11 : passe par « Qui voit quoi » (journal, notification
  // seulement aux élèves qui gagnent la carte, hors ligne gardé puis envoyé)
  const acces = useCartesAcces(isAdmin);
  useAccesEnAttente(isAdmin);
  const basculerTous = useCallback(async (id: string, ouvrir: boolean) => {
    const c = acces.cartes.find((x) => x.id === id);
    if (!c) { toast.error('Cartes pas encore chargées, réessaie dans un instant'); return; }
    try {
      const r = await enregistrerAcces({ carte: c, avant: c.acces, apres: ouvrir ? ouvrirATous() : fermerATous(), eleves: acces.eleves, nomGroupe: acces.nomGroupe, nomEleve: acces.nomEleve });
      rafraichirCartes(queryClient);
      if (r === 'en_attente') toast.info('📡 Hors connexion : gardé sur cet appareil, envoyé au retour du réseau');
      else if (r === 'ok') toast.success(ouvrir ? `🌍 « ${c.title} » ouverte à tout le monde` : `🔒 « ${c.title} » fermée à tout le monde`);
    } catch (e) {
      toast.error(`Pas enregistré : ${(e as Error).message}`);
    }
  }, [acces.cartes, acces.eleves, acces.nomGroupe, acces.nomEleve, queryClient]);

  // ↕️ Ranger les cartes (avant : appui long + glisser dans la grille, 2026-10-27) : même enregistrement de display_order
  const enregistrerOrdre = useCallback(async (order: CarteModule[]) => {
    const updated = order.map((m, i) => ({ ...m, display_order: i }));
    queryClient.setQueryData(['learning-modules', isAdmin], updated);
    const results = await Promise.all(updated.map((m) => supabase.from('learning_modules').update({ display_order: m.display_order }).eq('id', m.id)));
    if (results.some((r) => r.error)) {
      queryClient.invalidateQueries({ queryKey: ['learning-modules'] });
      toast.error('Erreur lors de la mise à jour');
      return false;
    }
    queryClient.invalidateQueries({ queryKey: ['cartes-acces'] });
    return true;
  }, [isAdmin, queryClient]);
  const reorderModules = useCallback(async (newOrder: CarteModule[]) => {
    const before = modules ? [...modules] : null;
    if (!(await enregistrerOrdre(newOrder))) return;
    // ↩️ Pendant quelques secondes, on peut remettre l'ordre d'avant (idée C, 2026-10-27)
    toast.success('Ordre mis à jour', {
      duration: 8000,
      action: before ? { label: '↩️ Remettre l\'ordre d\'avant', onClick: () => { void enregistrerOrdre(before).then((ok) => ok && toast.success('Ordre d\'avant remis')); } } : undefined,
    });
  }, [modules, enregistrerOrdre]);
  /** ⬅️ / ➡️ Déplacer une carte d'une place (menu ⋮ du menu du bas) */
  const deplacer = useCallback((id: string, sens: -1 | 1) => {
    if (!modules) return;
    const i = modules.findIndex((m) => m.id === id);
    const j = i + sens;
    if (i < 0 || j < 0 || j >= modules.length) return;
    const ordre = [...modules];
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
    void reorderModules(ordre);
  }, [modules, reorderModules]);

  return { ...base, visitesParCarte, basculerTous, reorderModules, deplacer };
}
