import { useEffect, useState } from 'react';

/**
 * 👀 Essai d'un fond de saison (Nadia, 29/11 : « je dois pouvoir cliquer sur un des fonds d'écran et voir le rendu »).
 * L'enseignante touche une image dans bouclier › Apparence appli › Fond d'écran › 🍂 Saison : ce fond s'affiche derrière
 * toute l'appli, SUR SON APPAREIL SEULEMENT, pendant 15 minutes (ou jusqu'à « Arrêter l'essai »). Rien n'est changé pour
 * les élèves. Gardé dans le navigateur (localStorage) : l'essai continue d'une page à l'autre et marche sans réseau.
 */
export type SaisonFond = 'automne' | 'hiver' | 'printemps' | 'ete';
export interface EssaiFond { saison: SaisonFond; moment: 'jour' | 'nuit'; jusqua: number }

const CLE = 'dinislam_essai_fond';
const EVT = 'dinislam-essai-fond';
const DUREE = 15 * 60_000;

export function lireEssaiFond(): EssaiFond | null {
  try {
    const e = JSON.parse(localStorage.getItem(CLE) || 'null') as EssaiFond | null;
    return e && e.jusqua > Date.now() ? e : null;
  } catch { return null; }
}

export function lancerEssaiFond(saison: SaisonFond, moment: 'jour' | 'nuit') {
  try { localStorage.setItem(CLE, JSON.stringify({ saison, moment, jusqua: Date.now() + DUREE })); } catch { /* navigation privée */ }
  window.dispatchEvent(new Event(EVT));
}

export function arreterEssaiFond() {
  try { localStorage.removeItem(CLE); } catch { /* rien */ }
  window.dispatchEvent(new Event(EVT));
}

/** L'essai en cours (null = aucun) ; se termine tout seul au bout de 15 minutes */
export function useEssaiFond(): EssaiFond | null {
  const [essai, setEssai] = useState(lireEssaiFond);
  useEffect(() => {
    const maj = () => setEssai(lireEssaiFond());
    window.addEventListener(EVT, maj);
    window.addEventListener('storage', maj);
    const t = window.setInterval(maj, 30_000);
    return () => { window.removeEventListener(EVT, maj); window.removeEventListener('storage', maj); window.clearInterval(t); };
  }, []);
  return essai;
}
