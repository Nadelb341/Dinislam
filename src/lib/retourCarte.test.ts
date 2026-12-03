import { describe, expect, it } from 'vitest';
import { cibleRetour, fermerEtapeInterne, sansBoutonRetour } from './retourCarte';
import { positionApresPalier } from './defilementParPaliers';

// 03/12 (Nadia) : « Retour » = page d'accueil de la carte depuis une sous-page, accueil de l'appli depuis la page d'une carte.
describe('cibleRetour', () => {
  it("pas de bouton sur l'accueil ni dans le bouclier", () => {
    expect(cibleRetour('/')).toBeNull();
    expect(cibleRetour('/', '?open=todo')).toBeNull();
    expect(cibleRetour('/admin', '?section=reglages-devoirs')).toBeNull();
    expect(sansBoutonRetour('/admin')).toBe(true);
    expect(sansBoutonRetour('/administration')).toBe(false);
  });

  it("page d'accueil d'une carte → accueil de l'appli", () => {
    expect(cibleRetour('/nourania')).toBe('/');
    expect(cibleRetour('/module/dhikr', '')).toBe('/');
    expect(cibleRetour('/coran', '?')).toBe('/');
    expect(cibleRetour('/nourania/')).toBe('/');
  });

  it("sous-page d'une carte → page d'accueil de la même carte", () => {
    expect(cibleRetour('/nourania', '?lesson=3')).toBe('/nourania');
    expect(cibleRetour('/module/dhikr', '?onglet=series&serie=soir')).toBe('/module/dhikr');
    expect(cibleRetour('/coran', 'tab=lieu&sourate=12')).toBe('/coran');
    expect(cibleRetour('/priere/', '?apres=1')).toBe('/priere');
  });

  it("sans étape interne ouverte, rien n'est fermé", () => {
    expect(fermerEtapeInterne()).toBe(false);
  });
});

// 03/12 (Nadia) : flèches « par paliers » = environ un écran (85 %) par appui
describe('positionApresPalier', () => {
  it('descend de 85 % de la hauteur visible', () => {
    expect(positionApresPalier(0, 800, 5000, 'bas')).toBe(680);
    expect(positionApresPalier(680, 800, 5000, 'bas')).toBe(1360);
  });
  it('remonte de 85 %', () => {
    expect(positionApresPalier(1360, 800, 5000, 'haut')).toBe(680);
  });
  it('ne dépasse jamais le haut ni le bas', () => {
    expect(positionApresPalier(300, 800, 5000, 'haut')).toBe(0);
    expect(positionApresPalier(4000, 800, 5000, 'bas')).toBe(4200);
    expect(positionApresPalier(0, 800, 600, 'bas')).toBe(0);
  });
});
