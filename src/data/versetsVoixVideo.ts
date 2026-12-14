// 🎬🔊 14/12 (Nadia) : pour les sourates qui ont une vidéo « chaque verset répété 3 fois »,
// le son de CHAQUE verset est celui de la vidéo (même voix), découpé dans la vidéo et gardé DANS l'appli
// (/sons/voix/… = gardé hors ligne dès la 1ʳᵉ écoute, mémoire « dinislam-voix »).
// Verset 0 = la basmala. Fait pour 112, 113, 114 (essai) ; les autres sourates gardent la voix d'Al-'Afâsî.
export const VERSETS_VOIX_VIDEO: Record<number, number> = { 112: 4, 113: 5, 114: 6 };

/** Son du verset découpé dans la vidéo, ou null si cette sourate n'en a pas. */
export function sonVersetVideo(sourate: number, verset: number): string | null {
  const nb = VERSETS_VOIX_VIDEO[sourate];
  if (nb === undefined || verset < 0 || verset > nb) return null;
  return `/sons/voix/versets-video/${sourate}/${verset}.m4a`;
}
