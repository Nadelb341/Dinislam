/**
 * 🏅 « Note pour évaluation » (Nadia, 16/12) : l'enseignante note chaque élève par critères (modifiables) ou sur 20,
 * avec un mot ; l'élève voit sa dernière note publiée sur l'accueil (au-dessus de « Présence en classe »).
 * Un critère sans note ne s'affiche pas. La note /20 se calcule avec les critères notés, au demi-point.
 */
export type Critere = { id: string; nom: string; max: number };
export type Points = Record<string, number | null | undefined>;
export type Evaluation = { id: string; matiere: string; date_eval: string; group_id: string | null; criteres: Critere[]; publie: boolean; publie_le: string | null };
export type NoteEleve = { id: string; evaluation_id: string; eleve_id: string; absent: boolean; points: Points; note: number | null; commentaire: string | null };

export const CRITERES_DEFAUT: Critere[] = [
  { id: 'memo', nom: 'Mémorisation', max: 8 },
  { id: 'tajwid', nom: 'Tajwid', max: 6 },
  { id: 'prono', nom: 'Prononciation', max: 6 },
];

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
export const titreEvaluation = (date: string) => `Résultat de l’évaluation du ${jjmm(date)}`;
/** « 14,5 » ou « 14.5 » tapé → nombre (vide → null) */
export function lireNombre(t: string): number | null {
  const v = t.trim().replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
