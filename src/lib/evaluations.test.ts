import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CRITERES_DEFAUT, evolution, historiqueEleves, derniereParMatiere, aideCritere, criteresEleve, criteresNotes, estDepliee, moyenneEvaluations, noteFinale, formatNote, pluieEtoiles, titreEvaluation, type Critere } from './evaluations';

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
  // Règle changée par Nadia le 17/12/2026 vers 22 h : « changer ce titre par "Résultat de ton évaluation" […] et en dessous mettre en petit la date ».
  // Avant : titreEvaluation('2026-12-18') === 'Résultat de l’évaluation du 18/12'
  it('affichage à la française et titre « Résultat de ton évaluation » (date en petit en dessous)', () => {
    expect(formatNote(14.5)).toBe('14,5');
    expect(formatNote(16)).toBe('16');
    expect(titreEvaluation()).toBe('Résultat de ton évaluation');
    const c = readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8');
    // Règle changée par Nadia le 17/12/2026 vers 22 h 45 : « c'est marron et pas rouge ! je veux un rouge comme ça […] et je veux qu'il soit 2 fois plus gros ».
    // Avant : surligné bg-red-900, texte 15 px
    // Règle changée par Nadia le 17/12/2026 vers 23 h 15 : « finalement réduit le titre […] réduit le de "x1,50" et il faut le centrer ».
    // Avant : text-[30px], aligné à gauche
    expect(c).toMatch(/<mark data-titre-evaluation className="[^"]*bg-\[#d93a2b\][^"]*text-\[20px\]/);
    expect(c).toContain('<span className="min-w-0 flex-1 text-center">');
    expect(c).toContain('dateLongue(ev.date_eval)');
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

  // ——— 17/12 (Nadia) : 2ᵉ version ———
  it('professeure : un ou plusieurs élèves choisis (pas seulement un groupe) et des champs opaques', () => {
    const a = readFileSync('src/components/evaluations/NoteEvaluationAdmin.tsx', 'utf-8');
    expect(a).toContain('data-choix-eleves');
    expect(a).toContain('eleves: form.eleves');
    expect(a).not.toMatch(/<span>Groupe<\/span>/);
    expect(a).toContain("const PLEIN = 'bg-white dark:bg-slate-900");
    expect(a.match(/className=\{cn\('flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2', PLEIN\)\}/g)?.length).toBe(2);
  });
  it('professeure : les critères se choisissent pour CHAQUE élève', () => {
    expect(criteresEleve(C, null).map((c) => c.id)).toEqual(['memo', 'tajwid', 'prono']);
    expect(criteresEleve(C, ['memo', 'prono']).map((c) => c.id)).toEqual(['memo', 'prono']);
    const a = readFileSync('src/components/evaluations/NoteEvaluationAdmin.tsx', 'utf-8');
    expect(a).toContain('data-criteres-eleve');
    expect(a).toContain('criteres_actifs: l.actifs');
  });
  it('élève : « En savoir + » sur chaque critère, expliqué pour des enfants', () => {
    for (const c of C) expect(aideCritere(c).length).toBeGreaterThan(40);
    expect(aideCritere({ id: 'x', nom: 'Écoute', max: 4 })).toBe('');
    expect(aideCritere({ id: 'memo', nom: 'Mémorisation', max: 8, aide: 'Mon texte' })).toBe('Mon texte');
    expect(readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8')).toContain('En savoir +');
  });
  it('élève : matière au-dessus de la note, « — Ton professeur », environ 2 cm entre la note et le mot', () => {
    const c = readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8');
    expect(c.indexOf('data-matiere')).toBeLessThan(c.indexOf('data-polaroid'));
    expect(c).toContain('— Ton professeur');
    expect(c).not.toContain('Ta maîtresse');
    expect(c).toContain('gap-[2cm]');
    expect(c).not.toContain('data-enveloppe'); // déjà ouverte
  });
  it('élève : dépliée pendant 3 connexions, puis repliée (seulement le titre)', () => {
    expect([1, 2, 3].map(estDepliee)).toEqual([true, true, true]);
    expect(estDepliee(4)).toBe(false);
  });
  it('idées gardées : pluie d’étoiles à 16+, message vocal, notes dans le Bilan trimestriel', () => {
    expect(pluieEtoiles(16)).toBe(true); expect(pluieEtoiles(15.5)).toBe(false); expect(pluieEtoiles(null)).toBe(false);
    expect(readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8')).toContain('data-vocal-professeur');
    expect(readFileSync('src/components/evaluations/NoteEvaluationAdmin.tsx', 'utf-8')).toContain('<VocalEleve');
    expect(readFileSync('src/components/bilan/BilanTrimestriel.tsx', 'utf-8')).toContain('<EvaluationsPeriode');
    expect(moyenneEvaluations([16, 13, null])).toBe(14.5);
    expect(moyenneEvaluations([null])).toBeNull();
  });

  // ——— 17/12 soir (Nadia) ———
  it('élève : mot en gras, signature rouge gras, matière en vert gras 2× plus grande', () => {
    const c = readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8');
    expect(c).toMatch(/text-lg font-bold leading-snug/);
    expect(c).toMatch(/data-signature className="[^"]*font-bold text-\[#d93a2b\]/);
    expect(c).toMatch(/data-matiere className="text-\[28px\] font-extrabold[^"]*text-emerald-700/);
  });
  it('plusieurs matières : une sous l’autre (la dernière de chacune), séparées, + moyenne générale dès 2', () => {
    const ev = (id: string, matiere: string, date_eval: string) => ({ ev: { id, matiere, date_eval, group_id: null, criteres: C, publie: true, publie_le: null } });
    const l = derniereParMatiere([ev('a', 'sourate', '2026-12-01'), ev('b', 'nourania', '2026-12-10'), ev('c', 'sourate', '2026-12-17')]);
    expect(l.map((x) => x.ev.id)).toEqual(['c', 'b']);
    const c = readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8');
    expect(c).toContain('data-bloc-matiere');
    expect(c).toContain('border-t-4 border-double');
    expect(c).toContain('liste.length >= 2 ? moyenneEvaluations');
    expect(c).toContain('Moyenne générale');
  });

  // ——— 17/12 nuit (Nadia) ———
  it('élève : les critères sont pliés, « Détail de ta note » les déplie', () => {
    const c = readFileSync('src/components/evaluations/NoteEvaluationCarte.tsx', 'utf-8');
    expect(c).toContain('const [detail, setDetail] = useState(false);');
    expect(c).toContain("'Détail de ta note'");
    expect(c).toContain('!note.absent && detail && criteres.length > 0');
  });
  it('professeure : récapitulatif = une carte par élève DÉJÀ noté, historique par matière dans l’ordre des dates', () => {
    const ev = (id: string, matiere: string, date_eval: string) => ({ id, matiere, date_eval, group_id: null, criteres: C, publie: true, publie_le: null });
    const no = (id: string, evaluation_id: string, eleve_id: string, note: number | null, absent = false) => ({ id, evaluation_id, eleve_id, absent, points: {}, note, commentaire: null });
    const r = historiqueEleves([ev('a', 'sourate', '2026-12-17'), ev('b', 'sourate', '2026-12-01'), ev('c', 'nourania', '2026-12-10')],
      [no('1', 'a', 'norah', 16), no('2', 'b', 'norah', 12), no('3', 'c', 'norah', 14), no('4', 'a', 'rayan', null, true)]);
    expect(r.map((x) => x.eleveId)).toEqual(['norah', 'rayan']);  // un élève sans note n'apparaît pas
    const sourate = r[0].matieres.find((m) => m.matiere === 'sourate')!;
    expect(sourate.points.map((p) => p.valeur)).toEqual([12, 16]);
    expect(sourate.moyenne).toBe(14);
    expect(evolution(12, 16)).toBe('↗︎'); expect(evolution(16, 12)).toBe('↘︎'); expect(evolution(14, 14)).toBe('=');
    expect(readFileSync('src/components/evaluations/NoteEvaluationAdmin.tsx', 'utf-8')).toContain('<RecapEleves');
  });
});
