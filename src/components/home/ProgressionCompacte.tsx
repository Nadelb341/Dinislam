import { cn } from '@/lib/utils';

/**
 * ⭕ L'anneau de progression des cases du menu du bas (03/12). La ligne des progrès de l'accueil (ProgressionCompacte)
 * a été RETIRÉE le 04/12 (Nadia : doublon des cercles du menu du bas).
 */
/** Couleur franche de l'anneau (et emoji / fond pastel de secours) par carte */
const STYLE: Record<string, { emoji: string; fond: string; couleur: string }> = {
  '/nourania': { emoji: '🌟', fond: '#fefce8', couleur: '#eab308' },
  '/sourates': { emoji: '📿', fond: '#eef2ff', couleur: '#4f46e5' },
  '/alphabet': { emoji: 'أ', fond: '#eff6ff', couleur: '#3b82f6' },
  '/invocations': { emoji: '🤲', fond: '#f5f3ff', couleur: '#8b5cf6' },
  '/priere': { emoji: '🕌', fond: '#ecfeff', couleur: '#06b6d4' },
  '/ramadan': { emoji: '🌙', fond: '#fff7ed', couleur: '#f97316' },
  '/coran': { emoji: '📗', fond: '#f0fdf4', couleur: '#16a34a' },
  '/grammaire': { emoji: '📖', fond: '#f0fdf4', couleur: '#10b981' },
  '/allah-names': { emoji: '✨', fond: '#fffbeb', couleur: '#b45309' },
};
const OR = '#d4a017';

/**
 * ⭕ Petit cercle de progression d'une case du MENU DU BAS (03/12, Nadia : remplace l'émoji des cartes qui ont un suivi chiffré).
 * Le décompte est DANS le cercle, sur 2 lignes (« 10 » puis « /17 ») pour rester lisible.
 * Terminé = cercle et fond dorés (pas de ⭐ ici : elle toucherait le ⋮ de l'enseignante). Taille donnée par `className`.
 */
const R_NAV = 14.5;
const CIRC_NAV = 2 * Math.PI * R_NAV;
/** `echelle` : taille des chiffres (03/12 : 1,5 dans le menu du bas, Nadia « 1,5 fois plus gros ») */
export function AnneauProgres({ path, valeur, total, className, echelle = 1 }: { path: string; valeur: number; total: number; className?: string; echelle?: number }) {
  const s = STYLE[path];
  const fini = total > 0 && valeur >= total;
  const part = total ? Math.min(1, valeur / total) : 0;
  const couleur = fini ? OR : s?.couleur ?? '#64748b';
  const fond = fini ? '#fef3c7' : s?.fond ?? '#f3f4f6';
  return (
    <span className={cn('relative block shrink-0', className)} aria-hidden="true">
      <svg viewBox="0 0 32 32" className="h-full w-full -rotate-90 overflow-visible">
        <circle cx="16" cy="16" r={R_NAV} fill={fond} stroke={`${couleur}33`} strokeWidth="2.6" />
        <circle cx="16" cy="16" r={R_NAV} fill="none" stroke={couleur} strokeWidth="2.6" strokeLinecap="round" strokeDasharray={`${CIRC_NAV * part} ${CIRC_NAV}`} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center font-extrabold tabular-nums leading-none text-[#3b2a1a]">
        <span style={{ fontSize: (valeur >= 100 ? 9 : 10.5) * echelle, color: fini ? '#a16207' : couleur, filter: 'brightness(.7)' }}>{valeur}</span>
        <span className="font-bold" style={{ fontSize: (total >= 100 ? 7 : 7.5) * echelle }}>/{total}</span>
      </span>
    </span>
  );
}
