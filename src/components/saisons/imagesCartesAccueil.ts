import { imageDeCarte } from './dessinsAutomne';
import { imageDeCarteHiver } from './dessinsHiver';
import { imageDeCarteRamadan } from './dessinsRamadan';
import { imageDeCarteClair } from './dessinsPrintempsEte';

/**
 * 🐿️ Les petites images de saison EN HAUT À DROITE des cartes de l'accueil (réglage « Images en haut à droite des cartes »,
 * Décorations saisons). Avant le 03/12 elles étaient posées sur les grandes cartes (retirées) ; 04/12 (Nadia : « je veux les
 * garder ») : elles vont sur TOUTES les cartes de l'accueil, actuelles et futures, à tour de rôle (10 images).
 * Rendu : variables CSS --sticker-1 … --sticker-10 sur `.accueil-cartes` + règle `::after` dans index.css (aucun élément ajouté).
 */
export const NB_STICKERS = 10;
const enUrl = (inner: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${inner}</svg>`)}")`;

export function stickersSaison(saison: 'automne' | 'hiver' | 'printemps' | 'ete' | 'ramadan'): Record<string, string> {
  const img = (i: number) => saison === 'ramadan' ? imageDeCarteRamadan('', i)
    : saison === 'hiver' ? imageDeCarteHiver('', i)
    : saison === 'automne' ? imageDeCarte('', i)
    : imageDeCarteClair(saison, '', i);
  return Object.fromEntries(Array.from({ length: NB_STICKERS }, (_, i) => [`--sticker-${i + 1}`, enUrl(img(i))]));
}
