import { RALENTI_X05 } from './dhikr';

/**
 * 🌅🌙 « Dhikr du matin » et « Dhikr du soir » (Nadia, 01/12).
 * Les gestes SANS chapelet se font avec une perle blanche qui devient dorée petit à petit, comme une montre, pendant le
 * temps qu'il faut pour les dire (à la vitesse ×1 ; ×0,5 = 1,5 fois plus long). Elle démarre avec le bouton ▶ du petit
 * chapelet des 5 gestes. Les temps sont ceux donnés par Nadia.
 */
export const MINUTERIE_GESTE: Record<string, number> = {
  matin_sayyid: 50,      // Sayyid al-istighfâr
  matin_radi: 15,        // Radîtou billâhi rabban…
  soir_cote_droit: 35,   // Allâhoumma aslamtou nafsî ilayk…
  soir_ayat_kursi: 46,   // Ayat al-Kursi
  soir_baqara: 85,       // Les 2 derniers versets d'Al-Baqara (1 min 25)
};

/** Durée de la perle qui se remplit, en millisecondes */
export const dureeMinuterie = (cle: string, vitesse: 0.5 | 1) => {
  const s = MINUTERIE_GESTE[cle];
  if (!s) return 0;
  return Math.round(s * 1000 * (vitesse === 1 ? 1 : RALENTI_X05));
};

/** Le son « Prononciation » (voix fabriquée, jamais pour le Coran) de chaque geste qui n'est pas reconnu par son texte */
export const VOIX_GESTE: Record<string, string> = {
  matin_sayyid: 'sayyid_istighfar',
  matin_bismillah_ladhi: 'bismillah_ladhi',
  matin_radi: 'radi',
  soir_cote_droit: 'cote_droit',
};
