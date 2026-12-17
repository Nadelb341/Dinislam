/**
 * 🏅 « Note pour évaluation » (Nadia, 16/12) : l'enseignante note chaque élève par critères (modifiables) ou sur 20,
 * avec un mot ; l'élève voit sa dernière note publiée sur l'accueil (au-dessus de « Présence en classe »).
 * Un critère sans note ne s'affiche pas. La note /20 se calcule avec les critères notés, au demi-point.
 */
/** `aide` : l'explication « En savoir + » montrée à l'élève (écrite pour des enfants), modifiable par le professeur */
export type Critere = { id: string; nom: string; max: number; aide?: string };
export type Points = Record<string, number | null | undefined>;
export type Evaluation = { id: string; matiere: string; date_eval: string; group_id: string | null; eleves?: string[] | null; criteres: Critere[]; publie: boolean; publie_le: string | null };
export type NoteEleve = { id: string; evaluation_id: string; eleve_id: string; absent: boolean; points: Points; note: number | null; commentaire: string | null; criteres_actifs?: string[] | null; audio_url?: string | null };

export const CRITERES_DEFAUT: Critere[] = [
  { id: 'memo', nom: 'Mémorisation', max: 8,
    aide: 'Est-ce que tu connais la sourate par cœur ? Tu la récites sans regarder, sans oublier de mot et sans sauter de verset.' },
  { id: 'tajwid', nom: 'Tajwid', max: 6,
    aide: 'Ce sont les règles pour bien réciter le Coran : allonger certaines lettres quand il le faut (les madd), faire résonner le son « nn » dans le nez (la ghunna) et bien t’arrêter à la fin des versets.' },
  { id: 'prono', nom: 'Prononciation', max: 6,
    aide: 'Est-ce que chaque lettre arabe sort du bon endroit de ta bouche ou de ta gorge ? Par exemple, bien faire la différence entre ح et ه, ou entre ق et ك.' },
];

/** L'explication d'un critère : celle écrite par le professeur, sinon celle de départ (anciennes évaluations) */
export const aideCritere = (c: Critere) => c.aide?.trim() || CRITERES_DEFAUT.find((d) => d.id === c.id)?.aide || '';

const estNote = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Les critères qui ont une note pour cet élève (les autres ne s'affichent pas) */
export const criteresNotes = (criteres: Critere[], points: Points) => criteres.filter((c) => estNote(points[c.id]));

/** Note sur 20 : calculée avec les critères notés ; sinon celle tapée par l'enseignante ; sinon rien */
export function noteFinale(criteres: Critere[], points: Points, noteTapee: number | null): number | null {
  const notes = criteresNotes(criteres, points);
  const max = notes.reduce((n, c) => n + c.max, 0);
  if (notes.length && max > 0) {
    const total = notes.reduce((n, c) => n + Math.min(c.max, Math.max(0, points[c.id] as number)), 0);
    return Math.round((total / max) * 20 * 2) / 2;
  }
  return estNote(noteTapee) ? noteTapee : null;
}

export const formatNote = (n: number) => String(n).replace('.', ',');
export const jjmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
/** 17/12 (Nadia) : « Résultat de ton évaluation », la date en petit en dessous */
export const titreEvaluation = () => 'Résultat de ton évaluation';
export const dateLongue = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
/** 17/12 (Nadia) : la carte reste dépliée pendant 3 connexions, puis se replie (on ne voit plus que le titre) */
export const CONNEXIONS_DEPLIEE = 3;
export const estDepliee = (connexions: number) => connexions <= CONNEXIONS_DEPLIEE;
/** ✨ Pluie d'étoiles à partir de 16/20 */
export const pluieEtoiles = (note: number | null) => note !== null && note >= 16;
/** Les critères choisis pour CET élève (null = tous) */
export const criteresEleve = (criteres: Critere[], actifs: string[] | null | undefined) => (actifs ? criteres.filter((c) => actifs.includes(c.id)) : criteres);
/** « 14,5 » ou « 14.5 » tapé → nombre (vide → null) */
export function lireNombre(t: string): number | null {
  const v = t.trim().replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
/** Moyenne des notes d'une période (les absences ne comptent pas), au demi-point */
export function moyenneEvaluations(notes: (number | null)[]): number | null {
  const v = notes.filter((n): n is number => estNote(n));
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 2) / 2 : null;
}
/**
 * 17/12 soir (Nadia) : plusieurs matières → une sous l'autre, bien séparées, + une moyenne générale dès 2 matières.
 * On garde la DERNIÈRE évaluation publiée de chaque matière (la plus récente en premier).
 */
export function derniereParMatiere<T extends { ev: Evaluation }>(items: T[]): T[] {
  const tries = [...items].sort((a, b) => b.ev.date_eval.localeCompare(a.ev.date_eval) || (b.ev.publie_le ?? '').localeCompare(a.ev.publie_le ?? ''));
  const vues = new Set<string>();
  return tries.filter((x) => (vues.has(x.ev.matiere) ? false : (vues.add(x.ev.matiere), true)));
}

/** Une note dans l'historique d'un élève (récapitulatif du professeur) */
export type PointHistorique = { evalId: string; date: string; valeur: number | null; absent: boolean; publie: boolean };
/**
 * 📋 17/12 nuit (Nadia) : récapitulatif côté professeur — une carte par élève qui a AU MOINS une note,
 * et dans chaque carte, une ligne par matière avec l'historique dans l'ordre des dates (pour voir l'évolution).
 * Les élèves sans aucune note n'apparaissent pas.
 */
export function historiqueEleves(evals: Evaluation[], notes: NoteEleve[]) {
  const parId = new Map(evals.map((e) => [e.id, e]));
  const eleves = new Map<string, Map<string, PointHistorique[]>>();
  for (const n of notes) {
    const ev = parId.get(n.evaluation_id);
    if (!ev) continue;
    const matieres = eleves.get(n.eleve_id) ?? new Map<string, PointHistorique[]>();
    const liste = matieres.get(ev.matiere) ?? [];
    liste.push({ evalId: ev.id, date: ev.date_eval, absent: n.absent, publie: ev.publie, valeur: n.absent ? null : noteFinale(ev.criteres, n.points || {}, n.note) });
    matieres.set(ev.matiere, liste);
    eleves.set(n.eleve_id, matieres);
  }
  return [...eleves].map(([eleveId, m]) => ({
    eleveId,
    matieres: [...m].map(([matiere, pts]) => {
      const tries = pts.sort((a, b) => a.date.localeCompare(b.date));
      // la moyenne ne compte que les notes publiées (celles que l'élève voit)
      return { matiere, points: tries, moyenne: moyenneEvaluations(tries.filter((p) => p.publie).map((p) => p.valeur)) };
    }),
  }));
}
/** ↗︎ / ↘︎ / = entre deux notes qui se suivent */
export const evolution = (avant: number | null, apres: number | null) =>
  avant === null || apres === null ? '' : apres > avant ? '↗︎' : apres < avant ? '↘︎' : '=';
