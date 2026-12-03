/**
 * ⬇️⬆️ Flèches de défilement « PAR PALIERS » (03/12 (Nadia)).
 * Chaque appui avance (ou recule) d'environ un écran : 85 % de la hauteur visible, pour garder un peu de ce qu'on lisait.
 * Fonctions pures (testées dans defilementParPaliers.test.ts), utilisées par `hooks/useScrollToTop.ts`
 * (pages entières ET fenêtres / dialogues qui défilent).
 */

/** Part de la hauteur visible parcourue à chaque appui */
export const PART_DU_PALIER = 0.85;

/**
 * Position visée après un appui.
 * @param position   position actuelle (scrollTop / scrollY)
 * @param visible    hauteur visible (clientHeight / innerHeight)
 * @param total      hauteur totale du contenu (scrollHeight)
 * @param sens       'bas' = avancer d'un palier, 'haut' = reculer d'un palier
 */
export function positionApresPalier(position: number, visible: number, total: number, sens: 'haut' | 'bas'): number {
  const max = Math.max(0, total - visible);
  const pas = Math.max(40, Math.round(visible * PART_DU_PALIER));
  const cible = sens === 'bas' ? position + pas : position - pas;
  return Math.min(max, Math.max(0, cible));
}

/** L'appareil demande moins d'animations → saut direct, sinon défilement en douceur */
export function comportementDefilement(): ScrollBehavior {
  try {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'auto';
  } catch { /* navigateur ancien : on garde la douceur */ }
  return 'smooth';
}
