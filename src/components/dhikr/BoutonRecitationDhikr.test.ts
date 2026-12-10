import { DHIKR_GESTES_SECOURS } from '@/data/dhikrContenu';
import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { readFileSync } from 'node:fs';
import { cleVoixDhikr, DHIKR_AVEC_VOIX } from './BoutonRecitationDhikr';
import { RECITATIONS } from './BoutonRecitation';
import { dureeMinuterie, gesteEnEtapes, MINUTERIE_GESTE } from '@/lib/gestesSeries';
import { intervalleAuto } from '@/lib/dhikr';

/** 🧷 01/12 (règle « une fonction validée ne disparaît jamais ») : la Prononciation (ex-« Récitation ») validée par Nadia reste partout */
describe('🔊 Prononciation du dhikr', () => {
  it('les 21 sons validés sont toujours dans l’appli (+ prière sur le Prophète ﷺ, 10/12)', () => {
    expect(DHIKR_AVEC_VOIX.size).toBe(21);
    for (const k of DHIKR_AVEC_VOIX) expect(existsSync(`public/sons/voix/dhikr/${k}.m4a`), k).toBe(true);
  });
  it('reconnaît le dhikr par son arabe (Séries, Après la prière : étapes sans clé)', () => {
    expect(cleVoixDhikr(undefined, 'سُبْحَانَ اللَّهِ')).toBe('subhanallah');
    expect(cleVoixDhikr(undefined, 'الْحَمْدُ لِلَّهِ')).toBe('alhamdulillah');
    expect(cleVoixDhikr(undefined, 'اللَّهُ أَكْبَرُ')).toBe('allahuakbar');
    expect(cleVoixDhikr(undefined, 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ')).not.toBeNull();
    expect(cleVoixDhikr(undefined, 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ')).toBe('subhanallah_wabihamdihi');
    expect(cleVoixDhikr('subhanallah', 'x')).toBe('subhanallah');
    // Séries du matin / du soir : la clé du geste suit les étapes du chapelet
    expect(cleVoixDhikr('matin_wabihamdihi', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ')).toBe('subhanallah_wabihamdihi');
    expect(cleVoixDhikr('matin_sayyid', 'x')).toBe('sayyid_istighfar');
  });
  it('le bouton s’appelle « Prononciation » (01/12)', () => {
    const src = readFileSync('src/components/dhikr/BoutonRecitationDhikr.tsx', 'utf8');
    expect(src).toContain('Prononciation');
    expect(src).not.toMatch(/\/>\s*Récitation/);
  });
  it('jamais de voix de synthèse pour le Coran', () => {
    expect(cleVoixDhikr(undefined, 'قُلْ هُوَ اللَّهُ أَحَدٌ · قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ · قُلْ أَعُوذُ بِرَبِّ النَّاسِ')).toBeNull();
    expect(cleVoixDhikr('hasbunallah', 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ')).toBeNull();
    expect(cleVoixDhikr(undefined, 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ')).toBeNull();
  });
});

/** 🌅🌙 01/12 (Nadia) : Dhikr du matin / du soir */
describe('Dhikr du matin et du soir', () => {
  it('les perles qui se remplissent durent le temps demandé par Nadia (×1)', () => {
    expect(MINUTERIE_GESTE).toEqual({ matin_sayyid: 50, matin_radi: 15, soir_cote_droit: 35, soir_ayat_kursi: 46 });
    expect(dureeMinuterie('matin_sayyid', 1)).toBe(50_000);
    expect(dureeMinuterie('soir_baqara', 1)).toBe(0);
    expect(dureeMinuterie('matin_sayyid', 0.5)).toBeGreaterThan(50_000);
  });
  it('04/12 : 3 sourates et Al-Baqara découpés en dhikr séparés, avec leur récitation', () => {
    const qoul = DHIKR_GESTES_SECOURS.find((g) => g.cle === 'matin_trois_qoul')!;
    const m = gesteEnEtapes(qoul)!;
    expect(m.etapes.map((e) => [e.titre, e.nombre])).toEqual([['Al-Ikhlâs', 3], ['Al-Falaq', 3], ['An-Nâs', 3]]);
    expect(m.etapes[0].arabe).toContain('قُلْ هُوَ اللَّهُ أَحَدٌ');
    expect(m.etapes[2].arabe).toContain('النَّاسِ');
    expect(m.cycle).toBeUndefined();
    const soir = gesteEnEtapes(DHIKR_GESTES_SECOURS.find((g) => g.cle === 'soir_trois_qoul')!)!;
    // 04/12 (Nadia) : le soir comme le matin, 3 fois chaque sourate
    expect(soir.cycle).toBeUndefined();
    expect(soir.etapes.map((e) => [e.titre, e.nombre])).toEqual([['Al-Ikhlâs', 3], ['Al-Falaq', 3], ['An-Nâs', 3]]);
    const baqara = gesteEnEtapes(DHIKR_GESTES_SECOURS.find((g) => g.cle === 'soir_baqara')!)!;
    expect(baqara.etapes.map((e) => e.recitation)).toEqual([['002285'], ['002286']]);
    expect(baqara.etapes[0].arabe).toContain('﴿٢٨٥﴾');
    expect(baqara.etapes[1].arabe.startsWith('لَا يُكَلِّفُ')).toBe(true);
    expect(baqara.etapes[1].phonetique.startsWith('Lâ youkallifou')).toBe(true);
    for (const e of [...m.etapes, ...baqara.etapes]) for (const v of e.recitation) expect(existsSync(`public/sons/voix/recitations/afasy/${v}.m4a`)).toBe(true);
    expect(gesteEnEtapes({ cle: 'matin_sayyid', arabe: '', phonetique: '', sens: '' })).toBeNull();
  });
  it('Al-\'Afâsî reste sur les gestes du Coran ; \'Abd al-Bâsit est retiré partout', () => {
    expect(Object.keys(RECITATIONS).sort()).toEqual(['joumoua_62', 'matin_trois_qoul', 'soir_ayat_kursi', 'soir_baqara', 'soir_trois_qoul']);
    for (const v of Object.values(RECITATIONS).flat()) expect(existsSync(`public/sons/voix/recitations/afasy/${v}.m4a`), v).toBe(true);
    expect(existsSync('public/sons/voix/recitations/abdelbasset')).toBe(false);
    expect(readFileSync('src/components/dhikr/BoutonRecitation.tsx', 'utf8')).not.toContain('abdelbasset');
  });
});
