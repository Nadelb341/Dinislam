// 🎬🔊 14/12 (Nadia) : pour les sourates qui ont une vidéo « Apprendre sourate … (Répété 3 fois) » (chaîne hhdhl4),
// le son de CHAQUE verset est celui de la vidéo (même voix), découpé dans la vidéo et gardé DANS l'appli
// (/sons/voix/… = gardé hors ligne dès la 1ʳᵉ écoute, mémoire « dinislam-voix »).
// Verset 0 = la basmala (Al-Fatiha : la basmala est le verset 1, pas de verset 0).
// 14/12 : essai sur 112, 113, 114 (validé par Nadia le 15/12 : « c'est parfait »).
// 15/12 : étendu à toutes les sourates qui ont cette vidéo, sauf 98 (vidéo trop irrégulière pour un découpage sûr).
// Découpage automatique (scratchpad analyse3.py) : 1ʳᵉ lecture de chaque bloc « répété 3 fois », attribuée au bon verset
// en comparant aux durées d'Al-'Afâsî ; il redonne EXACTEMENT les coupes validées de 112-114.
export const VERSETS_VOIX_VIDEO: Record<number, number> = {
  1: 7, 82: 19, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26, 89: 30, 90: 20, 91: 15, 92: 21, 93: 11, 94: 8, 95: 8, 96: 19,
  97: 5, 99: 8, 100: 11, 101: 11, 102: 8, 103: 3, 104: 9, 105: 5, 106: 4, 107: 7, 108: 3, 109: 6, 110: 3, 111: 5,
  112: 4, 113: 5, 114: 6,
};

/** Versets SANS son de la vidéo : 2 versets lus d'un trait sans pause sûre pour les séparer (89, 93),
 *  ou Al-Fatiha verset 0 (n'existe pas). Ils gardent la voix d'Al-'Afâsî. */
const SANS_SON: Record<number, number[]> = { 1: [0], 89: [1, 2], 93: [1, 2] };

/** ⏳ Découpés mais PAS ENCORE utilisés : coupe douteuse, Nadia écoute d'abord (page « Versets à écouter »).
 *  Quand elle valide un verset, on le retire d'ici. En attendant : voix d'Al-'Afâsî. */
export const A_ECOUTER_AVANT: Record<number, number[]> = {
  85: [6, 7, 11], 87: [6, 7], 88: [6, 11, 12, 26], 91: [13, 14, 15], 92: [21], 93: [7], 101: [11],
};

/** Adresse du fichier découpé (qu'il soit utilisé ou non) — sert au test et à la page d'écoute. */
export function fichierVersetVideo(sourate: number, verset: number): string | null {
  const nb = VERSETS_VOIX_VIDEO[sourate];
  if (nb === undefined || verset < 0 || verset > nb || SANS_SON[sourate]?.includes(verset)) return null;
  return `/sons/voix/versets-video/${sourate}/${verset}.m4a`;
}

/** Son du verset découpé dans la vidéo, ou null (→ voix d'Al-'Afâsî). */
export function sonVersetVideo(sourate: number, verset: number): string | null {
  if (A_ECOUTER_AVANT[sourate]?.includes(verset)) return null;
  return fichierVersetVideo(sourate, verset);
}
