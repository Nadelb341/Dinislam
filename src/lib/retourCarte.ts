/**
 * ⬅️ Où mène le bouton « Retour » (03/12 (Nadia)).
 *
 * Règle de Nadia :
 *  - sur une sous-page d'une carte (une leçon, une série, un onglet… = la même adresse avec « ?… » derrière),
 *    « Retour » ramène à la page d'ACCUEIL de cette carte (ex. /module/dhikr?onglet=series&serie=soir → /module/dhikr) ;
 *  - sur la page d'accueil d'une carte, « Retour » ramène à l'accueil de l'appli (/).
 *  - une fenêtre ou une étape interne (sans « ?… » dans l'adresse) peut se signaler avec `useRetourInterne` :
 *    « Retour » la ferme d'abord et laisse l'élève sur la page de la carte.
 *
 * `cibleRetour` est une fonction pure (testée dans retourCarte.test.ts).
 */
import { useEffect, useRef } from 'react';

/** Pages où le bouton commun ne s'affiche pas : l'accueil, et le bouclier (il a déjà son propre « Retour »). */
export function sansBoutonRetour(pathname: string): boolean {
  return pathname === '/' || pathname === '' || pathname === '/admin' || pathname.startsWith('/admin/');
}

/** Adresse où « Retour » emmène l'élève, ou null s'il n'y a pas de bouton sur cette page. */
export function cibleRetour(pathname: string, search = ''): string | null {
  // Une adresse qui finit par « / » (ex. /nourania/) = la même page
  const chemin = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (sansBoutonRetour(chemin)) return null;
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  // Sous-page de la carte (« ?lesson=3 », « ?onglet=series »…) → page d'accueil de la même carte
  if ([...params.keys()].length > 0) return chemin;
  // Page d'accueil d'une carte → accueil de l'appli
  return '/';
}

// ─── Fenêtres / étapes internes (sans « ?… » dans l'adresse) ──────────────────────────────────────────────
// La dernière ouverte est fermée en premier (pile).
type Fermer = () => void;
const pile: { id: number; fermer: { current: Fermer } }[] = [];
let compteur = 0;

/** Ferme la dernière étape interne ouverte. Renvoie true si une étape a été fermée (sinon le bouton change de page). */
export function fermerEtapeInterne(): boolean {
  const derniere = pile[pile.length - 1];
  if (!derniere) return false;
  derniere.fermer.current();
  return true;
}

/**
 * À mettre dans une page qui ouvre une étape interne sans changer l'adresse (ex. un dhikr en cours) :
 * `useRetourInterne(enCours !== null, () => setEnCours(null))` → le « Retour » commun ferme l'étape
 * et l'élève reste sur la page de la carte.
 */
export function useRetourInterne(actif: boolean, fermer: Fermer) {
  const ref = useRef(fermer);
  useEffect(() => { ref.current = fermer; });
  useEffect(() => {
    if (!actif) return;
    const id = ++compteur;
    pile.push({ id, fermer: ref });
    return () => {
      const i = pile.findIndex((e) => e.id === id);
      if (i >= 0) pile.splice(i, 1);
    };
  }, [actif]);
}
