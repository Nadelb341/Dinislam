import { describe, expect, it } from 'vitest';
import { cheminPart, perleEnCours, perlesParEtape } from './perlesEtapes';

describe('perles coupées (04/12)', () => {
  it('3 sourates, 3 fois chacune : une perle par sourate, coupée en 3', () => {
    expect(perlesParEtape([3, 3, 3], 0, 0, false)).toEqual([{ segments: 3, faits: 0 }, { segments: 3, faits: 0 }, { segments: 3, faits: 0 }]);
    expect(perlesParEtape([3, 3, 3], 0, 2, false)[0]).toEqual({ segments: 3, faits: 2 });
    const p = perlesParEtape([3, 3, 3], 1, 1, false);
    expect(p.map((x) => x.faits)).toEqual([3, 1, 0]);
    expect(perleEnCours(p)).toBe(1);
    expect(perlesParEtape([3, 3, 3], 2, 3, true).every((x) => x.faits === 3)).toBe(true);
  });
  it('soir : la suite des 3 sourates répétée 3 fois = une perle par tour', () => {
    const neuf = Array(9).fill(1);
    expect(perlesParEtape(neuf, 0, 0, false, 3).map((x) => x.faits)).toEqual([0, 0, 0]);
    expect(perlesParEtape(neuf, 4, 0, false, 3).map((x) => x.faits)).toEqual([3, 1, 0]);
    expect(perleEnCours(perlesParEtape(neuf, 8, 1, true, 3))).toBe(-1);
  });
  it('deux versets, une fois chacun', () => {
    expect(perlesParEtape([1, 1], 1, 0, false).map((x) => x.faits)).toEqual([1, 0]);
  });
  it('une part de perle commence en haut', () => {
    expect(cheminPart(0, 4, 10)).toBe('M0 0 L0.00 -10.00 A10 10 0 0 1 10.00 0.00 Z');
  });
});
