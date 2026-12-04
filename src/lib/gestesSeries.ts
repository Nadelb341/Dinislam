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
  // 04/12 : « Les 2 derniers versets d'Al-Baqara » (85 s) n'est plus une minuterie : 2 cases + 2 perles (`gesteEnEtapes`)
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

/**
 * 📿 Gestes découpés en plusieurs dhikr (Nadia, 04/12), comme « Dhikr du jour » : une case par dhikr (blanche qui clignote,
 * puis verte), une perle par dhikr dans le chapelet, et la récitation d'Al-'Afâsî qui suit le compte si l'élève la demande.
 * - matin_trois_qoul : Al-Ikhlâs, Al-Falaq, An-Nâs, 3 FOIS CHACUNE avant de passer à la suivante (demande de Nadia ; le hadith
 *   d'Abou Dâwoud 5082 dit « 3 fois » sans préciser l'ordre) → 3 perles coupées en 3.
 * - soir_trois_qoul : Al-Boukhârî 5017 = le Prophète ﷺ récitait les 3 sourates, soufflait et passait ses mains, et refaisait
 *   cela 3 fois → la SUITE des 3 sourates répétée 3 fois (`cycle` 3) : une perle par tour, coupée en 3 (une part par sourate).
 * - soir_baqara : verset 285, puis verset 286 (1 fois chacun) → 2 perles.
 * Le texte vient du geste (modifiable au ✏️), découpé ; durées = celles des récitations d'Al-'Afâsî (mesurées le 04/12).
 */
export interface EtapeGeste { titre: string; arabe: string; phonetique: string; sens: string; nombre: number; cle: string; recitation: string[]; dureeAuto: number }
export interface GesteEnEtapes { etapes: EtapeGeste[]; cycle?: number }

const versets = (s: number, n: number) => Array.from({ length: n }, (_, i) => `${String(s).padStart(3, '0')}${String(i + 1).padStart(3, '0')}`);
export const SOURATES_PROTECTION = [
  { titre: 'Al-Ikhlâs', versets: versets(112, 4), duree: 13_200 },
  { titre: 'Al-Falaq', versets: versets(113, 5), duree: 23_600 },
  { titre: 'An-Nâs', versets: versets(114, 6), duree: 40_600 },
];
const morceaux = (t: string | null | undefined, sep: string | RegExp, n: number) => {
  const m = (t ?? '').split(sep).map((x) => x.trim()).filter(Boolean);
  return m.length === n ? m : Array(n).fill((t ?? '').trim());
};

export function gesteEnEtapes(g: { cle: string | null; arabe: string | null; phonetique: string | null; sens: string | null }): GesteEnEtapes | null {
  if (!g.cle) return null;
  if (g.cle === 'matin_trois_qoul' || g.cle === 'soir_trois_qoul') {
    const ar = morceaux(g.arabe, '\n', 3), ph = morceaux(g.phonetique, '\n', 3), fr = morceaux(g.sens, ' · ', 3);
    const une = (i: number, nombre: number): EtapeGeste => ({
      titre: SOURATES_PROTECTION[i].titre, arabe: ar[i], phonetique: ph[i], sens: fr[i], nombre, cle: g.cle!,
      recitation: SOURATES_PROTECTION[i].versets, dureeAuto: SOURATES_PROTECTION[i].duree,
    });
    if (g.cle === 'matin_trois_qoul') return { etapes: [0, 1, 2].map((i) => une(i, 3)) };
    return { etapes: [0, 1, 2, 0, 1, 2, 0, 1, 2].map((i) => une(i, 1)), cycle: 3 };
  }
  if (g.cle === 'soir_baqara') {
    const coupe = (t: string | null | undefined, avant: string): [string, string] => {
      const x = (t ?? '').trim(); const i = x.indexOf(avant);
      return i > 0 ? [x.slice(0, i).trim(), x.slice(i).trim()] : [x, x];
    };
    const ar = (g.arabe ?? '').includes('﴿٢٨٥﴾') ? [(g.arabe ?? '').split('﴿٢٨٥﴾')[0].trim() + ' ﴿٢٨٥﴾', (g.arabe ?? '').split('﴿٢٨٥﴾')[1].trim()] : [g.arabe ?? '', g.arabe ?? ''];
    const ph = coupe(g.phonetique, 'Lâ youkallifou'), fr = coupe(g.sens, 'Allah n');
    return { etapes: [
      { titre: 'Verset 285', arabe: ar[0], phonetique: ph[0], sens: fr[0], nombre: 1, cle: g.cle, recitation: ['002285'], dureeAuto: 33_000 },
      { titre: 'Verset 286', arabe: ar[1], phonetique: ph[1], sens: fr[1], nombre: 1, cle: g.cle, recitation: ['002286'], dureeAuto: 53_300 },
    ] };
  }
  return null;
}
