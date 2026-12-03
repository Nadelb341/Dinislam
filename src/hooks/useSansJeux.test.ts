import { describe, expect, it, vi } from 'vitest';

// Le hook lit Supabase : on ne teste ici que la règle pure (pas de vraie connexion)
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null, isAdmin: false }) }));

import { AGE_SANS_JEUX, ageDepuisFiche, estSansJeux } from './useSansJeux';

// 🎓 03/12 (Nadia) : plus aucun jeu des décors pour les élèves de 16 ans et plus
describe('règle « sans jeux » (16 ans et plus)', () => {
  it('le seuil est 16 ans', () => {
    expect(AGE_SANS_JEUX).toBe(16);
  });
  it('moins de 16 ans : les jeux restent', () => {
    expect(estSansJeux(6, false)).toBe(false);
    expect(estSansJeux(15, false)).toBe(false);
  });
  it('16 ans et plus : plus de jeux', () => {
    expect(estSansJeux(16, false)).toBe(true);
    expect(estSansJeux(17, false)).toBe(true);
    expect(estSansJeux(45, false)).toBe(true);
  });
  it('âge inconnu : comportement d\'avant (jeux)', () => {
    expect(estSansJeux(null, false)).toBe(false);
    expect(estSansJeux(undefined, false)).toBe(false);
    expect(estSansJeux(Number.NaN, false)).toBe(false);
  });
  it("l'enseignante garde tout (hors mode fantôme, où la session est celle de l'élève)", () => {
    expect(estSansJeux(40, true)).toBe(false);
  });
});

describe('âge calculé depuis la fiche', () => {
  const aujourdhui = new Date(2026, 11, 3); // 3 décembre 2026
  it('date de naissance en priorité', () => {
    expect(ageDepuisFiche({ age: 30, date_of_birth: '2010-12-03' }, aujourdhui)).toBe(16); // anniversaire aujourd'hui
    expect(ageDepuisFiche({ age: 30, date_of_birth: '2010-12-04' }, aujourdhui)).toBe(15); // demain
  });
  it('sinon l\'âge saisi', () => {
    expect(ageDepuisFiche({ age: 17, date_of_birth: null }, aujourdhui)).toBe(17);
  });
  it('rien de connu : null', () => {
    expect(ageDepuisFiche({ age: null, date_of_birth: null }, aujourdhui)).toBeNull();
    expect(ageDepuisFiche(null, aujourdhui)).toBeNull();
  });
  it('16 ans aujourd\'hui → sans jeux ; 15 ans → jeux', () => {
    expect(estSansJeux(ageDepuisFiche({ age: null, date_of_birth: '2010-12-03' }, aujourdhui), false)).toBe(true);
    expect(estSansJeux(ageDepuisFiche({ age: null, date_of_birth: '2010-12-04' }, aujourdhui), false)).toBe(false);
  });
});
