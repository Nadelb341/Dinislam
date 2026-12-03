import { useState, useEffect, useLayoutEffect, useRef, lazy, Suspense, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'sonner';
import { DraftDot } from '@/components/shared/DraftDot';
import { OPEN_ADMIN_EVENT, GROUP_MESSAGE_EVENT, type OpenAdminDetail, type GroupMessageDetail } from '@/lib/adminBridge';
import { Check, Headphones, Mic, MicOff } from 'lucide-react';
import { ZOOM_RACINE_ID, ZOOM_URL, basculerMicro, rejoindreCours, useZoomCours } from '@/lib/zoomCours';
import { supabase } from '@/integrations/supabase/client';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { BoutonEntete, PASTILLE } from '@/components/layout/IconeEntete';
import UserSettingsDialog from '@/components/settings/UserSettingsDialog';
import AccountSwitcher from '@/components/auth/AccountSwitcher';
import { useNavigate, useLocation } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import NewMessageNotification from '@/components/messaging/NewMessageNotification';
import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import { useAdminPendingCounts } from '@/hooks/useAdminPendingCounts';
import { useMonitoringErrorCount } from '@/hooks/useMonitoringErrorCount';
import { usePendingDrafts } from '@/hooks/useDrafts';
import { SilentBoundary } from '@/components/shared/SilentBoundary';
// ⚡ 2026-11-07 (audit DETTE) : le bouclier et la messagerie admin (avec leurs graphiques) ne sont téléchargés
// QUE par l'enseignante. Avant, chaque élève les recevait dans le fichier principal (≈ 2 Mo).
const AdminCommandModal = lazy(() => import('@/components/admin/AdminCommandModal'));
const AdminMessagingDialog = lazy(() => import('@/components/messaging/AdminMessagingDialog'));
// ⚡ 03/12 (audit de fluidité) : la messagerie de l'élève est un morceau à part, chargé juste APRÈS l'affichage de la page
// (le fichier de départ de l'appli est plus léger) ; elle reste montée comme avant (brouillon, mise à jour en direct).
const MessagingDialog = lazy(() => import('@/components/messaging/MessagingDialog'));


const ZoomIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <rect width="20" height="20" rx="4" fill="#2D8CFF"/>
    <rect x="2.5" y="5.5" width="9.5" height="9" rx="1.5" fill="white"/>
    <path d="M13.5 8.2l3.8-2.2v7.8l-3.8-2.2V8.2z" fill="white"/>
  </svg>
);

interface HeaderProps {
  title?: string;
  showBack?: boolean;
}

const Header = ({
  title = 'Dinislam',
  showBack = false
}: HeaderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, user } = useAuth();
  const [showMessaging, setShowMessaging] = useState(false);
  const zoom = useZoomCours();
  const rejoindre = async () => {
    const racine = document.getElementById(ZOOM_RACINE_ID);
    if (!racine) return;
    let nom = '';
    try { nom = (await supabase.from('profiles').select('full_name').eq('user_id', user?.id ?? '').maybeSingle()).data?.full_name || ''; } catch { /* hors ligne */ }
    await rejoindreCours(racine, nom);
  };
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminInitial, setAdminInitial] = useState<OpenAdminDetail | null>(null);
  const [groupMessagePrefill, setGroupMessagePrefill] = useState<GroupMessageDetail | null>(null);

  // Ouvertures demandées depuis ailleurs (carte « À FAIRE » de l'accueil…)
  useEffect(() => {
    const onOpenAdmin = (e: Event) => {
      setAdminInitial((e as CustomEvent<OpenAdminDetail>).detail);
      setShowAdminModal(true);
    };
    const onGroupMessage = (e: Event) => {
      setGroupMessagePrefill((e as CustomEvent<GroupMessageDetail>).detail);
      setShowMessaging(true);
    };
    window.addEventListener(OPEN_ADMIN_EVENT, onOpenAdmin);
    window.addEventListener(GROUP_MESSAGE_EVENT, onGroupMessage);
    return () => {
      window.removeEventListener(OPEN_ADMIN_EVENT, onOpenAdmin);
      window.removeEventListener(GROUP_MESSAGE_EVENT, onGroupMessage);
    };
  }, []);
  const { unreadCount, hasNewMessage, clearNewMessageFlag } = useUnreadMessages();
  const pendingCounts = useAdminPendingCounts();
  const monitoringErrors = useMonitoringErrorCount();
  // Chiffre rouge du bouclier = choses à valider + brouillons pas terminés (2026-10-19)
  const drafts = usePendingDrafts(user?.id, isAdmin);
  const shieldTotal = pendingCounts.total + drafts.length;

  // Auto-open messaging from URL param ?open=messages
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('open') === 'messages') {
      clearNewMessageFlag();
      setShowMessaging(true);
      // Adresse nettoyée par le routeur (sinon un 2e lien identique n'ouvrirait plus rien, 2026-10-30)
      navigate(location.pathname, { replace: true });
    }
    // Notification touchée (enseignante) : ouvrir directement le bon écran du bouclier, ex. ?admin=sourates-validations
    const adminSection = params.get('admin');
    if (adminSection && isAdmin) {
      setAdminInitial({ section: adminSection });
      setShowAdminModal(true);
      navigate(location.pathname, { replace: true });
    }
  }, [location.search, location.pathname, clearNewMessageFlag, isAdmin, navigate]);

  const handleOpenMessaging = () => {
    clearNewMessageFlag();
    setShowMessaging(true);
  };

  const isHome = location.pathname === '/';
  const rangee = useRef<HTMLDivElement>(null);

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-gradient-to-r from-primary via-primary to-royal-dark shadow-royal safe-top">
        {/* 2026-11-04 : 9 icônes de 40 px ne tenaient pas sur un iPhone (la maison sortait de l'écran) → 36 px et sans marge sur téléphone */}
        {/* 2026-11-19 (Nadia) : icônes centrées dans la barre */}
        {/* 2026-11-26 (Nadia : téléphone tourné) : en paysage peu haut, barre plus fine (44 px) et icônes de 36 px */}
        <div className="flex items-center justify-center h-14 px-1 sm:px-4 paysage:h-11">

          <div ref={rangee} className="flex items-center gap-0 sm:gap-1 [&>button]:h-9 [&>button]:w-9 sm:[&>button]:h-10 sm:[&>button]:w-10 paysage:[&>button]:h-9 paysage:[&>button]:w-9">
            {/* 🏠 03/12 (Nadia) : l'accueil tout à GAUCHE, juste avant ⚙️ */}
            {!isHome && (
              <BoutonEntete nom="accueil" onClick={() => navigate('/')} aria-label="Accueil" title="Accueil" />
            )}
            <UserSettingsDialog />
            <AccountSwitcher />
            <BoutonEntete nom="messages" onClick={handleOpenMessaging} aria-label="Messages" title="Messages">
              {unreadCount > 0 && (
                <Badge className={`absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs bg-orange-500 border-2 border-primary ${PASTILLE} ${hasNewMessage ? 'animate-pulse' : ''}`}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Badge>
              )}
              {/* Message commencé mais pas envoyé */}
              <DraftDot
                tiny
                draftKey={isAdmin ? ['dinislam_admin_new_msg', 'dinislam_admin_group_msg', 'dinislam_admin_reply_'] : user ? `messaging_student_${user.id}` : null}
                className="absolute -bottom-0.5 -right-0.5 text-[10px]"
              />
            </BoutonEntete>
            {/* 🎥 27/11 (Nadia, choix A + D) : l'élève rejoint le cours DANS Dinislam ; l'enseignante garde son appli Zoom (organisatrice) */}
            {isAdmin ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="hover:bg-primary-foreground/10 p-1" aria-label="Cours Zoom" data-bulle="Cours Zoom"><ZoomIcon /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => window.open(ZOOM_URL, '_blank', 'noopener,noreferrer')}>🎥 Ouvrir mon appli Zoom (organisatrice)</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void rejoindre()}>🧪 Essayer le cours dans Dinislam (comme un élève)</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button variant="ghost" size="icon" onClick={() => void rejoindre()} className="hover:bg-primary-foreground/10 p-1" aria-label="Rejoindre le cours Zoom" data-bulle="Cours Zoom">
                <ZoomIcon />
              </Button>
            )}
            {/* 🎤 Le micro, à côté du logo Zoom, dès que la salle est ouverte : vert = ouvert, rouge = coupé */}
            {zoom.etat === 'en-cours' && (
              // 🎧 orange = l'audio n'est pas encore rejoint (toucher le casque dans la fenêtre du cours) ; 🎤 vert / rouge ensuite
              <button type="button" onClick={() => void basculerMicro().then((m) => { if (m) toast(m); })}
                aria-label={zoom.micro === 'ouvert' ? 'Micro ouvert : touche pour le couper' : zoom.micro === 'coupe' ? 'Micro coupé : touche pour l\'ouvrir' : 'Son pas encore activé : touche le casque dans la fenêtre du cours'}
                data-bulle={zoom.micro === 'ouvert' ? 'Micro ouvert' : zoom.micro === 'coupe' ? 'Micro coupé' : 'Rejoins d\'abord l\'audio (🎧)'}
                className={`grid h-8 w-8 place-items-center rounded-full text-white shadow ring-2 ring-white/70 transition-transform active:scale-90 ${zoom.micro === 'ouvert' ? 'bg-emerald-500' : zoom.micro === 'coupe' ? 'bg-red-500' : 'bg-orange-500 animate-pulse'}`}>
                {zoom.micro === 'ouvert' ? <Mic className="h-4 w-4" /> : zoom.micro === 'coupe' ? <MicOff className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
              </button>
            )}
            <BoutonEntete nom="classement" onClick={() => navigate('/classement')} aria-label="Classement" title="Classement" />
            <BoutonEntete nom="presence" onClick={() => navigate('/attendance')} aria-label="Présence" title="Présence" />
            {/* Admin: monitoring icon */}
            {isAdmin && (
              <BoutonEntete nom="suivi" onClick={() => navigate('/monitoring')} aria-label="Suivi" title="Suivi">
                {monitoringErrors > 0 && (
                  <Badge className={`absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs bg-red-500 border-2 border-primary animate-pulse ${PASTILLE}`}>
                    {monitoringErrors > 9 ? '9+' : monitoringErrors}
                  </Badge>
                )}
              </BoutonEntete>
            )}
            {/* Admin: shield icon with dynamic badge, navigates directly to /admin */}
            {isAdmin && (
              <BoutonEntete nom="bouclier" onClick={() => setShowAdminModal(true)} aria-label="Bouclier" title="Bouclier">
                {shieldTotal > 0 ? (
                  <Badge className={`absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs bg-red-500 border-2 border-primary animate-pulse ${PASTILLE}`}>
                    {shieldTotal > 9 ? '9+' : shieldTotal}
                  </Badge>
                ) : (
                  <span className={`absolute -top-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-2 border-primary flex items-center justify-center ${PASTILLE}`}>
                    <Check className="h-3 w-3 text-white" />
                  </span>
                )}
              </BoutonEntete>
            )}
            {/* 🔄 Actualiser la page en cours (Nadia, 2026-11-18). Sans réseau : on ne recharge pas (l'appli resterait utilisable, mais rien de neuf à chercher) */}
            {/* La flèche fait un tour (idée 3, 2026-11-19), puis la page se recharge */}
            <BoutonEntete nom="actualiser" title="Actualiser" aria-label="Actualiser la page"
              onClick={() => {
                if (navigator.onLine) { window.setTimeout(() => window.location.reload(), 450); return; }
                toast('📡 Pas de connexion Internet : tu vois les dernières données gardées sur l\'appareil.');
              }} />
          </div>
        </div>
      </header>
      <BulleNoms rangee={rangee} />

      {isAdmin ? (
        <SilentBoundary><Suspense fallback={null}>
          <AdminMessagingDialog open={showMessaging} onOpenChange={(o) => { setShowMessaging(o); if (!o) setGroupMessagePrefill(null); }} onMessagesRead={clearNewMessageFlag} prefillGroupMessage={groupMessagePrefill} />
        </Suspense></SilentBoundary>
      ) : (
        <SilentBoundary><Suspense fallback={null}>
          <MessagingDialog open={showMessaging} onOpenChange={setShowMessaging} onMessagesRead={clearNewMessageFlag} />
        </Suspense></SilentBoundary>
      )}

      {isAdmin && (
        <SilentBoundary><Suspense fallback={null}>
        <AdminCommandModal
          open={showAdminModal}
          onOpenChange={(o) => { setShowAdminModal(o); if (!o) setAdminInitial(null); }}
          initialSection={adminInitial?.section}
          initialSearch={adminInitial?.search}
          pendingRegistrations={pendingCounts.registrations}
          pendingSourates={pendingCounts.sourates}
          pendingNourania={pendingCounts.nourania}
          pendingNouraniaLignes={pendingCounts.nouraniaLignes}
          pendingInvocations={pendingCounts.invocations}
          pendingHomework={pendingCounts.homework}
          pendingDevoirsLibres={pendingCounts.devoirsLibres}
          pendingRecitations={pendingCounts.recitations}
          pendingAllahNames={pendingCounts.allahNames}
          pendingAlphabet={pendingCounts.alphabet}
          pendingLoginTrouble={pendingCounts.loginTrouble + pendingCounts.parentLinks}
          total={pendingCounts.total}
        />
        </Suspense></SilentBoundary>
      )}

      <NewMessageNotification onOpenMessages={handleOpenMessaging} />
    </>
  );
};

/**
 * 💬 03/12 (Nadia) : le NOM d'une icône de l'en-tête apparaît INSTANTANÉMENT.
 * - souris : dès que la souris passe dessus, et part quand elle s'en va ;
 * - téléphone / tablette : au toucher, pendant 1,2 s (l'action de l'icône se fait quand même) ;
 * - clavier : quand l'icône reçoit le focus.
 * La bulle ne capte aucun toucher (pointer-events: none) et s'efface au défilement, au changement de page,
 * quand on touche ailleurs ou quand l'appli passe en arrière-plan : elle ne peut pas rester coincée.
 * Le nom vient de `data-bulle` (sinon de `aria-label`).
 */
const DUREE_BULLE_TOUCHER = 1200;
function BulleNoms({ rangee }: { rangee: RefObject<HTMLDivElement> }) {
  const { pathname } = useLocation();
  const [bulle, setBulle] = useState<{ texte: string; x: number; y: number } | null>(null);
  const [gauche, setGauche] = useState<number | null>(null);
  const elBulle = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const zone = rangee.current;
    if (!zone) return;
    let minuterie = 0;
    let parFocus = false;
    const icone = (cible: EventTarget | null) => {
      const el = (cible as Element | null)?.closest?.<HTMLElement>('[data-bulle], button[aria-label]');
      return el && zone.contains(el) ? el : null;
    };
    const montrer = (el: HTMLElement) => {
      const texte = el.dataset.bulle || el.getAttribute('aria-label') || '';
      if (!texte) return;
      const b = el.getBoundingClientRect();
      setGauche(null);
      setBulle({ texte, x: b.left + b.width / 2, y: b.bottom + 6 });
    };
    const cacher = () => { window.clearTimeout(minuterie); parFocus = false; setBulle(null); };
    const survol = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const el = icone(e.target); if (el) { window.clearTimeout(minuterie); parFocus = false; montrer(el); } };
    const sortie = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const el = icone(e.target); if (el && !el.contains(e.relatedTarget as Node | null)) cacher(); };
    const toucher = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      const el = icone(e.target);
      if (!el) return;
      window.clearTimeout(minuterie);
      parFocus = false;
      montrer(el);
      minuterie = window.setTimeout(() => setBulle(null), DUREE_BULLE_TOUCHER);
    };
    const focus = (e: FocusEvent) => { const el = icone(e.target); if (el?.matches(':focus-visible')) { parFocus = true; montrer(el); } };
    const finFocus = () => { if (parFocus) cacher(); };
    // Clic à la souris : l'action part (menu, fenêtre…), la bulle s'efface pour ne rien cacher
    const clicSouris = (e: PointerEvent) => { if (e.pointerType === 'mouse') cacher(); };
    const toucherAilleurs = (e: PointerEvent) => { if (!icone(e.target)) cacher(); };
    zone.addEventListener('pointerover', survol);
    zone.addEventListener('pointerout', sortie);
    zone.addEventListener('pointerdown', toucher);
    zone.addEventListener('focusin', focus);
    zone.addEventListener('focusout', finFocus);
    zone.addEventListener('pointerup', clicSouris);
    document.addEventListener('pointerdown', toucherAilleurs, true);
    window.addEventListener('scroll', cacher, { passive: true, capture: true });
    window.addEventListener('resize', cacher);
    window.addEventListener('blur', cacher);
    document.addEventListener('visibilitychange', cacher);
    return () => {
      window.clearTimeout(minuterie);
      zone.removeEventListener('pointerover', survol);
      zone.removeEventListener('pointerout', sortie);
      zone.removeEventListener('pointerdown', toucher);
      zone.removeEventListener('focusin', focus);
      zone.removeEventListener('focusout', finFocus);
      zone.removeEventListener('pointerup', clicSouris);
      document.removeEventListener('pointerdown', toucherAilleurs, true);
      window.removeEventListener('scroll', cacher, { capture: true });
      window.removeEventListener('resize', cacher);
      window.removeEventListener('blur', cacher);
      document.removeEventListener('visibilitychange', cacher);
    };
  }, [rangee]);

  // Nouvelle page : plus de bulle
  useEffect(() => { setBulle(null); }, [pathname]);

  // La bulle reste entière dans l'écran (bords gauche et droit)
  useLayoutEffect(() => {
    const el = elBulle.current;
    if (!bulle || !el) return;
    const l = el.offsetWidth, marge = 6;
    setGauche(Math.max(marge, Math.min(window.innerWidth - l - marge, bulle.x - l / 2)));
  }, [bulle]);

  if (!bulle) return null;
  return createPortal(
    <div ref={elBulle} role="tooltip" aria-hidden
      className="pointer-events-none fixed z-[70] max-w-[calc(100vw-12px)] whitespace-nowrap rounded-lg border border-white/80 bg-[#1e293b] px-2 py-1 text-xs font-bold text-white shadow-lg"
      style={{ top: bulle.y, left: gauche ?? bulle.x, visibility: gauche === null ? 'hidden' : 'visible' }}>
      {bulle.texte}
    </div>,
    document.body,
  );
}

export default Header;
