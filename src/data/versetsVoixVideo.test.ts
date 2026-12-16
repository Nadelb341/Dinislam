import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VERSETS_VOIX_VIDEO, A_ECOUTER_AVANT, LUS_ENSEMBLE, fichierVersetVideo, sonVersetVideo, versetsLusEnsemble } from './versetsVoixVideo';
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
  it('toutes les sourates de la vidéo « répétée 3 fois » sont faites (98 comprise depuis le 16/12)', () => {
    for (let s = 1; s <= 114; s++) {
      if (!getVideoRepeteeEmbedUrl(s)) continue;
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
    expect(sonVersetVideo(2, 1)).toBeNull();
    expect(sonVersetVideo(112, 5)).toBeNull();
  });
  it('15/12 : choix de Nadia après écoute (page « Versets à la voix des vidéos »)', () => {
    // « bons » → voix de la vidéo dans l'appli
    for (const [s, v] of [[87, 6], [87, 7], [88, 6], [88, 11], [88, 12], [88, 26], [91, 15], [92, 21], [101, 11]]) {
      expect(sonVersetVideo(s, v), `${s}:${v}`).toBe(`/sons/voix/versets-video/${s}/${v}.m4a`);
    }
    // « pas bons » d'Al-Buruj : mauvais fichiers retirés (rien d'orphelin) ; remplacés le 16/12 (noms « -r2 »)
    for (const v of [6, 7, 11]) expect(existsSync(`public/sons/voix/versets-video/85/${v}.m4a`)).toBe(false);
    // Ad-Duha corrigée (décalage d'un verset) : v3 à v11 dans l'appli ; v1, v2 et 91:13-14, 89:1-2 à écouter d'abord
    for (let v = 3; v <= 11; v++) expect(sonVersetVideo(93, v)).toBe(`/sons/voix/versets-video/93/${v}-r2.m4a`);
  });
  it('Al-Fajr 1 et 2 lus d’un trait : même son sous les 2 versets, avec la mention (dès que Nadia valide)', () => {
    expect(LUS_ENSEMBLE[89]).toEqual([1, 2]);
    expect(fichierVersetVideo(89, 1)).toBe('/sons/voix/versets-video/89/1.m4a');
    expect(versetsLusEnsemble(89, 1)).toBeNull(); // pas encore validé par Nadia
    expect(versetsLusEnsemble(112, 1)).toBeNull();
    const d = readFileSync('src/components/sourates/SourateDetailDialog.tsx', 'utf-8');
    expect(d.match(/<NoteLusEnsemble /g)?.length).toBe(2);
  });
  it('un son corrigé change de nom (sinon les téléphones gardent l’ancien en mémoire) : Ad-Duha 3 à 11', () => {
    for (let v = 3; v <= 11; v++) {
      expect(fichierVersetVideo(93, v)).toBe(`/sons/voix/versets-video/93/${v}-r2.m4a`);
      expect(existsSync(`public/sons/voix/versets-video/93/${v}.m4a`)).toBe(false);
    }
  });
  it('16/12 : Al-Buruj identifiée par Nadia (morceaux) : 5 à 11 au bon verset, 8-9-10 étaient décalés', () => {
    for (const v of [6, 7, 8, 9, 11]) expect(sonVersetVideo(85, v), `85:${v}`).toBe(`/sons/voix/versets-video/85/${v}-r2.m4a`);
    expect(sonVersetVideo(85, 5)).toBe('/sons/voix/versets-video/85/5.m4a');
    expect(sonVersetVideo(85, 10)).toBeNull(); // fin du verset 10 retrouvée par moi : Nadia écoute d'abord
    expect(fichierVersetVideo(85, 10)).toBe('/sons/voix/versets-video/85/10-r2.m4a');
    for (const v of [8, 9, 10]) expect(existsSync(`public/sons/voix/versets-video/85/${v}.m4a`), `ancien 85/${v}`).toBe(false);
  });
  it('16/12 : Al-Bayyina (98) : versets 1, 2, 3, 5 à la voix de l’enfant ; 4, 6, 7, 8 attendent le bon raccord ; basmala à écouter', () => {
    expect(VERSETS_VOIX_VIDEO[98]).toBe(8);
    for (const v of [1, 2, 3, 5]) expect(sonVersetVideo(98, v)).toBe(`/sons/voix/versets-video/98/${v}.m4a`);
    for (const v of [4, 6, 7, 8]) { expect(sonVersetVideo(98, v)).toBeNull(); expect(fichierVersetVideo(98, v)).toBeNull(); }
    expect(sonVersetVideo(98, 0)).toBeNull();
    expect(existsSync('public/sons/voix/versets-video/98/0.m4a')).toBe(true);
  });
  it('16/12 : choix de Nadia sur les sons refaits : 93:2 et 91:13 validés ; 93:1, 91:14, 89:1-2 attendent', () => {
    expect(sonVersetVideo(93, 2)).toBe('/sons/voix/versets-video/93/2.m4a');
    expect(sonVersetVideo(91, 13)).toBe('/sons/voix/versets-video/91/13.m4a');
    expect(A_ECOUTER_AVANT).toEqual({ 85: [10], 89: [1, 2], 91: [14], 93: [1], 98: [0] });
  });
});
