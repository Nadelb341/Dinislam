import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VERSETS_VOIX_VIDEO, A_ECOUTER_AVANT, fichierVersetVideo, sonVersetVideo } from './versetsVoixVideo';
import { getVideoRepeteeEmbedUrl } from './videosRepetees';

describe('versets à la voix de la vidéo', () => {
  it('chaque verset (et la basmala) des sourates qui ont la vidéo a son fichier dans l’appli', () => {
    let n = 0;
    for (const [s, nb] of Object.entries(VERSETS_VOIX_VIDEO)) {
      for (let v = 0; v <= nb; v++) {
        const url = fichierVersetVideo(Number(s), v);
        if (url) { n++; expect(existsSync(`public${url}`), url).toBe(true); }
      }
    }
    expect(n).toBeGreaterThanOrEqual(397);
  });
  it('toutes les sourates de la vidéo « répétée 3 fois » sont faites, sauf 98', () => {
    for (let s = 1; s <= 114; s++) {
      if (!getVideoRepeteeEmbedUrl(s) || s === 98) continue;
      expect(VERSETS_VOIX_VIDEO[s], `sourate ${s}`).toBeDefined();
    }
  });
  it('les versets douteux gardent la voix d’Al-Afasy tant que Nadia n’a pas écouté', () => {
    for (const [s, vs] of Object.entries(A_ECOUTER_AVANT)) {
      for (const v of vs) {
        expect(sonVersetVideo(Number(s), v)).toBeNull();
        expect(existsSync(`public${fichierVersetVideo(Number(s), v)}`)).toBe(true);
      }
    }
  });
  it('les 3 sourates validées gardent leur voix, les autres sourates gardent la voix habituelle', () => {
    expect(sonVersetVideo(112, 0)).toBe('/sons/voix/versets-video/112/0.m4a');
    expect(sonVersetVideo(114, 6)).toBe('/sons/voix/versets-video/114/6.m4a');
    expect(sonVersetVideo(1, 0)).toBeNull(); // Al-Fatiha : la basmala est le verset 1
    expect(sonVersetVideo(1, 1)).toBe('/sons/voix/versets-video/1/1.m4a');
    expect(sonVersetVideo(98, 1)).toBeNull();
    expect(sonVersetVideo(2, 1)).toBeNull();
    expect(sonVersetVideo(112, 5)).toBeNull();
  });
});
