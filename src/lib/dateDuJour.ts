/**
 * 📅 La date du jour, en français et selon le calendrier de l'hégire (déplacée de l'ancienne carte « Prochaine prière »
 * de l'accueil, retirée le 01/12 à la demande de Nadia : la date est maintenant à côté du titre de la carte « Dhikr du jour »).
 * Calcul sur l'appareil (Intl) : marche sans réseau.
 */
const MOIS_HEGIRE = [
  'Mouharram', 'Safar', "Rabi' Al Awwal", "Rabi' Al Thani",
  'Joumada Al Oula', 'Joumada Al Akhira', 'Rajab', "Cha'bane",
  'Ramadan', 'Chawwal', "Dhou Al Qi'da", 'Dhou Al Hijja',
];

/** « Mardi 1 décembre 2026 » */
export function dateGregorienne(d: Date = new Date()): string {
  const brut = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return brut.charAt(0).toUpperCase() + brut.slice(1);
}

/** « 22 Joumada Al Akhira 1448 » (vide si l'appareil ne connaît pas ce calendrier) */
export function dateHegire(d: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
    const jour = parts.find((p) => p.type === 'day')?.value;
    const mois = parts.find((p) => p.type === 'month')?.value;
    const annee = parts.find((p) => p.type === 'year')?.value?.replace(/\D/g, '');
    if (jour && mois && annee) return `${jour} ${MOIS_HEGIRE[parseInt(mois) - 1] ?? ''} ${annee}`;
  } catch { /* calendrier indisponible : ignoré */ }
  return '';
}
