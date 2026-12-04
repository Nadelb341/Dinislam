import { Children, Fragment, isValidElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Met à plat les fragments (<>…</>) pour envelopper chaque carte séparément */
function aPlat(children: ReactNode): ReactNode[] {
  const out: ReactNode[] = [];
  Children.forEach(children, (c) => {
    if (c === null || c === undefined || typeof c === 'boolean') return;
    if (isValidElement<{ children?: ReactNode }>(c) && c.type === Fragment) out.push(...aPlat(c.props.children));
    else out.push(c);
  });
  return out;
}

/**
 * ❄️🐿️ Les cartes de l'accueil « habillées » selon la saison (Nadia, 04/12 : « chaque carte déjà existante et future ») :
 * neige posée dessus en hiver + petite image de saison en haut à droite. Chaque carte est mise dans une enveloppe
 * (`.carte-habillee`, sans boîte : `display: contents`) ; dès qu'elle contient une vraie carte (visible, dans la page, plus de
 * 24 px de haut), l'enveloppe devient un bloc `data-habillee` qui porte la neige (::before) et l'image (::after) —
 * ainsi rien n'est coupé par une carte qui cache ce qui dépasse de ses bords, et une carte ajoutée plus tard est habillée toute seule.
 */
export function AccueilCartes({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const racine = ref.current;
    if (!racine) return;
    const classer = () => {
      for (const w of Array.from(racine.children) as HTMLElement[]) {
        // Une rangée « sans-neige » (jeux, liste invisible) n'est pas une carte
        const carte = !w.querySelector(':scope > .sans-neige') && (Array.from(w.children) as HTMLElement[]).some((c) => {
          const cs = getComputedStyle(c);
          return cs.position !== 'fixed' && cs.position !== 'absolute' && cs.display !== 'none' && c.getBoundingClientRect().height > 24;
        });
        if (carte !== w.hasAttribute('data-habillee')) w.toggleAttribute('data-habillee', carte);
      }
    };
    classer();
    const mo = new MutationObserver(classer);
    mo.observe(racine, { childList: true, subtree: true });
    const ro = new ResizeObserver(classer);
    ro.observe(racine);
    return () => { mo.disconnect(); ro.disconnect(); };
  }, []);
  return (
    <div ref={ref} className={cn('accueil-cartes flex flex-col gap-6', className)} style={style}>
      {aPlat(children).map((c, i) => (
        <div key={isValidElement(c) && c.key != null ? String(c.key) : i} className="carte-habillee">{c}</div>
      ))}
    </div>
  );
}
