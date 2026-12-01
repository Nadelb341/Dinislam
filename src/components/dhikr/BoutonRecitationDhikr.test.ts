import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { cleVoixDhikr, DHIKR_AVEC_VOIX } from './BoutonRecitationDhikr';

/** 🧷 01/12 (règle « une fonction validée ne disparaît jamais ») : la Récitation validée par Nadia reste partout */
describe('🔊 Récitation du dhikr', () => {
  it('les 17 sons validés sont toujours dans l’appli', () => {
    expect(DHIKR_AVEC_VOIX.size).toBe(17);
    for (const k of DHIKR_AVEC_VOIX) expect(existsSync(`public/sons/voix/dhikr/${k}.m4a`), k).toBe(true);
  });
  it('reconnaît le dhikr par son arabe (Séries, Après la prière : étapes sans clé)', () => {
    expect(cleVoixDhikr(undefined, 'سُبْحَانَ اللَّهِ')).toBe('subhanallah');
    expect(cleVoixDhikr(undefined, 'الْحَمْدُ لِلَّهِ')).toBe('alhamdulillah');
    expect(cleVoixDhikr(undefined, 'اللَّهُ أَكْبَرُ')).toBe('allahuakbar');
    expect(cleVoixDhikr(undefined, 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ')).not.toBeNull();
    expect(cleVoixDhikr(undefined, 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ')).toBe('subhanallah_wabihamdihi');
    expect(cleVoixDhikr('subhanallah', 'x')).toBe('subhanallah');
  });
  it('jamais de voix de synthèse pour le Coran', () => {
    expect(cleVoixDhikr(undefined, 'قُلْ هُوَ اللَّهُ أَحَدٌ · قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ · قُلْ أَعُوذُ بِرَبِّ النَّاسِ')).toBeNull();
    expect(cleVoixDhikr('hasbunallah', 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ')).toBeNull();
    expect(cleVoixDhikr(undefined, 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ')).toBeNull();
  });
});
