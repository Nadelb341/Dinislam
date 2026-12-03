import type { UserProgress } from '@/hooks/useUserProgress';

/**
 * 📈 Progrès de chaque carte (03/12 (Nadia) : sorti d'Index.tsx pour servir à DEUX endroits) :
 * la ligne des progrès de l'accueil (`ProgressionCompacte`) ET le petit cercle des cases du menu du bas (`BottomNav`).
 * Une seule règle → les deux affichent toujours le même chiffre.
 */
export interface ProgresCarte { label: string; court: string; valeur: number; total: number | null }

export function progresParChemin(progress: UserProgress): Record<string, ProgresCarte> {
  return {
    '/sourates': { label: 'Sourates', court: 'Sourates', valeur: progress.sourates.validated, total: progress.sourates.total },
    '/nourania': { label: 'Nourania', court: 'Nourania', valeur: progress.nourania.validated, total: progress.nourania.total },
    '/ramadan': { label: 'Ramadan', court: 'Ramadan', valeur: progress.ramadan.completed, total: progress.ramadan.total },
    '/alphabet': { label: 'Alphabet', court: 'Alphabet', valeur: progress.alphabet.validated, total: progress.alphabet.total },
    '/invocations': { label: 'Invocations', court: 'Invocations', valeur: progress.invocations.memorized, total: progress.invocations.total },
    '/priere': { label: 'Prière', court: 'Prière', valeur: progress.prayer.validated, total: null },
    '/coran': { label: "Coran (Juz' terminés)", court: 'Coran', valeur: progress.coran.validated, total: progress.coran.total },
    '/grammaire': { label: 'Grammaire (leçons faites)', court: 'Grammaire', valeur: progress.grammaire.validated, total: progress.grammaire.total },
    '/allah-names': { label: "99 Noms d'Allah", court: '99 Noms', valeur: progress.allahNames.validated, total: progress.allahNames.total },
  };
}

/**
 * Cette carte a-t-elle un progrès à montrer ? Même règle que la ligne des progrès de l'accueil :
 * carte de l'appli (builtin) connue, total ≠ 0, et (enseignante) carte pas réglée « Personne » / (élève) carte qu'il voit.
 * `avecTotal` : le menu du bas ne montre un cercle QUE si le total est connu (Prière n'a pas de total → elle garde son émoji).
 */
export function progresDeCarte(
  m: { is_builtin: boolean | null; builtin_path: string | null },
  carte: Record<string, ProgresCarte> | null,
  { fermeePourTous, avecTotal = false }: { fermeePourTous: boolean; avecTotal?: boolean },
): ProgresCarte | null {
  if (!carte || fermeePourTous || !m.is_builtin || !m.builtin_path) return null;
  const p = carte[m.builtin_path];
  if (!p || p.total === 0) return null;
  if (avecTotal && p.total === null) return null;
  return p;
}
