import { useQuery } from '@tanstack/react-query';

/**
 * 🎨 Tajwid en couleurs (Nadia, 10/12/2026 : « chaque verset avec les codes couleurs du tajwid », fiche ET PDF).
 * Texte : édition « quran-tajweed » d'api.alquran.cloud (lecture Hafs 'an 'Âsim, Mushaf de Médine), téléchargée UNE fois
 * avec l'accord de Nadia et rangée DANS l'appli (`public/data/tajwid/NNN.json`, une sourate par fichier) : rien à payer,
 * gardée sur l'appareil dès la 1ʳᵉ ouverture (service worker) → lisible sans Internet.
 * Format d'un verset : liste de morceaux, soit du texte simple, soit [code de la règle, texte].
 * Police : Amiri Quran (licence libre SIL OFL 1.1, `public/fonts/amiri-quran.woff2` + `amiri-quran-OFL.txt`).
 * Couleurs : celles de la carte « Coran » (Coran Al-Tajwid, Dar Al-Maarifah), depuis le 11/12.
 */
export type MorceauTajwid = string | [string, string];
export type VersetTajwid = MorceauTajwid[];

export interface RegleTajwid { nom: string; detail: string; couleur: string }

export const REGLES_TAJWID: Record<string, RegleTajwid> = {
  // 🎨 11/12 (Nadia : « les mêmes codes couleurs que dans la carte Coran ») : code du Coran Al-Tajwid (Dar Al-Maarifah) de la
  // carte « Coran », page « Un exemple qui explique » : ROUGE = allongements, VERT = nasalisations, BLEU = qalqala, GRIS = non prononcé.
  // Couleurs relevées sur cette page. (Avant : code d'alquran.cloud, sans vert ni jaune.)
  m: { nom: 'Prolongation nécessaire', detail: '6 voyelles', couleur: '#B3121C' },
  o: { nom: 'Prolongation obligatoire', detail: '4 ou 5 voyelles', couleur: '#F2101E' },
  p: { nom: 'Prolongation permise', detail: '2, 4 ou 6 voyelles', couleur: '#F26A12' },
  n: { nom: 'Prolongation normale', detail: '2 voyelles', couleur: '#E59A10' },
  g: { nom: 'Nasalisation (ghunna)', detail: '2 voyelles', couleur: '#3F9420' },
  a: { nom: 'Assimilation avec nasalisation', detail: 'le noûn entre dans la lettre suivante, avec le nez', couleur: '#3F9420' },
  f: { nom: 'Nasalisation cachée (ikhfâ\')', detail: 'le noûn est caché', couleur: '#3F9420' },
  c: { nom: 'Nasalisation cachée du mîm', detail: 'le mîm est caché', couleur: '#3F9420' },
  i: { nom: 'Substitution (iqlâb)', detail: 'le noûn devient mîm', couleur: '#3F9420' },
  w: { nom: 'Assimilation du mîm', detail: 'le mîm entre dans le mîm suivant, avec le nez', couleur: '#3F9420' },
  q: { nom: 'Qalqala', detail: 'la lettre « rebondit »', couleur: '#0A9DE0' },
  h: { nom: 'Non prononcée', detail: 'hamzat al-wasl, ne se prononce pas quand on enchaîne', couleur: '#A3A3A3' },
  l: { nom: 'Non prononcée', detail: 'lâm solaire, ne se prononce pas', couleur: '#A3A3A3' },
  s: { nom: 'Non prononcée', detail: 'lettre muette', couleur: '#A3A3A3' },
  u: { nom: 'Assimilation non prononcée', detail: 'le noûn entre dans la lettre suivante, sans le nez', couleur: '#A3A3A3' },
  d: { nom: 'Assimilation non prononcée', detail: 'deux lettres de même sortie', couleur: '#A3A3A3' },
  b: { nom: 'Assimilation non prononcée', detail: 'deux lettres de sorties proches', couleur: '#A3A3A3' },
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

/** Lignes de la légende : une ligne par nom de règle (h, l, s = « Non prononcée » : une seule ligne, détails réunis) */
export function lignesLegende(codes: string[]): RegleTajwid[] {
  const parNom = new Map<string, RegleTajwid>();
  for (const c of codes) {
    const r = REGLES_TAJWID[c]; if (!r) continue;
    const deja = parNom.get(r.nom);
    if (!deja) parNom.set(r.nom, { ...r });
    else if (!deja.detail.includes(r.detail)) deja.detail += ` ; ${r.detail}`;
  }
  return [...parNom.values()];
}

const echap = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Même verset en HTML (pour le PDF) */
export function versetTajwidHtml(v: VersetTajwid): string {
  return v.map((m) => (typeof m === 'string' ? echap(m)
    : `<span style="color:${REGLES_TAJWID[m[0]]?.couleur ?? 'inherit'}">${echap(m[1])}</span>`)).join('');
}

/** Texte simple (sans couleurs) d'un verset */
export const texteSimple = (v: VersetTajwid) => v.map((m) => (typeof m === 'string' ? m : m[1])).join('');
