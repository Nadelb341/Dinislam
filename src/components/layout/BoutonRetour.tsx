import { useEffect, useRef } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import { cibleRetour, fermerEtapeInterne } from '@/lib/retourCarte';

/**
 * ⬅️ « ← Retour » en haut à gauche de CHAQUE page sauf l'accueil (règle commune de Nadia du 2026-11-05, appliquée à Dinislam le
 * 2026-11-18). Le bouclier (/admin) a déjà son propre « Retour » : pas de doublon.
 *
 * 03/12 (Nadia) :
 *  - le bouton est FIXE : il reste visible en haut à gauche quand on fait défiler (collé juste sous l'en-tête et les bandeaux
 *    collés en haut, zones sûres du téléphone respectées). À sa place d'origine, il garde sa propre ligne : il ne recouvre
 *    jamais un titre ; quand on défile, le texte passe DESSOUS un bouton plein (fond de carte + liseré + ombre, lisible jour et nuit).
 *  - il ramène à la page d'ACCUEIL de la carte depuis une sous-page (leçon, série, onglet… = « ?… » dans l'adresse),
 *    et à l'accueil de l'appli depuis la page d'accueil d'une carte (`cibleRetour`, lib/retourCarte.ts).
 *  - une étape interne signalée par la page (`useRetourInterne`) est fermée d'abord.
 *
 * @param decalage place en plus sous l'en-tête (px) quand un autre élément fixe est déjà là (pastille « Cours en direct »)
 */
export function BoutonRetour({ decalage = 0 }: { decalage?: number }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const cible = cibleRetour(pathname, search);
  const ref = useRef<HTMLDivElement>(null);

  // Hauteur des éléments collés en haut de l'écran (en-tête, bandeau rouge « Active tes notifications », mode fantôme…) :
  // le bouton se colle JUSTE en dessous, jamais par-dessus.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const racine = el.closest('.app-racine');
    const mesurer = () => {
      let bas = 0;
      const candidats = racine ? Array.from(racine.children) : [];
      for (const c of candidats) {
        if (!(c instanceof HTMLElement) || c.contains(el)) continue;
        const st = getComputedStyle(c);
        if (st.position !== 'sticky' || st.display === 'none') continue;
        const haut = parseFloat(st.top);
        if (Number.isNaN(haut)) continue;
        bas = Math.max(bas, haut + c.offsetHeight);
      }
      el.style.setProperty('--retour-haut', `${Math.round(bas)}px`);
    };
    mesurer();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(mesurer) : null;
    const mo = racine && typeof MutationObserver !== 'undefined' ? new MutationObserver(() => {
      mesurer();
      // un bandeau qui arrive ou repart : on l'observe aussi
      if (ro && racine) for (const c of Array.from(racine.children)) ro.observe(c);
    }) : null;
    if (ro && racine) for (const c of Array.from(racine.children)) ro.observe(c);
    if (mo && racine) mo.observe(racine, { childList: true });
    window.addEventListener('resize', mesurer);
    return () => { ro?.disconnect(); mo?.disconnect(); window.removeEventListener('resize', mesurer); };
  }, [cible]);

  if (cible === null) return null;

  const retour = () => {
    if (fermerEtapeInterne()) return;
    // Remonter en haut de la page de la carte (ou de l'accueil), sans animation
    navigate(cible);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div ref={ref}
      className="bouton-retour-fixe pointer-events-none sticky z-40 mb-2 flex pr-4 pl-[max(1rem,env(safe-area-inset-left,0px))]"
      style={{ top: `calc(var(--retour-haut, calc(3.5rem + env(safe-area-inset-top, 0px))) + 0.5rem + ${decalage}px)` }}>
      <button type="button" onClick={retour}
        aria-label={cible === '/' ? "Retour à l'accueil de l'appli" : 'Retour à la page de la carte'}
        className="pointer-events-auto inline-flex min-h-9 items-center gap-1.5 rounded-full border-2 border-primary/40 bg-card px-3 py-1.5 text-sm font-bold text-primary shadow-lg ring-1 ring-white/70 hover:bg-muted dark:ring-white/10">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Retour
      </button>
    </div>
  );
}
