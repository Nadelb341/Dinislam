/**
 * ✅ Bouclier › Corrections › 📝 Devoirs libres (Nadia, 2026-12-03 : « Mustapha a envoyé ses devoirs libres, je ne les vois nulle part »).
 * Logique seule (sans écran), testée dans correctionsDevoirsLibres.test.ts.
 * - Un rendu « à corriger » = `devoirs_rendus.statut = 'rendu'` d'un devoir `type = 'libre'`.
 * - La tuile « Devoirs » ne compte plus ces rendus (sinon ils seraient comptés deux fois dans « Corrections » et dans le bouclier).
 */

export interface RenduAvecDevoir {
  id: string;
  statut: string | null;
  rendu_at: string | null;
  devoir?: { type?: string | null } | null;
}

export const estRenduLibre = (r: Pick<RenduAvecDevoir, 'devoir'>) => r.devoir?.type === 'libre';

/** Rendus envoyés par l'élève et pas encore corrigés */
export const estACorriger = (r: Pick<RenduAvecDevoir, 'statut'>) => r.statut === 'rendu';

/** Rendus déjà traités par l'enseignante (historique consultable) */
export const estDejaCorrige = (r: Pick<RenduAvecDevoir, 'statut'>) => r.statut === 'corrige' || r.statut === 'a_refaire';

const temps = (iso: string | null) => (iso ? new Date(iso).getTime() : 0);

/** À corriger : devoirs libres seulement, le plus ANCIEN envoi d'abord (celui qui attend depuis le plus longtemps) */
export function libresACorriger<T extends RenduAvecDevoir>(rendus: T[]): T[] {
  return rendus.filter((r) => estRenduLibre(r) && estACorriger(r)).sort((a, b) => temps(a.rendu_at) - temps(b.rendu_at));
}

/** Historique : devoirs libres déjà validés ou renvoyés à refaire, le plus RÉCENT d'abord */
export function libresDejaCorriges<T extends RenduAvecDevoir>(rendus: T[]): T[] {
  return rendus.filter((r) => estRenduLibre(r) && estDejaCorrige(r)).sort((a, b) => temps(b.rendu_at) - temps(a.rendu_at));
}

/**
 * Compteurs des tuiles « Devoirs » et « Devoirs libres » à partir des rendus en attente (`statut = 'rendu'`) :
 * chaque rendu compte dans UNE seule tuile.
 */
export function compterRendusEnAttente(rendus: Pick<RenduAvecDevoir, 'statut' | 'devoir'>[]): { homework: number; devoirsLibres: number } {
  let homework = 0, devoirsLibres = 0;
  for (const r of rendus) {
    if (!estACorriger(r)) continue;
    if (estRenduLibre(r)) devoirsLibres += 1; else homework += 1;
  }
  return { homework, devoirsLibres };
}
