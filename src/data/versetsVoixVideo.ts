// 🎬🔊 14/12 (Nadia) : pour les sourates qui ont une vidéo « Apprendre sourate … (Répété 3 fois) » (chaîne hhdhl4),
// le son de CHAQUE verset est celui de la vidéo (même voix), découpé dans la vidéo et gardé DANS l'appli
// (/sons/voix/… = gardé hors ligne dès la 1ʳᵉ écoute, mémoire « dinislam-voix »).
// Verset 0 = la basmala (Al-Fatiha : la basmala est le verset 1, pas de verset 0).
// 14/12 : essai sur 112, 113, 114 (validé par Nadia le 15/12 : « c'est parfait »).
// 15/12 : étendu à toutes les sourates qui ont cette vidéo, sauf 98 (vidéo trop irrégulière pour un découpage sûr).
// 16/12 : 98 ajoutée, d'après les morceaux identifiés à l'oreille par Nadia (page d'écoute).
// Découpage automatique (scratchpad analyse3.py) : 1ʳᵉ lecture de chaque bloc « répété 3 fois », attribuée au bon verset
// en comparant aux durées d'Al-'Afâsî ; il redonne EXACTEMENT les coupes validées de 112-114.
export const VERSETS_VOIX_VIDEO: Record<number, number> = {
  1: 7, 82: 19, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26, 89: 30, 90: 20, 91: 15, 92: 21, 93: 11, 94: 8, 95: 8, 96: 19,
  97: 5, 98: 8, 99: 8, 100: 11, 101: 11, 102: 8, 103: 3, 104: 9, 105: 5, 106: 4, 107: 7, 108: 3, 109: 6, 110: 3, 111: 5,
  112: 4, 113: 5, 114: 6,
};

/** Versets SANS son de la vidéo (voix d'Al-'Afâsî) : Al-Fatiha verset 0 (n'existe pas) ;
 *  Al-Bayyina 4, 6, 7, 8 : la fin du verset redit les dernières lettres du début (Nadia, 16/12) → raccord à choisir avec elle. */
const SANS_SON: Record<number, number[]> = { 1: [0], 98: [4, 6, 7, 8] };

/** ⏳ Découpés mais PAS ENCORE utilisés : coupe douteuse, Nadia écoute d'abord (page « Versets à écouter »).
 *  Quand elle valide un verset, on le retire d'ici. En attendant : voix d'Al-'Afâsî. */
// 15/12 : Nadia a validé 87:6-7, 88:6-11-12-26, 91:15, 92:21, 101:11 (→ dans l'appli).
// Nouveaux à écouter : Ad-Duha 1 et 2 (séparés), Ash-Shams 13 et 14 (recoupés), Al-Fajr 1+2 (lus d'un trait).
// (Ad-Duha 3 à 11 étaient décalés d'un verset : corrigés grâce au récapitulatif final de la vidéo.)
// 16/12 : Nadia a validé 93:2 et 91:13 ; 93:1, 91:14 (2/3 redits), 89:1-2 « pas bons » → nouveaux essais dans la page.
// Al-Buruj 10 : début identifié par Nadia, fin retrouvée par moi (même voix, lue juste après) → à écouter. Al-Bayyina : basmala.
export const A_ECOUTER_AVANT: Record<number, number[]> = { 85: [10], 89: [1, 2], 91: [14], 93: [1], 98: [0] };

/** Versets lus d'un seul trait dans la vidéo (pas de pause pour les séparer) : le même son sous chacun,
 *  avec la mention « lus d'un seul trait » (proposition 6 gardée par Nadia le 15/12). */
export const LUS_ENSEMBLE: Record<number, number[]> = { 89: [1, 2] };

/** Sons CORRIGÉS après une 1ʳᵉ mise en ligne : nouveau nom de fichier (« -r2 »), car le téléphone garde chaque son
 *  sous son nom (sw.js) et rejouerait l'ancien. 15/12 : Ad-Duha 3 à 11 (étaient décalés d'un verset).
 *  16/12 : Al-Buruj 6 à 11 (morceaux identifiés par Nadia ; 8, 9, 10 étaient décalés). */
const REVISION_2: Record<number, number[]> = { 85: [6, 7, 8, 9, 10, 11], 93: [3, 4, 5, 6, 7, 8, 9, 10, 11] };

/** Adresse du fichier découpé (qu'il soit utilisé ou non) — sert au test et à la page d'écoute. */
export function fichierVersetVideo(sourate: number, verset: number): string | null {
  const nb = VERSETS_VOIX_VIDEO[sourate];
  if (nb === undefined || verset < 0 || verset > nb || SANS_SON[sourate]?.includes(verset)) return null;
  return `/sons/voix/versets-video/${sourate}/${verset}${REVISION_2[sourate]?.includes(verset) ? '-r2' : ''}.m4a`;
}

/** Son du verset découpé dans la vidéo, ou null (→ voix d'Al-'Afâsî). */
export function sonVersetVideo(sourate: number, verset: number): string | null {
  if (A_ECOUTER_AVANT[sourate]?.includes(verset)) return null;
  return fichierVersetVideo(sourate, verset);
}

/** Les versets lus d'un trait avec celui-ci (ex. [1, 2]), seulement quand le son de la vidéo est utilisé. */
export function versetsLusEnsemble(sourate: number, verset: number): number[] | null {
  const g = LUS_ENSEMBLE[sourate];
  return g?.includes(verset) && sonVersetVideo(sourate, verset) ? g : null;
}
