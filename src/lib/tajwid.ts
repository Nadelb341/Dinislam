import { useQuery } from '@tanstack/react-query';

/**
 * 🎨 Tajwid en couleurs (Nadia, 10/12/2026 : « chaque verset avec les codes couleurs du tajwid », fiche ET PDF).
 * Texte : édition « quran-tajweed » d'api.alquran.cloud (lecture Hafs 'an 'Âsim, Mushaf de Médine), téléchargée UNE fois
 * avec l'accord de Nadia et rangée DANS l'appli (`public/data/tajwid/NNN.json`, une sourate par fichier) : rien à payer,
 * gardée sur l'appareil dès la 1ʳᵉ ouverture (service worker) → lisible sans Internet.
 * Format d'un verset : liste de morceaux, soit du texte simple, soit [code de la règle, texte].
 * Police : Amiri Quran (licence libre SIL OFL 1.1, `public/fonts/amiri-quran.woff2` + `amiri-quran-OFL.txt`).
 * Couleurs : celles du code couleur d'alquran.cloud (le même que les Mushaf « tajwid » en couleurs).
 */
export type MorceauTajwid = string | [string, string];
export type VersetTajwid = MorceauTajwid[];

export interface RegleTajwid { nom: string; detail: string; couleur: string }

export const REGLES_TAJWID: Record<string, RegleTajwid> = {
  h: { nom: 'Hamzat al-wasl', detail: 'ne se prononce pas quand on enchaîne', couleur: '#9a9a9a' },
  l: { nom: 'Lâm solaire', detail: 'le lâm ne se prononce pas', couleur: '#9a9a9a' },
  s: { nom: 'Lettre muette', detail: 'ne se prononce pas', couleur: '#9a9a9a' },
  n: { nom: 'Madd naturel', detail: '2 temps', couleur: '#537FFF' },
  p: { nom: 'Madd permis', detail: '2, 4 ou 6 temps', couleur: '#4050FF' },
  o: { nom: 'Madd obligatoire', detail: '4 ou 5 temps', couleur: '#2144C1' },
  m: { nom: 'Madd nécessaire', detail: '6 temps', couleur: '#000EBC' },
  q: { nom: 'Qalqala', detail: 'la lettre « rebondit »', couleur: '#DD0008' },
  g: { nom: 'Ghunna', detail: 'son du nez, 2 temps', couleur: '#FF7E1E' },
  f: { nom: 'Ikhfâ\'', detail: 'le noûn est caché', couleur: '#9400A8' },
  c: { nom: 'Ikhfâ\' shafawî', detail: 'le mîm est caché', couleur: '#D500B7' },
  i: { nom: 'Iqlâb', detail: 'le noûn devient mîm', couleur: '#26BFFD' },
  a: { nom: 'Idghâm avec ghunna', detail: 'le noûn entre dans la lettre suivante, avec le nez', couleur: '#169777' },
  u: { nom: 'Idghâm sans ghunna', detail: 'le noûn entre dans la lettre suivante', couleur: '#169200' },
  w: { nom: 'Idghâm shafawî', detail: 'le mîm entre dans le mîm suivant', couleur: '#58B800' },
  d: { nom: 'Idghâm mutajânisayn', detail: 'deux lettres de même sortie', couleur: '#8a8a8a' },
  b: { nom: 'Idghâm mutaqâribayn', detail: 'deux lettres de sorties proches', couleur: '#8a8a8a' },
};

/** Basmala en couleurs (= Al-Fâtiha 1:1 du même fichier), pour la ligne « bismillah » en tête des sourates */
export const BASMALA_TAJWID: VersetTajwid = ['بِسْمِ ', ['h', 'ٱ'], 'للَّهِ ', ['h', 'ٱ'], ['l', 'ل'], 'رَّحْمَ', ['n', 'ـٰ'], 'نِ ', ['h', 'ٱ'], ['l', 'ل'], 'رَّح', ['p', 'ِي'], 'مِ'];

/** Sourate du Mushaf (1 à 114) affichée par la fiche ; la fiche « Ayat al-Kursi » (n° 1000) = 2:255 */
export const sourateTajwid = (numero: number) => (numero === 1000 ? 2 : numero >= 1 && numero <= 114 ? numero : null);

export async function chargerTajwid(numero: number): Promise<VersetTajwid[]> {
  const n = sourateTajwid(numero);
  if (!n) throw new Error('Sourate inconnue');
  const r = await fetch(`/data/tajwid/${String(n).padStart(3, '0')}.json`);
  if (!r.ok) throw new Error(`Tajwid ${n} : ${r.status}`);
  const j = await r.json() as { s: number; v: VersetTajwid[] };
  return j.v;
}

export function useTajwid(numero: number | null | undefined) {
  return useQuery({
    queryKey: ['tajwid', numero],
    queryFn: () => chargerTajwid(numero as number),
    enabled: !!numero && !!sourateTajwid(numero),
    staleTime: Infinity, gcTime: 30 * 60_000, retry: 1,
  });
}

/** Verset n (1 = premier) de la sourate chargée ; pour Ayat al-Kursi (1000), toujours 2:255 */
export const versetTajwid = (versets: VersetTajwid[] | undefined, numero: number, n: number): VersetTajwid | null =>
  versets?.[(numero === 1000 ? 255 : n) - 1] ?? null;

/** Codes des règles présentes (pour n'afficher dans la légende que les couleurs utiles) */
export function reglesPresentes(versets: (VersetTajwid | null)[]): string[] {
  const vus = new Set<string>();
  for (const v of versets) for (const m of v ?? []) if (typeof m !== 'string' && REGLES_TAJWID[m[0]]) vus.add(m[0]);
  return Object.keys(REGLES_TAJWID).filter((k) => vus.has(k));
}

const echap = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Même verset en HTML (pour le PDF) */
export function versetTajwidHtml(v: VersetTajwid): string {
  return v.map((m) => (typeof m === 'string' ? echap(m)
    : `<span style="color:${REGLES_TAJWID[m[0]]?.couleur ?? 'inherit'}">${echap(m[1])}</span>`)).join('');
}

/** Texte simple (sans couleurs) d'un verset */
export const texteSimple = (v: VersetTajwid) => v.map((m) => (typeof m === 'string' ? m : m[1])).join('');
