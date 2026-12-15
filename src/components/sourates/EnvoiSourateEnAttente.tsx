import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { AudioPrive } from '@/components/shared/FichiersPrives';

/**
 * 🎙️ 15/12 (Nadia) : sous les 3 cartes de la sourate, l'élève revoit la DERNIÈRE récitation de la sourate entière
 * qu'il a envoyée (« Envoyer ma récitation ») et où elle en est :
 * « ⏳ En attente de réponse de ton professeur », puis la réponse (fond rouge clair) ou « ✅ Validée ».
 * Même requête (même clé de cache) que la liste « Mes récitations envoyées » : se met à jour dès l'envoi.
 * 🔒 Règle 17 : seulement SES envois (student_id = lui).
 */
function etatEnvoi(status: string | null | undefined): 'attente' | 'corrigee' | 'validee' {
  if (status === 'validated') return 'validee';
  if (status === 'corrected') return 'corrigee';
  return 'attente';
}

export default function EnvoiSourateEnAttente({ sourateId }: { sourateId: string }) {
  const { user } = useAuth();
  const { data: recitations } = useQuery({
    queryKey: ['student-recitations', sourateId, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('sourate_recitations').select('*')
        .eq('sourate_id', sourateId).eq('student_id', user!.id).is('verset', null)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });
  const r = recitations?.[0];
  if (!r) return null;
  const etat = etatEnvoi(r.status);
  return (
    <section aria-label="Ma récitation envoyée" className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-3 space-y-2 dark:border-rose-800 dark:bg-rose-950/30">
      <p className="text-sm font-extrabold text-foreground">🎙️ Ma récitation envoyée le {new Date(r.created_at).toLocaleDateString('fr-FR')}</p>
      <AudioPrive src={r.audio_url ?? undefined} controls preload="none" className="w-full" />
      {etat === 'attente' && (
        <p className="rounded-xl bg-amber-100 px-3 py-2 text-center text-sm font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">⏳ En attente de réponse de ton professeur</p>
      )}
      {etat === 'validee' && (
        <p className="rounded-xl bg-green-100 px-3 py-2 text-center text-sm font-bold text-green-800 dark:bg-green-900/40 dark:text-green-100">✅ Validée par ton professeur</p>
      )}
      {etat === 'corrigee' && (
        <div className="rounded-xl border border-red-300 bg-red-100 p-2 space-y-1 dark:border-red-800 dark:bg-red-950/40">
          <p className="text-sm font-bold text-red-800 dark:text-red-200">📝 Réponse de ton professeur</p>
          {r.admin_comment && <p className="text-sm text-red-900 dark:text-red-100">{r.admin_comment}</p>}
          {r.admin_audio_url && <AudioPrive src={r.admin_audio_url} controls preload="none" className="w-full" />}
        </div>
      )}
    </section>
  );
}
