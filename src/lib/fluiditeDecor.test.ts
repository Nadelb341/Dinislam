import { describe, it, expect, beforeEach } from 'vitest';
import { creerCadence, mediane, nombreAllege, decorAllege, appareilLeger, poserClasseAppareil, auQuart } from './fluiditeDecor';

// ⚡ 03/12 (audit de fluidité) : décors à ~30 images/s, allégés seulement si le téléphone n'y arrive pas
describe('fluiditeDecor', () => {
  beforeEach(() => { localStorage.clear(); document.documentElement.classList.remove('appareil-leger'); });

  it('médiane', () => {
    expect(mediane([])).toBe(0);
    expect(mediane([3, 1, 2])).toBe(2);
    expect(mediane([4, 1, 2, 3])).toBe(2.5);
  });

  it('dessine environ 30 images par seconde sur un écran à 60 Hz et à 120 Hz', () => {
    for (const pas of [1000 / 60, 1000 / 120]) {
      const c = creerCadence();
      let n = 0;
      for (let t = 0; t < 1000; t += pas) if (c.doitDessiner(t)) n++;
      expect(n).toBeGreaterThanOrEqual(29);
      expect(n).toBeLessThanOrEqual(31);
    }
  });

  it('un téléphone qui suit : rien n’est retiré, rien n’est noté', () => {
    let lent = false;
    const c = creerCadence(() => { lent = true; });
    for (let t = 0; t < 8000; t += 1000 / 60) c.doitDessiner(t);
    expect(lent).toBe(false);
    expect(decorAllege()).toBe(false);
    expect(nombreAllege(40)).toBe(40);
  });

  it('un téléphone qui rame (≈ 15 images/s) : prévenu une seule fois, noté sur l’appareil, décor allégé ensuite', () => {
    let fois = 0;
    const c = creerCadence(() => { fois++; });
    for (let t = 0; t < 12000; t += 66) c.doitDessiner(t);
    expect(fois).toBe(1);
    expect(decorAllege()).toBe(true);
    expect(appareilLeger()).toBe(true);
    expect(document.documentElement.classList.contains('appareil-leger')).toBe(true);
    expect(nombreAllege(40)).toBe(20);
    expect(nombreAllege(4, 3)).toBe(3);
  });

  it('la classe appareil-leger n’est posée que si l’appareil a été noté léger (ordinateur de test : non)', () => {
    poserClasseAppareil();
    expect(document.documentElement.classList.contains('appareil-leger')).toBe(false);
    localStorage.setItem('dinislam_appareil_leger', '1');
    poserClasseAppareil();
    expect(document.documentElement.classList.contains('appareil-leger')).toBe(true);
  });

  it('tailles arrondies au quart de pixel', () => {
    expect(auQuart(3.1)).toBe(3);
    expect(auQuart(3.2)).toBe(3.25);
    expect(auQuart(0)).toBe(0.25);
  });
});
