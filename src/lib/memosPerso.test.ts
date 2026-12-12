import { describe, expect, it } from 'vitest';
import { memosAJeter, memosRanges } from './memosPerso';

const m = (id: string, fait: boolean, position: number, fait_le: string | null = null) =>
  ({ id, fait, position, fait_le, created_at: '2026-12-01T10:00:00Z' });

describe('mémos perso', () => {
  it('pas faits en haut, faits barrés en bas', () => {
    const l = [m('a', true, 0, '2026-12-10T00:00:00Z'), m('b', false, 2), m('c', false, 1), m('d', true, 3, '2026-12-11T00:00:00Z')];
    expect(memosRanges(l).map((x) => x.id)).toEqual(['c', 'b', 'd', 'a']);
  });
  it('coché depuis plus d’un mois → corbeille, pas avant', () => {
    const l = [m('vieux', true, 0, '2026-11-01T00:00:00Z'), m('recent', true, 1, '2026-12-01T00:00:00Z'), m('afaire', false, 2)];
    expect(memosAJeter(l, new Date('2026-12-12T12:00:00Z')).map((x) => x.id)).toEqual(['vieux']);
  });
});
