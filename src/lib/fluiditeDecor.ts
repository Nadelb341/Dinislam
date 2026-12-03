/**
 * ⚡ 03/12 (audit de fluidité) : aider les vieux téléphones sans rien changer à ce qu'on voit.
 *
 * 1. `creerCadence()` : les décors animés (flocons, feuilles, papillons, pluie…) se dessinent ~30 fois par seconde
 *    au lieu de 60 ou 120 (à l'œil, le mouvement est le même : les positions suivent toujours le vrai temps écoulé).
 *    Pendant les premières secondes, elle MESURE si le téléphone suit. S'il n'y arrive pas, elle prévient le décor
 *    (qui enlève alors une partie des flocons / feuilles) et le note sur l'appareil (la fois suivante, le décor
 *    démarre directement allégé).
 * 2. `appareilLeger()` / `poserClasseAppareil()` : classe `appareil-leger` sur <html>, posée UNE fois et gardée sur
 *    l'appareil, pour les téléphones faibles : le flou derrière les cartes (très coûteux) est remplacé par un fond de
 *    carte un peu plus opaque (index.css). Les téléphones récents et les ordinateurs gardent le flou.
 * Rien n'est envoyé : tout vit sur l'appareil (marche sans réseau).
 */

const CLE_LEGER = 'dinislam_appareil_leger';
const CLE_DECOR_ALLEGE = 'dinislam_decor_allege';
export const CLASSE_APPAREIL_LEGER = 'appareil-leger';

/** ~30 images par seconde (un peu de marge pour les écrans à 60 Hz dont les images arrivent à 16,6 ms) */
const PAS_MS = 1000 / 30 - 4;
/** La mesure commence après le démarrage (la page finit de s'afficher) et dure quelques secondes */
const MESURE_DEBUT_MS = 2500, MESURE_FIN_MS = 6500;
/** Moins de ~25 images par seconde en moyenne (médiane) = le téléphone n'y arrive pas */
const SEUIL_LENT_MS = 40;

const lire = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const ecrire = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } };

/** Le décor a déjà été trop lourd pour cet appareil (mesuré une fois) → il démarre allégé */
export function decorAllege(): boolean { return lire(CLE_DECOR_ALLEGE) === '1'; }

/** Moitié des éléments si le décor a été mesuré trop lourd sur cet appareil (jamais moins de `min`) */
export function nombreAllege(n: number, min = 3): number { return decorAllege() ? Math.max(min, Math.round(n / 2)) : n; }

/** Indices matériels d'un téléphone / d'une tablette faible (écran tactile seulement : un ordinateur garde le flou) */
function materielFaible(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const tactile = !!window.matchMedia?.('(pointer: coarse)').matches;
  if (!tactile) return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coeurs = nav.hardwareConcurrency;
  const memoire = nav.deviceMemory;
  return (typeof coeurs === 'number' && coeurs > 0 && coeurs <= 4) || (typeof memoire === 'number' && memoire > 0 && memoire <= 4);
}

/** Cet appareil est-il « léger » (déjà noté, ou matériel faible) ? */
export function appareilLeger(): boolean {
  return lire(CLE_LEGER) === '1' || decorAllege() || materielFaible();
}

/** Pose la classe sur <html> (une fois au démarrage de l'appli) et la garde sur l'appareil */
export function poserClasseAppareil(): void {
  try {
    if (!appareilLeger()) return;
    ecrire(CLE_LEGER, '1');
    document.documentElement.classList.add(CLASSE_APPAREIL_LEGER);
  } catch { /* jamais bloquant */ }
}

function marquerDecorTropLourd(): void {
  ecrire(CLE_DECOR_ALLEGE, '1');
  ecrire(CLE_LEGER, '1');
  try { document.documentElement.classList.add(CLASSE_APPAREIL_LEGER); } catch { /* rien */ }
}

/** Médiane d'une liste de durées */
export function mediane(valeurs: number[]): number {
  if (!valeurs.length) return 0;
  const t = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}

export interface Cadence {
  /** À appeler à chaque image (requestAnimationFrame) : `true` = on dessine cette image (≈ 30 par seconde) */
  doitDessiner: (now: number) => boolean;
  /** Après une pause (onglet caché) : on repart sans compter le temps d'absence */
  reprendre: (now: number) => void;
}

/**
 * Limiteur ~30 images/s + mesure de la fluidité pendant les premières secondes.
 * `surLenteur` est appelé UNE fois si le téléphone n'arrive pas à suivre (le décor retire alors des éléments).
 */
export function creerCadence(surLenteur?: () => void): Cadence {
  let dernierDessin = -Infinity;
  let precedente = -1;
  let debut = -1;
  let mesureFinie = decorAllege(); // déjà allégé : rien à mesurer
  const ecarts: number[] = [];
  return {
    doitDessiner(now: number) {
      if (debut < 0) debut = now;
      if (!mesureFinie) {
        const depuis = now - debut;
        if (precedente >= 0 && depuis >= MESURE_DEBUT_MS && !document.hidden) ecarts.push(now - precedente);
        if (depuis >= MESURE_FIN_MS) {
          mesureFinie = true;
          if (ecarts.length >= 20 && mediane(ecarts) > SEUIL_LENT_MS) {
            marquerDecorTropLourd();
            try { surLenteur?.(); } catch { /* jamais bloquant */ }
          }
        }
      }
      precedente = now;
      if (now - dernierDessin < PAS_MS) return false;
      dernierDessin = now;
      return true;
    },
    reprendre(now: number) {
      precedente = -1;
      dernierDessin = -Infinity;
      if (debut >= 0 && !mesureFinie) { debut = now; ecarts.length = 0; }
    },
  };
}

/**
 * 🖼️ Images préparées UNE fois (hors écran), puis recopiées à chaque image du décor : bien moins de calcul qu'un
 * dégradé ou une ombre floue recréés pour chaque flocon 30 fois par seconde. Le rendu est le même : l'image est
 * dessinée à la résolution réelle de l'écran (dpr).
 */
export class ReserveImages {
  private images = new Map<string, HTMLCanvasElement | null>();
  /**
   * @param cle    nom unique (forme + taille + couleur…)
   * @param cote   taille de l'image en px CSS (carré)
   * @param dpr    résolution de l'écran
   * @param dessin dessine dans un repère en px CSS, centre au milieu (cote / 2, cote / 2)
   */
  obtenir(cle: string, cote: number, dpr: number, dessin: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement | null {
    const k = `${cle}@${dpr}`;
    if (this.images.has(k)) return this.images.get(k) ?? null;
    let cv: HTMLCanvasElement | null = null;
    try {
      cv = document.createElement('canvas');
      const px = Math.max(1, Math.ceil(cote * dpr));
      cv.width = px; cv.height = px;
      const ctx = cv.getContext('2d');
      if (!ctx) cv = null;
      else { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.translate(cote / 2, cote / 2); dessin(ctx); }
    } catch { cv = null; }
    // Garde-fou mémoire : au-delà de 400 images, on repart de zéro (n'arrive pas en usage normal)
    if (this.images.size > 400) this.images.clear();
    this.images.set(k, cv);
    return cv;
  }
}

/** Arrondi d'une taille au quart de pixel (pour réutiliser la même image préparée) */
export const auQuart = (v: number) => Math.max(0.25, Math.round(v * 4) / 4);
