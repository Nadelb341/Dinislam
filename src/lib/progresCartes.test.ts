import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { progresDeCarte, progresParChemin } from './progresCartes';
import type { UserProgress } from '@/hooks/useUserProgress';

const progres: UserProgress = {
  sourates: { validated: 10, total: 115 }, nourania: { validated: 3, total: 17 }, ramadan: { completed: 0, total: 0 },
  alphabet: { validated: 5, total: 28 }, invocations: { memorized: 2, total: 16 }, prayer: { validated: 4 },
  allahNames: { validated: 0, total: 99 }, coran: { validated: 1, total: 30 }, grammaire: { validated: 0, total: 12 },
};
const carte = (builtin_path: string | null, is_builtin = true) => ({ builtin_path, is_builtin });

describe('progrès des cartes (ligne des progrès + cercle du menu du bas, 03/12)', () => {
  const map = progresParChemin(progres);
  it('carte avec un total : cercle 10/115', () => {
    expect(progresDeCarte(carte('/sourates'), map, { fermeePourTous: false, avecTotal: true })).toMatchObject({ valeur: 10, total: 115 });
  });
  it('Prière (pas de total) : dans la ligne des progrès, mais PAS de cercle dans le menu du bas', () => {
    expect(progresDeCarte(carte('/priere'), map, { fermeePourTous: false })).not.toBeNull();
    expect(progresDeCarte(carte('/priere'), map, { fermeePourTous: false, avecTotal: true })).toBeNull();
  });
  it('total 0, carte fermée à tous (enseignante), carte sans suivi ou créée par Nadia : rien', () => {
    expect(progresDeCarte(carte('/ramadan'), map, { fermeePourTous: false })).toBeNull();
    expect(progresDeCarte(carte('/nourania'), map, { fermeePourTous: true })).toBeNull();
    expect(progresDeCarte(carte('/module/dhikr'), map, { fermeePourTous: false })).toBeNull();
    expect(progresDeCarte(carte('/sourates', false), map, { fermeePourTous: false })).toBeNull();
    expect(progresDeCarte(carte('/sourates'), null, { fermeePourTous: false })).toBeNull();
  });
});

describe('🧷 fonctions des anciennes grandes cartes de l\'accueil : toujours dans le menu du bas (03/12)', () => {
  const nav = readFileSync(resolve(__dirname, '../components/layout/BottomNav.tsx'), 'utf8');
  it.each([
    'Modifier la carte', 'Gérer le contenu', 'Voir la progression', 'Vu par', 'Fermer à tout le monde', 'Ouvrir à tout le monde',
    'Afficher à…', 'Qui voit quelles cartes', 'Déplacer avant', 'Déplacer après', 'Nouvelle carte', 'DraftDot', 'module_visits', 'AnneauProgres',
  ])('%s', (texte) => expect(nav).toContain(texte));
});
