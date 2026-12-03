import { useState, useRef, useCallback, useEffect } from 'react';
import { comportementDefilement, positionApresPalier } from '@/lib/defilementParPaliers';

// ⬇️⬆️ 03/12 (Nadia) : les flèches avancent PAR PALIERS (≈ un écran, 85 %) au lieu d'aller tout en haut / tout en bas d'un coup.
// Les noms scrollToTop / scrollToBottom sont gardés (utilisés partout) : ⬆️ remonte d'un écran, ⬇️ descend d'un écran.

// Pour les conteneurs / dialogs (ref + onScroll)
export function useScrollToTop() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);
  const [showBottom, setShowBottom] = useState(false);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 20;
    setShowTop(el.scrollTop > 200);
    setShowBottom(!atBottom);
  }, []);

  const palier = useCallback((sens: 'haut' | 'bas') => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: positionApresPalier(el.scrollTop, el.clientHeight, el.scrollHeight, sens), behavior: comportementDefilement() });
  }, []);
  const scrollToTop = useCallback(() => palier('haut'), [palier]);
  const scrollToBottom = useCallback(() => palier('bas'), [palier]);

  return { scrollRef, handleScroll, showTop, showBottom, scrollToTop, scrollToBottom };
}

/** Hauteur totale de la page (le plus grand des deux : selon le navigateur, body ou html porte la hauteur) */
function hauteurPage(): number {
  return Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
}

// Pour les pages entières (window.scroll)
export function useWindowScrollToTop() {
  const [showTop, setShowTop] = useState(false);
  const [showBottom, setShowBottom] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const atBottom = window.scrollY + window.innerHeight >= hauteurPage() - 20;
      setShowTop(window.scrollY > 200);
      setShowBottom(!atBottom);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // 03/12 (Nadia) : la page grandit quand son contenu arrive (chargement) → la flèche ⬇️ apparaît sans attendre un défilement
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
    ro?.observe(document.body);
    onScroll();
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); ro?.disconnect(); };
  }, []);

  const palier = useCallback((sens: 'haut' | 'bas') => {
    window.scrollTo({ top: positionApresPalier(window.scrollY, window.innerHeight, hauteurPage(), sens), behavior: comportementDefilement() });
  }, []);
  const scrollToTop = useCallback(() => palier('haut'), [palier]);
  const scrollToBottom = useCallback(() => palier('bas'), [palier]);

  return { showTop, showBottom, scrollToTop, scrollToBottom };
}
