/**
 * ❄️ Les cartes de l'accueil « habillées » selon la saison (Nadia, 04/12 : « chaque carte déjà existante et future, qui se trouve
 * dans l'accueil » ; hiver = neige posée dessus). Une carte = chaque enfant direct de `.accueil-cartes` (Index.tsx), sauf
 * `.sans-neige` (rangée de jeux, liste invisible) et ce qui est vide ou caché. MÊME sélecteur que la règle CSS de index.css
 * (à changer ENSEMBLE). La neige grossit doucement et tombe quand on touche la carte (DecorHiver.tsx).
 */
export const SELECTEUR_CARTES_NEIGE = '.carte-accueil, .accueil-cartes > :not(.sans-neige):not([hidden]):not(:empty)';
