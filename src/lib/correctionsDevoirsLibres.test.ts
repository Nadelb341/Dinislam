import { describe, expect, it } from 'vitest';
import { compterRendusEnAttente, libresACorriger, libresDejaCorriges } from './correctionsDevoirsLibres';

const r = (id: string, statut: string | null, type: string | null, rendu_at: string | null = '2026-12-01T10:00:00Z') =>
  ({ id, statut, rendu_at, devoir: type === null ? null : { type } });

describe('✅ Corrections › 📝 Devoirs libres', () => {
  it('compte chaque rendu en attente dans UNE seule tuile (Devoirs ou Devoirs libres)', () => {
    const liste = [r('1', 'rendu', 'libre'), r('2', 'rendu', 'sourate'), r('3', 'corrige', 'libre'), r('4', 'a_refaire', 'libre'), r('5', 'rendu', null)];
    expect(compterRendusEnAttente(liste)).toEqual({ homework: 2, devoirsLibres: 1 });
  });
  it('rien en attente : deux zéros', () => {
    expect(compterRendusEnAttente([])).toEqual({ homework: 0, devoirsLibres: 0 });
  });
  it("à corriger : seulement les devoirs libres envoyés, le plus ancien d'abord", () => {
    const liste = [r('recent', 'rendu', 'libre', '2026-12-02T18:00:00Z'), r('vieux', 'rendu', 'libre', '2026-11-30T08:00:00Z'),
      r('sourate', 'rendu', 'sourate'), r('valide', 'corrige', 'libre')];
    expect(libresACorriger(liste).map((x) => x.id)).toEqual(['vieux', 'recent']);
  });
  it("historique : validés et « à refaire », le plus récent d'abord, jamais les autres devoirs", () => {
    const liste = [r('a', 'corrige', 'libre', '2026-11-28T10:00:00Z'), r('b', 'a_refaire', 'libre', '2026-12-01T10:00:00Z'),
      r('c', 'rendu', 'libre'), r('d', 'corrige', 'nourania')];
    expect(libresDejaCorriges(liste).map((x) => x.id)).toEqual(['b', 'a']);
  });
});
