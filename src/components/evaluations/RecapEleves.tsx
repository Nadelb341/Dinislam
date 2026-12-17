import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react';
import { untypedDb } from '@/lib/untypedDb';
import { matiereOf } from '@/lib/devoirMatieres';
import { evolution, formatNote, historiqueEleves, jjmm, type Evaluation, type NoteEleve } from '@/lib/evaluations';
import { cn } from '@/lib/utils';

/**
 * 📋 Récapitulatif (17/12 nuit, Nadia : « je ne sais pas à qui j'ai donné les notes »).
 * Une carte par élève déjà noté (les autres n'apparaissent pas). On la touche : l'historique par matière,
 * dans l'ordre des dates, avec ↗︎ ↘︎ pour voir l'évolution. Toucher une note ouvre cette évaluation.
 */
export default function RecapEleves({ evaluations, noms, onOuvrir }: { evaluations: Evaluation[]; noms: Map<string, string>; onOuvrir: (evalId: string) => void }) {
  const { data: notes = [] } = useQuery({
    queryKey: ['evaluations-admin', 'notes'],
    queryFn: async () => {
      const { data, error } = await untypedDb.from('evaluation_notes').select('*');
      if (error) throw error;
      return (data || []) as NoteEleve[];
    },
  });
  const [ouvert, setOuvert] = useState<string | null>(null);
  const recap = historiqueEleves(evaluations, notes)
    .map((r) => ({ ...r, nom: noms.get(r.eleveId) ?? 'Élève' }))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  if (!recap.length) return null;

  return (
    <section data-recap-eleves className="space-y-2">
      <h3 className="rounded-xl bg-white px-3 py-2 text-lg font-extrabold shadow-sm dark:bg-slate-900">📋 Récapitulatif par élève <span className="text-sm font-normal text-muted-foreground">({recap.length} élève{recap.length > 1 ? 's' : ''} noté{recap.length > 1 ? 's' : ''})</span></h3>
      <div className="grid gap-2 md:grid-cols-2">
        {recap.map((r) => {
          const estOuvert = ouvert === r.eleveId;
          const total = r.matieres.reduce((n, m) => n + m.points.length, 0);
          return (
            <div key={r.eleveId} data-carte-eleve className="rounded-xl border-2 border-sky-300 bg-white p-2.5 shadow-sm dark:border-sky-800 dark:bg-slate-900">
              <button type="button" onClick={() => setOuvert(estOuvert ? null : r.eleveId)} aria-expanded={estOuvert} className="flex w-full items-center gap-2 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold [overflow-wrap:anywhere]">👤 {r.nom}</span>
                  <span className="block text-xs text-muted-foreground">
                    {r.matieres.map((m) => `${matiereOf(m.matiere).emoji} ${m.moyenne === null ? '—' : `${formatNote(m.moyenne)}/20`}`).join(' · ')} · {total} note{total > 1 ? 's' : ''}
                  </span>
                </span>
                <ChevronDown aria-hidden className={cn('h-5 w-5 shrink-0 transition-transform', estOuvert && 'rotate-180')} />
              </button>
              {estOuvert && (
                <div className="mt-2 space-y-2 border-t pt-2">
                  {r.matieres.map((m) => {
                    const mat = matiereOf(m.matiere);
                    return (
                      <div key={m.matiere} data-historique-matiere className="rounded-lg bg-sky-50 p-2 dark:bg-sky-950/40">
                        <p className="text-sm font-extrabold">{mat.emoji} {mat.label}{m.moyenne !== null && <span className="font-normal text-muted-foreground"> · moyenne {formatNote(m.moyenne)}/20</span>}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {m.points.map((p, i) => (
                            <span key={p.evalId} className="flex items-center gap-1">
                              {i > 0 && <span className="text-sm font-bold text-sky-700 dark:text-sky-300">{evolution(m.points[i - 1].valeur, p.valeur)}</span>}
                              <button type="button" onClick={() => onOuvrir(p.evalId)} title="Ouvrir cette évaluation"
                                className="rounded-lg border bg-white px-2 py-0.5 text-xs dark:bg-slate-900">
                                <span className="text-muted-foreground">{jjmm(p.date)}</span>{' '}
                                <b>{p.absent ? 'Abs.' : p.valeur === null ? '—' : formatNote(p.valeur)}</b>
                                {!p.publie && <span title="Brouillon, pas encore visible"> 📝</span>}
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
