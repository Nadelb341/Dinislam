import { beforeEach, describe, expect, it } from 'vitest';
import { COMPTES_ENREGISTRES_CLE, ecrireComptesEnregistres, lireComptesEnregistres, remettreCompteEnregistre } from './comptesEnregistres';

// 03/12 (Nadia) : « Changer de compte » garde le nom de l'élève sous l'e-mail, et un compte retiré revient depuis la corbeille
describe('comptes enregistrés sur l\'appareil', () => {
  beforeEach(() => localStorage.removeItem(COMPTES_ENREGISTRES_CLE));

  it('lit les anciennes listes (e-mail seul) sans rien perdre', () => {
    localStorage.setItem(COMPTES_ENREGISTRES_CLE, JSON.stringify([{ email: 'a@x.fr' }, { email: 'b@x.fr', nom: ' Wiam ELB ' }, { pas: 'un compte' }]));
    expect(lireComptesEnregistres()).toEqual([{ email: 'a@x.fr' }, { email: 'b@x.fr', nom: 'Wiam ELB' }]);
  });

  it('liste illisible = liste vide (jamais de plantage)', () => {
    localStorage.setItem(COMPTES_ENREGISTRES_CLE, '{cassé');
    expect(lireComptesEnregistres()).toEqual([]);
  });

  it('remettre un compte depuis la corbeille : ajouté une seule fois, avec son nom', () => {
    ecrireComptesEnregistres([{ email: 'a@x.fr' }]);
    remettreCompteEnregistre({ email: 'b@x.fr', nom: 'Yacine' });
    remettreCompteEnregistre({ email: 'B@x.fr', nom: 'Yacine' });
    expect(lireComptesEnregistres()).toEqual([{ email: 'a@x.fr' }, { email: 'b@x.fr', nom: 'Yacine' }]);
  });
});
