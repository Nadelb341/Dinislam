/**
 * 📝 Message de correction allégé (demande de Nadia, 14/12) :
 *  1. un titre court « Correction de la sourate … » (ou du verset / de la basmala),
 *  2. « Voici son commentaire » + le commentaire bien mis en évidence,
 *  3. l'audio de la réponse du professeur,
 *  4. le bouton « Aller dans la sourate » (gardé).
 * Fonctions sans base de données : testées dans correctionAffichage.test.ts.
 */

/** Titre du message quand le professeur corrige une récitation de sourate (entière, un verset ou la basmala). */
export function titreCorrectionRecitation(nomSourate: string, verset: number | null | undefined): string {
  if (verset == null) return `📝 Correction de la sourate ${nomSourate}`;
  if (verset === 0) return `📝 Correction de la basmala · ${nomSourate}`;
  return `📝 Correction du verset ${verset} · ${nomSourate}`;
}

/** Lit le texte gardé d'un message de correction (anciens comme nouveaux) : le titre et le commentaire seuls.
 *  Les anciennes lignes d'explication (« 🎧 Écoute sa correction… », « 👉 Touche le bouton… ») ne sont plus affichées. */
export function lireMessageCorrection(message: string): { titre: string; commentaire: string | null } {
  const lignes = message.split('\n').map((l) => l.trim()).filter(Boolean);
  const titre = lignes[0] ?? '';
  const ligneCom = lignes.slice(1).find((l) => l.startsWith('💬'));
  const commentaire = ligneCom ? ligneCom.replace(/^💬\s*/, '').replace(/^«\s*/, '').replace(/\s*»$/, '').trim() || null : null;
  return { titre, commentaire };
}
