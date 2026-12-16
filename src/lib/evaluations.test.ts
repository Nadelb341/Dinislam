import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CRITERES_DEFAUT, criteresNotes, noteFinale, formatNote, titreEvaluation, type Critere } from './evaluations';

/** 🏅 16/12 (Nadia) : « Note pour évaluation » — proposition 4 (mot de la maîtresse) + critères de la 3 + saisie de la 1. */
describe('Note pour évaluation', () => {
  const C: Critere[] = CRITERES_DEFAUT;
  it('3 critères proposés au départ : Mémorisation /8, Tajwid /6, Prononciation /6', () => {
    expect(C.map((c) => [c.nom, c.max])).toEqual([['Mémorisation', 8], ['Tajwid', 6], ['Prononciation', 6]]);
  });
  it('un critère SANS note ne s’affiche pas (choix de Nadia)', () => {
    expect(criteresNotes(C, { memo: 7, prono: 4 }).map((c) => c.nom)).toEqual(['Mémorisation', 'Prononciation']);
    expect(criteresNotes(C, { memo: 0 }).map((c) => c.nom)).toEqual(['Mémorisation']); // 0 est une vraie note
    expect(criteresNotes(C, {})).toEqual([]);
  });
  it('la note sur 20 se calcule toute seule avec les critères notés', () => {
    expect(noteFinale(C, { memo: 7, tajwid: 5, prono: 4 }, null)).toBe(16);
    expect(noteFinale(C, { memo: 8 }, null)).toBe(20);              // seulement les critères notés
    expect(noteFinale(C, { memo: 5, tajwid: 3 }, null)).toBe(11.5);  // arrondi au demi-point
  });
  it('sans critère noté : la note /20 tapée par l’enseignante', () => {
    expect(noteFinale(C, {}, 14.5)).toBe(14.5);
    expect(noteFinale([], {}, null)).toBeNull();
  });
  it('affichage à la française et titre de la carte', () => {
    expect(formatNote(14.5)).toBe('14,5');
    expect(formatNote(16)).toBe('16');
    expect(titreEvaluation('2026-12-18')).toBe('Résultat de l’évaluation du 18/12');
  });
  it('accueil de l’élève : la carte est AU-DESSUS de « Présence en classe »', () => {
    const idx = readFileSync('src/pages/Index.tsx', 'utf-8');
    const a = idx.indexOf('<NoteEvaluationCarte'); const b = idx.indexOf('<PresenceEnClasse repliable');
    expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(b);
  });
  it('tableau de bord : le bouton est JUSTE SOUS « Bilan trimestriel »', () => {
    const m = readFileSync('src/components/admin/AdminCommandModal.tsx', 'utf-8');
    const a = m.indexOf('<BoutonBilanTrimestriel'); const b = m.indexOf('🏅 Note pour évaluation'); const c = m.indexOf('Qui voit quelles cartes');
    expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(b).toBeLessThan(c);
    expect(readFileSync('src/pages/Admin.tsx', 'utf-8')).toContain("case 'note-evaluation'");
  });
  it('carte élève : la note en polaroid À GAUCHE (note seule), le mot de la maîtresse à droite', () => {
    const c = readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8');
    expect(c).toMatch(/data-polaroid[^>]*>/);
    expect(c.indexOf('data-polaroid')).toBeLessThan(c.indexOf('data-mot-maitresse'));
  });
  it('les parents voient aussi la note (Espace parents) et l’enseignante dans la fiche de l’élève', () => {
    expect(readFileSync('src/components/parents/EspaceParents.tsx', 'utf-8')).toContain('<NoteEvaluationCarte eleveId=');
    expect(readFileSync('src/components/admin/AdminStudentDetails.tsx', 'utf-8')).toContain('<NoteEvaluationCarte eleveId=');
  });
});
