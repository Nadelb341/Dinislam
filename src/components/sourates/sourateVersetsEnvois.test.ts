import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

// Promesses de Nadia (15/12) sur la page d'une sourate
const dialog = () => readFileSync('src/components/sourates/SourateDetailDialog.tsx', 'utf-8');

describe('Page d\'une sourate (15/12)', () => {
  it('sous les 3 cartes : la récitation envoyée et « En attente de réponse de ton professeur »', () => {
    expect(existsSync('src/components/sourates/EnvoiSourateEnAttente.tsx')).toBe(true);
    const c = readFileSync('src/components/sourates/EnvoiSourateEnAttente.tsx', 'utf-8');
    expect(c).toContain('⏳ En attente de réponse de ton professeur');
    expect(c).toContain(".eq('student_id', user!.id)"); // 🔒 seulement SES envois
    expect(c).toContain("['student-recitations', sourateId, user?.id]"); // même clé que la liste : à jour dès l'envoi
    expect(dialog()).toContain('<EnvoiSourateEnAttente sourateId={dbId} />');
  });
  it('la réponse du professeur est sur fond rouge clair', () => {
    const p = readFileSync('src/components/sourates/SourateRecitationPanel.tsx', 'utf-8');
    expect(p).toMatch(/data-reponse-prof className="bg-red-100/);
  });
  it('chaque verset : cadre gros pointillés vert foncé + titre « Verset N » blanc sur vert foncé', () => {
    const s = dialog();
    expect(s).toContain('border-[3px] border-dashed border-green-800');
    expect(s).toContain('bg-green-800');
    expect(s).toContain('<CadreVerset key={num} titre={groupLabel}');
    expect(s).toContain('<CadreVerset key={verseNum} titre={`Verset ${verseNum}`}');
    expect(s).toContain("const groupLabel = covered.length > 1 ? `Versets ${covered[0]} à ${covered[covered.length - 1]}` : `Verset ${num}`;");
  });
});
