import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';

/**
 * 📈 Carte « Progrès » de l'accueil (2026-11-02) : petits ANNEAUX (proposition B de la maquette — Nadia a dit « C » en comptant la
 * vignette « Aujourd'hui », c'est bien les anneaux qu'elle voulait), en plus fin + idées 1, 5, 8, 10 :
 * un anneau par carte (emoji au centre, l'anneau se remplit) + « 9/17 » à côté.
 * (1) toucher un anneau ouvre la carte ; (5) carte terminée à 100 % = anneau doré avec ⭐ ;
 * (8) mêmes emojis / images et fonds pastel que les cases du menu du bas (03/12 : les grandes cartes de l'accueil sont retirées) ; (10) placée sous le cahier de texte (Index.tsx).
 * ✨ Animations (choix de Nadia, en continu et en douceur, classes `prog-*` dans index.css) : emojis qui rebondissent à tour de rôle,
 * point lumineux qui fait le tour de l'anneau, halo néon de la couleur de la carte ; carte terminée = étincelles + ⭐ qui fait un tour.
 * « Réduire les animations » du téléphone = tout immobile.
 * 🎨 2026-11-02 (« un peu fade ») : fond pastel léger en dégradé + chaque anneau dans une pastille teintée de la couleur de SA carte.
 * Les anneaux affichés = les cartes que l'élève voit sur son accueil (Index.tsx s'en charge).
 * 2026-11-03 (choix de Nadia) : carte terminée = on GARDE son emoji/image (anneau doré + étincelles + petite ⭐ dans le coin
 * qui fait un tour) pour la reconnaître ; nom court de la carte écrit sous l'anneau.
 */
export interface ElementProgression {
  path: string; label: string; valeur: number; total: number | null;
  /** Nom court écrit sous l'anneau (sinon `label`) */
  court?: string;
  /** Visuel de la carte de l'accueil (sinon celui de STYLE) */
  emoji?: string; fond?: string; image?: string;
}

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
const R = 13;
const CIRC = 2 * Math.PI * R;

/**
 * ⭕ Petit cercle de progression d'une case du MENU DU BAS (03/12, Nadia : remplace l'émoji des cartes qui ont un suivi chiffré).
 * Mêmes couleurs que la ligne des progrès ; le décompte est DANS le cercle, sur 2 lignes (« 10 » puis « /17 ») pour rester lisible.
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

export function ProgressionCompacte({ elements }: { elements: ElementProgression[] }) {
  const navigate = useNavigate();
  if (!elements.length) return null;

  return (
    <div className="prog-carte rounded-2xl border border-amber-100 bg-gradient-to-r from-amber-50/80 via-sky-50/80 to-violet-50/80 px-2 py-2 shadow-card dark:border-border dark:from-amber-950/20 dark:via-sky-950/20 dark:to-violet-950/20">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {elements.map((e, i) => {
          const s = STYLE[e.path];
          const fini = !!e.total && e.valeur >= e.total;
          // Prière : pas de total → anneau plein léger (seulement le nombre de prières validées)
          const part = e.total ? Math.min(1, e.valeur / e.total) : e.valeur > 0 ? 1 : 0;
          const couleur = fini ? OR : s?.couleur ?? '#64748b';
          const emoji = e.emoji ?? s?.emoji ?? '📚';
          const fond = e.fond ?? s?.fond ?? '#f3f4f6';
          return (
            <button key={e.path} type="button" onClick={() => navigate(e.path)}
              aria-label={`${e.label} : ${e.total !== null ? `${e.valeur} sur ${e.total}` : `${e.valeur} validées`}${fini ? ', terminé' : ''}. Ouvrir la carte`}
              title={e.label}
              className="flex flex-col items-center rounded-2xl border px-1.5 pb-1 pt-0.5 transition-transform active:scale-95"
              style={{ backgroundColor: `${couleur}14`, borderColor: `${couleur}33` }}>
              <span className="flex items-center gap-1">
              <span className={cn('relative h-8 w-8 shrink-0', fini && 'prog-fini')}>
                {/* ⚡ 03/12 (audit de fluidité) : la lueur qui « respire » n'anime plus un filtre (recalculé à chaque image) ;
                    3 calques superposés : le fond, la lueur forte (préparée une fois, seule sa transparence s'anime) et l'anneau
                    avec sa lueur douce + le point. Même rendu. L'anneau « Prière » (sans total, transparent) garde l'ancienne façon. */}
                {e.total !== null ? (
                  <>
                    <svg viewBox="0 0 32 32" className="h-8 w-8 -rotate-90 overflow-visible" aria-hidden="true">
                      <circle cx="16" cy="16" r={R} fill={fini ? '#fef3c7' : fond} stroke={`${couleur}26`} strokeWidth="3.5" />
                    </svg>
                    <svg viewBox="0 0 32 32" className="prog-neon-lueur pointer-events-none absolute inset-0 h-8 w-8 -rotate-90 overflow-visible" aria-hidden="true"
                      style={{ ['--prog-c' as string]: couleur, animationDelay: `${i * 0.5}s` }}>
                      <circle cx="16" cy="16" r={R} fill="none" stroke={couleur} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${CIRC * part} ${CIRC}`} />
                    </svg>
                    <svg viewBox="0 0 32 32" className="pointer-events-none absolute inset-0 h-8 w-8 -rotate-90 overflow-visible" aria-hidden="true">
                      <circle cx="16" cy="16" r={R} fill="none" stroke={couleur} strokeWidth="3.5" strokeLinecap="round"
                        strokeDasharray={`${CIRC * part} ${CIRC}`} className="prog-neon-base" style={{ ['--prog-c' as string]: couleur }} />
                      {/* Point lumineux qui fait le tour, chacun à son rythme */}
                      <circle cx="29" cy="16" r="2" fill="#fff" className="prog-point" style={{ filter: `drop-shadow(0 0 2px ${couleur})`, animationDuration: `${4.5 + i * 0.6}s` }} />
                    </svg>
                  </>
                ) : (
                  <svg viewBox="0 0 32 32" className="h-8 w-8 -rotate-90 overflow-visible" aria-hidden="true">
                    <circle cx="16" cy="16" r={R} fill={fini ? '#fef3c7' : fond} stroke={`${couleur}26`} strokeWidth="3.5" />
                    <circle cx="16" cy="16" r={R} fill="none" stroke={couleur} strokeWidth="3.5" strokeLinecap="round"
                      strokeDasharray={`${CIRC * part} ${CIRC}`} className="prog-neon opacity-40"
                      style={{ ['--prog-c' as string]: couleur, animationDelay: `${i * 0.5}s` }} />
                    {/* Point lumineux qui fait le tour, chacun à son rythme */}
                    <circle cx="29" cy="16" r="2" fill="#fff" className="prog-point" style={{ filter: `drop-shadow(0 0 2px ${couleur})`, animationDuration: `${4.5 + i * 0.6}s` }} />
                  </svg>
                )}
                <span className={cn('absolute inset-0 flex items-center justify-center text-sm leading-none', emoji === 'أ' && 'font-arabic')}>
                  <span className={fini ? undefined : 'prog-hop'} style={fini ? undefined : { animationDelay: `${i * 0.8}s` }}>
                    {e.image
                      ? <img src={e.image} alt="" className="h-4 w-4 rounded object-cover" loading="lazy" width={16} height={16} />
                      : emoji}
                  </span>
                </span>
                {/* Terminée : petite ⭐ dans le coin, qui fait un tour de temps en temps */}
                {fini && <span className="prog-etoile absolute -right-1.5 -top-1.5 z-[2] text-[11px] leading-none" aria-hidden="true">⭐</span>}
              </span>
              <span className="text-xs font-extrabold tabular-nums" style={{ color: fini ? '#a16207' : couleur }}>
                {e.valeur}{e.total !== null && <span className="font-medium text-muted-foreground">/{e.total}</span>}
              </span>
              </span>
              <span className="whitespace-nowrap text-[9px] font-semibold leading-tight text-muted-foreground">{e.court ?? e.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
