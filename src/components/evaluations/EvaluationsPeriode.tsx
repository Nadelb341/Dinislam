import { useQuery } from '@tanstack/react-query';
import { untypedDb } from '@/lib/untypedDb';
import { matiereOf } from '@/lib/devoirMatieres';
import { formatNote, jjmm, moyenneEvaluations, noteFinale, type Evaluation, type NoteEleve } from '@/lib/evaluations';

/**
 * 🏅→📊 17/12 (Nadia, « oui ») : les notes d'évaluation publiées de la période remontent dans le Bilan trimestriel.
 * Liste + moyenne, et un bouton pour la mettre comme note du bilan (l'enseignante garde la main).
 */
export default function EvaluationsPeriode({ eleveId, debut, fin, onUtiliser }: { eleveId: string; debut: string; fin: string; onUtiliser: (note: string) => void }) {
  const { data = [] } = useQuery({
    queryKey: ['evaluations-periode', eleveId, debut, fin],
    queryFn: async () => {
      const { data: notes } = await untypedDb.from('evaluation_notes').select('*').eq('eleve_id', eleveId);
      const ids = (notes || []).map((n) => n.evaluation_id);
      if (!ids.length) return [];
      const { data: evs } = await untypedDb.from('evaluations').select('*').in('id', ids).eq('publie', true).gte('date_eval', debut).lte('date_eval', fin).order('date_eval');
      return ((evs || []) as Evaluation[]).map((ev) => {
        const n = (notes as NoteEleve[]).find((x) => x.evaluation_id === ev.id)!;
        return { ev, absent: n.absent, valeur: n.absent ? null : noteFinale(ev.criteres, n.points || {}, n.note) };
      });
    },
  });
  if (!data.length) return null;
  const moyenne = moyenneEvaluations(data.map((d) => d.valeur));
  return (
    <div data-evaluations-periode className="space-y-1.5 rounded-xl border-2 border-amber-300 bg-amber-50 p-2.5 dark:border-amber-800 dark:bg-amber-950/30">
      <p className="text-sm font-extrabold">🏅 Notes d'évaluation de la période</p>
      <ul className="text-sm">
        {data.map(({ ev, absent, valeur }) => {
          const m = matiereOf(ev.matiere);
          return <li key={ev.id} className="flex justify-between gap-2"><span>{jjmm(ev.date_eval)} · {m.emoji} {m.label}</span><b>{absent ? 'Absent(e)' : valeur === null ? '—' : `${formatNote(valeur)}/20`}</b></li>;
        })}
      </ul>
      {moyenne !== null && (
        <button type="button" onClick={() => onUtiliser(formatNote(moyenne))} className="rounded-full border-2 border-amber-500 bg-white px-3 py-1 text-xs font-bold text-amber-900 dark:bg-transparent dark:text-amber-100">
          Mettre la moyenne ({formatNote(moyenne)}/20) comme note du bilan
        </button>
      )}
    </div>
  );
}
