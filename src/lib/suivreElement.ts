/**
 * ⚡ 03/12 (audit de fluidité) : suivre la place d'un élément de la page SANS la relire à chaque image.
 *
 * Avant : l'écureuil et le personnage du cache-cache relisaient la position de leur cachette (getBoundingClientRect)
 * 60 fois par seconde, même quand rien ne bougeait → le téléphone ne se reposait jamais.
 * Maintenant, la place est recalculée seulement quand quelque chose peut l'avoir changée :
 *  - défilement, changement de taille de l'écran ou de la page, retour dans l'appli ;
 *  - un minuteur d'une seconde vérifie si la cachette a bougé toute seule ; si oui (ex. le dromadaire qui marche),
 *    c'est une cachette « qui bouge » : on la suit À CHAQUE IMAGE comme avant, jusqu'au bout.
 * Au départ, on suit à chaque image (la page finit de s'afficher), puis on se met au repos.
 * Le rendu est le même qu'avant ; seules les images où rien ne change ne sont plus recalculées.
 */

const IMMOBILE_MS = 1500;
const VERIFICATION_MS = 1000;

interface Place { x: number; y: number; w: number; h: number }
const placeDe = (r: DOMRect): Place => ({ x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height });
const memePlace = (a: Place | null, b: Place) =>
  !!a && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5;

/**
 * @param el  l'élément à suivre
 * @param maj appelée avec sa position à l'écran (comme avant, une fois par image utile) ; elle place ce qui le suit
 * @returns   la fonction pour arrêter le suivi
 */
export function suivreElement(el: HTMLElement, maj: (r: DOMRect) => void): () => void {
  let arrete = false;
  let raf = 0;
  let enContinu = true; // au départ : à chaque image, le temps que la page se pose
  let immobileDepuis = performance.now();
  let derniere: Place | null = null;
  let bouge = false; // cachette qui bouge toute seule (vue par le minuteur) → suivie à chaque image, comme avant

  const tour = (now: number) => {
    raf = 0;
    if (arrete) return;
    if (!document.hidden) {
      const r = el.getBoundingClientRect();
      maj(r);
      const p = placeDe(r);
      if (!memePlace(derniere, p)) immobileDepuis = now;
      else if (enContinu && !bouge && now - immobileDepuis > IMMOBILE_MS) enContinu = false;
      derniere = p;
    }
    if (enContinu) raf = requestAnimationFrame(tour);
  };
  const demander = () => { if (!raf && !arrete) raf = requestAnimationFrame(tour); };

  // Toutes les secondes : la cachette a-t-elle bougé toute seule ? (aucun dessin si rien n'a changé)
  const verifier = () => {
    if (arrete || document.hidden || enContinu) return;
    const p = placeDe(el.getBoundingClientRect());
    if (!memePlace(derniere, p)) { bouge = true; enContinu = true; immobileDepuis = performance.now(); demander(); }
  };
  const minuteur = window.setInterval(verifier, VERIFICATION_MS);

  const auRetour = () => { if (!document.hidden) demander(); };
  window.addEventListener('scroll', demander, { passive: true, capture: true });
  window.addEventListener('resize', demander);
  document.addEventListener('visibilitychange', auRetour);
  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    ro = new ResizeObserver(demander);
    ro.observe(el);
    ro.observe(document.body);
  }
  demander();

  return () => {
    arrete = true;
    if (raf) cancelAnimationFrame(raf);
    clearInterval(minuteur);
    window.removeEventListener('scroll', demander, { capture: true });
    window.removeEventListener('resize', demander);
    document.removeEventListener('visibilitychange', auRetour);
    ro?.disconnect();
  };
}
