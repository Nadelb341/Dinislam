/**
 * 🕌 Carte « Jour du Vendredi (Joumou'a) » (Nadia, 04/12 : présentation C « la journée heure par heure »).
 * La frise du vendredi : Matin → Avant la prière → La prière → Après le 'Asr, d'après les horaires de prière de la ville de l'élève.
 * Le moment présent brille (seulement le vendredi). Tout se calcule sur l'appareil : marche sans réseau.
 */
export type MomentVendredi = 'matin' | 'avant' | 'priere' | 'apres';

/** « Avant la prière » commence 1 h 30 avant le Dhohr (ghousl, habits, parfum, puis partir tôt) */
export const AVANT_PRIERE_MIN = 90;
/** L'heure exaucée (avis de la dernière heure après le 'Asr) : la dernière heure avant le Maghrib */
export const HEURE_EXAUCEE_MIN = 60;

export interface HorairesVendredi { fajr: Date; dhuhr: Date; asr: Date; maghrib: Date }

export const estVendredi = (d: Date) => d.getDay() === 5;

/** Jours avant le prochain vendredi (0 = aujourd'hui) */
export function joursAvantVendredi(d: Date): number {
  return (5 - d.getDay() + 7) % 7;
}

/** Le moment du vendredi en cours, ou null (pas vendredi, avant le Fajr, après le Maghrib) */
export function momentVendredi(maintenant: Date, h: HorairesVendredi | null): MomentVendredi | null {
  if (!h || !estVendredi(maintenant)) return null;
  const t = maintenant.getTime();
  if (t < h.fajr.getTime() || t >= h.maghrib.getTime()) return null;
  if (t >= h.asr.getTime()) return 'apres';
  if (t >= h.dhuhr.getTime()) return 'priere';
  if (t >= h.dhuhr.getTime() - AVANT_PRIERE_MIN * 60_000) return 'avant';
  return 'matin';
}

/** L'heure exaucée (dernière heure avant le Maghrib) : début, fin, et minutes restantes si on est dedans */
export function heureExaucee(maintenant: Date, maghrib: Date | null): { debut: Date; fin: Date; resteMin: number | null } | null {
  if (!maghrib) return null;
  const debut = new Date(maghrib.getTime() - HEURE_EXAUCEE_MIN * 60_000);
  const t = maintenant.getTime();
  const dedans = estVendredi(maintenant) && t >= debut.getTime() && t < maghrib.getTime();
  return { debut, fin: maghrib, resteMin: dedans ? Math.ceil((maghrib.getTime() - t) / 60_000) : null };
}

export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')} h ${String(d.getMinutes()).padStart(2, '0')}`;

/** Heure courte pour la frise : « 12:40 » */
export const hcourt = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
