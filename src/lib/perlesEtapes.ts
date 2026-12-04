/**
 * 📿 Perles « coupées » (Nadia, 04/12) : une perle par dhikr (ex. Al-Ikhlâs, Al-Falaq, An-Nâs), coupée en autant de parts
 * que de fois à le dire (3 fois → 3 parts). Chaque part devient dorée à son tour ; la perle entière dorée → la suivante.
 * `cycle` (série du soir, Al-Boukhârî 5017) : la suite entière se répète (les 3 sourates, puis encore, 3 fois) →
 * une perle par TOUR, coupée en autant de parts que de sourates.
 */
export interface PerleEtape { segments: number; faits: number }

export function perlesParEtape(nombres: number[], etape: number, compte: number, fini: boolean, cycle?: number): PerleEtape[] {
  if (cycle && cycle > 0) {
    const tours = Math.ceil(nombres.length / cycle);
    return Array.from({ length: tours }, (_, r) => ({ segments: cycle, faits: fini ? cycle : Math.max(0, Math.min(cycle, etape - r * cycle)) }));
  }
  return nombres.map((n, i) => {
    const s = Math.max(1, n);
    return { segments: s, faits: fini || i < etape ? s : i === etape ? Math.min(compte, s) : 0 };
  });
}

/** La perle en cours (la 1ʳᵉ pas encore toute dorée), -1 si tout est fait */
export const perleEnCours = (perles: PerleEtape[]) => perles.findIndex((p) => p.faits < p.segments);

/** La « part » de perle (secteur) n° k sur s, autour de (0, 0), rayon r ; la 1ʳᵉ part commence en haut */
export function cheminPart(k: number, s: number, r: number): string {
  const a0 = -Math.PI / 2 + (k * 2 * Math.PI) / s, a1 = a0 + (2 * Math.PI) / s;
  const p = (a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return `M0 0 L${p(a0)} A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`;
}
