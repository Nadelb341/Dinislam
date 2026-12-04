import { describe, expect, it } from 'vitest';
import { heureExaucee, joursAvantVendredi, momentVendredi } from './joumoua';

// Vendredi 4 décembre 2026
const j = (h: number, m = 0) => new Date(2026, 11, 4, h, m);
const H = { fajr: j(6, 30), dhuhr: j(12, 40), asr: j(15, 0), maghrib: j(17, 10) };

describe('frise du vendredi', () => {
  it('donne le bon moment', () => {
    expect(momentVendredi(j(5), H)).toBeNull();
    expect(momentVendredi(j(8), H)).toBe('matin');
    expect(momentVendredi(j(11, 10), H)).toBe('avant');
    expect(momentVendredi(j(13), H)).toBe('priere');
    expect(momentVendredi(j(16), H)).toBe('apres');
    expect(momentVendredi(j(17, 10), H)).toBeNull();
  });
  it('rien les autres jours', () => {
    expect(momentVendredi(new Date(2026, 11, 5, 10), H)).toBeNull();
    expect(momentVendredi(j(10), null)).toBeNull();
  });
  it('compte les jours avant vendredi', () => {
    expect(joursAvantVendredi(j(10))).toBe(0);
    expect(joursAvantVendredi(new Date(2026, 11, 5))).toBe(6);
    expect(joursAvantVendredi(new Date(2026, 11, 3))).toBe(1);
  });
  it('heure exaucée = dernière heure avant le Maghrib', () => {
    expect(heureExaucee(j(15), H.maghrib)?.resteMin).toBeNull();
    expect(heureExaucee(j(16, 40), H.maghrib)?.resteMin).toBe(30);
    expect(heureExaucee(j(16, 10), H.maghrib)?.resteMin).toBe(60);
    expect(heureExaucee(new Date(2026, 11, 5, 16, 40), H.maghrib)?.resteMin).toBeNull();
  });
});
