import type React from 'react';

/**
 * 🎨 02/12 (Nadia) : palette « Crème et émeraude » de la carte des 99 noms d'Allah (apparence seulement).
 * Fond clair et lumineux pour donner envie aux enfants de réviser. Tout texte reste foncé sur fond clair.
 * (Quelques classes Tailwind de ces fichiers reprennent ces valeurs en dur : #0f7a55, #e3d6b0, #6b6347, #f3ecd9.)
 */
export const C99 = {
  /** Fond de la page et des fenêtres */
  fond: 'linear-gradient(180deg, #fffaf0 0%, #f3ecd9 100%)',
  bordure: '#d8c79a',
  bordureDouce: '#e3d6b0',
  /** Accent principal : titres, arabe du titre, numéros */
  emeraude: '#0f7a55',
  /** Barres de progression pleines, coches */
  emeraudeVif: '#159b6c',
  piste: '#e8dfc4',
  texte: '#2d2a1c',
  texteDoux: '#6b6347',
  /** Tuiles des noms */
  tuile: '#ffffff',
  tuileVerrouillee: '#f7f1e1',
  tuileMemoFond: '#e6f6ee',
  tuileMemoBord: '#9fd9bd',
  /** Boutons principaux (texte blanc) */
  bouton: 'linear-gradient(180deg, #22a77a 0%, #14946a 100%)',
  /** Rappels dorés (nom mémorisé, étoiles, ✦) : or lisible sur fond clair */
  or: '#b7791f',
  /** Or plus foncé pour les petits textes (meilleur contraste sur la crème) */
  orTexte: '#8a5a12',
  /** Fonds et bords légers */
  fondEmeraude: 'rgba(15,122,85,0.08)',
  bordEmeraude: 'rgba(15,122,85,0.30)',
  fondOr: 'rgba(183,121,31,0.10)',
  bordOr: 'rgba(183,121,31,0.40)',
  /** Encadrés « À relire » (jaune) et divergences (orange) : texte foncé */
  jauneTexte: '#854d0e',
  orangeTexte: '#9a3412',
  roseTexte: '#9d174d',
  rougeTexte: '#b42318',
  ombre: '0 2px 10px rgba(110,90,40,0.12)',
} as const;

/**
 * Couleurs de base (variables du thème) gardées CLAIRES dans la carte, même si l'appareil est en mode sombre
 * ou sur un fond de nuit : les blocs communs (zones de contenu, pastilles…) restent foncés sur la crème.
 */
export const THEME_CLAIR_99 = {
  '--background': '40 100% 97%',
  '--foreground': '50 23% 14%',
  '--card': '0 0% 100%',
  '--card-foreground': '50 23% 14%',
  '--muted': '43 50% 92%',
  '--muted-foreground': '48 21% 35%',
  '--border': '44 46% 77%',
  '--input': '44 46% 77%',
} as React.CSSProperties;

