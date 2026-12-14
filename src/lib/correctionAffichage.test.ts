import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { titreCorrectionRecitation, lireMessageCorrection } from './correctionAffichage';

// Promesses de Nadia (14/12)
describe('Message de correction allégé', () => {
  it('titre court : sourate, verset ou basmala', () => {
    expect(titreCorrectionRecitation('Az-Zalzala (Le Séisme)', null)).toBe('📝 Correction de la sourate Az-Zalzala (Le Séisme)');
    expect(titreCorrectionRecitation('Az-Zalzala (Le Séisme)', 3)).toBe('📝 Correction du verset 3 · Az-Zalzala (Le Séisme)');
    expect(titreCorrectionRecitation('Az-Zalzala (Le Séisme)', 0)).toBe('📝 Correction de la basmala · Az-Zalzala (Le Séisme)');
  });
  it('ancien message : titre + commentaire seuls, sans la longue phrase', () => {
    const ancien = '📝 Ton professeur a corrigé ta récitation de Az-Zalzala (Le Séisme) (la basmala)\n💬 « test »\n🎧 Écoute sa correction ci-dessous, puis touche le bouton en dessous.';
    expect(lireMessageCorrection(ancien)).toEqual({ titre: '📝 Ton professeur a corrigé ta récitation de Az-Zalzala (Le Séisme) (la basmala)', commentaire: 'test' });
    expect(lireMessageCorrection('📝 Correction de la sourate Al-Fil').commentaire).toBeNull();
  });
  it('la messagerie affiche « Voici son commentaire » et le bouton reste', () => {
    const src = readFileSync('src/components/messaging/MessagingDialog.tsx', 'utf-8');
    expect(src).toContain('lireMessageCorrection(msg.message)');
    expect(src).toContain('Voici son commentaire');
    expect(src).toContain('texteBoutonCorrection(msg.content)');
    expect(readFileSync('src/lib/messageCorrection.ts', 'utf-8')).not.toContain('Écoute sa correction ci-dessous');
    expect(readFileSync('src/components/admin/AdminRecitationReview.tsx', 'utf-8')).toContain('titreCorrectionRecitation(sourateName, rec.verset)');
  });
});

describe('Page d\'une sourate : noms des 3 cartes et bouton valider (14/12)', () => {
  const src = readFileSync('src/components/sourates/SourateDetailDialog.tsx', 'utf-8');
  it('les 3 cartes portent les nouveaux noms', () => {
    expect(src).toContain("'Enregistrement pendant le cours'");
    expect(src).toContain("'Envoyer ma récitation'");
    expect(src).toContain("'Sourate en PDF'");
  });
  it('le bouton dit « Clique ICI pour valider sourate entière »', () => {
    expect(src).toContain('✅ Clique ICI pour valider sourate entière');
  });
});
