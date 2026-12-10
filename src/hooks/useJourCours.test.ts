import { describe, expect, it } from 'vitest';
import { titreEnregistrement } from './useJourCours';

describe('titre de l\'enregistrement du cours', () => {
  it('suit le jour de cours de l\'élève', () => {
    expect(titreEnregistrement([3])).toBe('Enregistrement de mercredi');
    expect(titreEnregistrement([7])).toBe('Enregistrement de dimanche');
    expect(titreEnregistrement([3, 3])).toBe('Enregistrement de mercredi');
    expect(titreEnregistrement([7, 3])).toBe('Enregistrement de mercredi et dimanche');
    expect(titreEnregistrement([])).toBe('Enregistrement du cours');
  });
});
