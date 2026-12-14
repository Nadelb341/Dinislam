import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VERSETS_VOIX_VIDEO, sonVersetVideo } from './versetsVoixVideo';

describe('versets à la voix de la vidéo', () => {
  it('chaque verset (et la basmala) des sourates 112 à 114 a son fichier dans l’appli', () => {
    for (const [s, nb] of Object.entries(VERSETS_VOIX_VIDEO)) {
      for (let v = 0; v <= nb; v++) {
        const url = sonVersetVideo(Number(s), v)!;
        expect(existsSync(`public${url}`)).toBe(true);
      }
    }
  });
  it('les autres sourates gardent la voix habituelle', () => {
    expect(sonVersetVideo(1, 1)).toBeNull();
    expect(sonVersetVideo(112, 5)).toBeNull();
  });
});
