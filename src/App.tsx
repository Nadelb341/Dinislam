import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useSwNavigate } from "@/hooks/useSwNavigate";
import { Loader2 } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from 'react';
import { useEcranTourne } from '@/lib/ecranTourne';
import ErrorBoundary from '@/components/ErrorBoundary';
import RealtimeSync from '@/components/RealtimeSync';
import DevoirEnCours from '@/components/homework/DevoirEnCours';
import { SilentBoundary } from '@/components/shared/SilentBoundary';
import { CadreAttente } from '@/components/layout/AppLayout';
import { useCartesVisibles } from '@/hooks/useCartesVisibles';
import { creerQueryClient } from '@/lib/reglagesRequetes';
import { poserClasseAppareil } from '@/lib/fluiditeDecor';
// ⚡ 03/12 (audit de fluidité) : téléphone faible → classe `appareil-leger` sur <html> (posée une fois, gardée sur l'appareil)
poserClasseAppareil();
// 🐿️ L'écureuil qui se cache dans toute l'appli (2026-11-26) : chargé à part, monté UNE fois au-dessus des pages
const EcureuilPartout = lazy(() => import('@/components/saisons/Ecureuil'));
const ZoomCours = lazy(() => import('@/components/zoom/ZoomCours'));

// 🔄 Nouvelle version de l'appli (03/12, audit TAZ + Nadia « fais comme tu le sens ») : avant, l'appli se rechargeait TOUTE SEULE
// à chaque mise en ligne, même au milieu d'un enregistrement de récitation, d'un quiz ou d'un cours Zoom (impression « ça bug »).
// Maintenant : juste à l'ouverture (rien n'est en cours) → mise à jour tout de suite, sans bruit ; plus tard → un petit bandeau
// « ✨ Nouvelle version — Mettre à jour » : l'élève touche quand il a fini (et elle se fera toute seule à la prochaine ouverture).
const DEMARRAGE = Date.now();
const auDemarrage = () => Date.now() - DEMARRAGE < 10_000;
const EVT_MISE_A_JOUR = 'dinislam-mise-a-jour-prete';
let miseAJourPrete = false;
const signalerMiseAJour = () => {
  if (auDemarrage()) { window.location.reload(); return; }
  miseAJourPrete = true;
  window.dispatchEvent(new Event(EVT_MISE_A_JOUR));
};
const checkAppVersion = async () => {
  try {
    const res = await fetch('/version.json?t=' + Date.now());
    const { version } = await res.json();
    const lastVersion = localStorage.getItem('dinislam_app_version');
    localStorage.setItem('dinislam_app_version', version);
    if (lastVersion && lastVersion !== version) signalerMiseAJour();
  } catch { /* fichier de version indisponible : on réessaiera à la prochaine ouverture */ }
};
checkAppVersion();

// Vérifie aussi quand l'app revient au premier plan (iOS PWA resume depuis mémoire)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkAppVersion();
});

// Écoute le service worker qui signale une nouvelle version
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'FORCE_RELOAD') signalerMiseAJour();
  });
}

/** Le petit bandeau « Nouvelle version » (au-dessus du menu du bas, jamais sur un bouton) */
function BandeauMiseAJour() {
  const [prete, setPrete] = useState(miseAJourPrete);
  useEffect(() => { const f = () => setPrete(true); window.addEventListener(EVT_MISE_A_JOUR, f); return () => window.removeEventListener(EVT_MISE_A_JOUR, f); }, []);
  if (!prete) return null;
  return (
    <div role="status" className="fixed inset-x-0 z-[60] flex justify-center px-3 pointer-events-none" style={{ bottom: 'calc(var(--menu-bas, 0px) + 10px)' }}>
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border-2 border-amber-300 bg-white/95 px-3 py-1.5 text-sm font-bold text-slate-800 shadow-lg dark:bg-slate-900/95 dark:text-white">
        <span>✨ Nouvelle version de l'appli</span>
        <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-amber-500 px-3 py-1 font-extrabold text-amber-950 active:scale-95">Mettre à jour</button>
        <button type="button" onClick={() => setPrete(false)} aria-label="Plus tard" className="rounded-full px-1.5 text-slate-500">✕</button>
      </div>
    </div>
  );
}

import Index from "./pages/Index";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import PendingApproval from "./pages/PendingApproval";
import ApprovalCheckFailed from "./pages/ApprovalCheckFailed";
const BilanPublic = lazy(() => import('./pages/BilanPublic'));

// ⚡ 03/12 (audit de fluidité) : chaque page a sa fonction de chargement, partagée entre `lazy` (ouverture de la page)
// et le préchargement silencieux des pages du menu du bas (`PrechargementPages`) : la page est déjà là au 1er toucher.
const PAGES = {
  sourates: () => import("./pages/Sourates"),
  invocations: () => import("./pages/Invocations"),
  nourania: () => import("./pages/Nourania"),
  priere: () => import("./pages/Priere"),
  ramadan: () => import("./pages/Ramadan"),
  admin: () => import("./pages/Admin"),
  settings: () => import("./pages/Settings"),
  classement: () => import("./pages/Classement"),
  attendance: () => import("./pages/Attendance"),
  alphabet: () => import("./pages/AlphabetPage"),
  petits: () => import("./pages/PetitsPage"),
  allahNames: () => import("./pages/AllahNamesPage"),
  genericModule: () => import("./pages/GenericModulePage"),
  grammaire: () => import("./pages/GrammaireConjugaisonPage"),
  genericTimeline: () => import("./pages/GenericTimelinePage"),
  histoiresProphetes: () => import("./pages/HistoiresProphetesPage"),
  // 📿 Nouvelle carte Dhikr (2026-11-27) : page à part (chapelet, séries, bibliothèque, carnet, défi, quiz)
  dhikr: () => import("./pages/DhikrPage"),
  monitoring: () => import("./pages/Monitoring"),
  coran: () => import("./pages/CoranPage"),
} as const;

const Sourates = lazy(PAGES.sourates);
const Invocations = lazy(PAGES.invocations);
const Nourania = lazy(PAGES.nourania);
const Priere = lazy(PAGES.priere);
const Ramadan = lazy(PAGES.ramadan);
const Admin = lazy(PAGES.admin);
const Settings = lazy(PAGES.settings);
const Classement = lazy(PAGES.classement);
const Attendance = lazy(PAGES.attendance);
const AlphabetPage = lazy(PAGES.alphabet);
const PetitsPage = lazy(PAGES.petits);
const AllahNamesPage = lazy(PAGES.allahNames);
const GenericModulePage = lazy(PAGES.genericModule);
const GrammaireConjugaisonPage = lazy(PAGES.grammaire);
const GenericTimelinePage = lazy(PAGES.genericTimeline);
const HistoiresProphetesPage = lazy(PAGES.histoiresProphetes);
const DhikrPage = lazy(PAGES.dhikr);
const Monitoring = lazy(PAGES.monitoring);
const CoranPage = lazy(PAGES.coran);

/** La page qui s'ouvre pour un chemin de carte (même table que les routes plus bas ; à changer ENSEMBLE) */
function chargeurDuChemin(chemin: string): (() => Promise<unknown>) | null {
  const c = chemin.split('?')[0].split('#')[0];
  const exacts: Record<string, () => Promise<unknown>> = {
    '/sourates': PAGES.sourates, '/ramadan': PAGES.ramadan, '/alphabet': PAGES.alphabet, '/invocations': PAGES.invocations,
    '/nourania': PAGES.nourania, '/priere': PAGES.priere, '/classement': PAGES.classement, '/settings': PAGES.settings,
    '/attendance': PAGES.attendance, '/module/allah-names': PAGES.allahNames, '/allah-names': PAGES.allahNames,
    '/grammaire': PAGES.grammaire, '/module/vocabulaire': PAGES.genericTimeline, '/module/lecture-coran': PAGES.genericTimeline,
    '/module/darija': PAGES.genericTimeline, '/module/dictionnaire': PAGES.genericTimeline, '/module/dhikr': PAGES.dhikr,
    '/module/hadiths': PAGES.genericTimeline, '/module/histoires-prophetes': PAGES.histoiresProphetes, '/coran': PAGES.coran,
  };
  if (exacts[c]) return exacts[c];
  if (c.startsWith('/petits/')) return PAGES.petits;
  if (c.startsWith('/module/')) return PAGES.genericModule;
  if (c === '/' || c === '/admin' || c === '/monitoring') return null;
  // Carte créée par l'enseignante (chemin d'après son titre) : page générique des cartes
  return PAGES.genericModule;
}

/**
 * 🤫 Préchargement silencieux (03/12) : quand l'appli est ouverte et que le téléphone ne fait rien, on télécharge en
 * avance les pages des cartes visibles du menu du bas (une à la fois, dans les moments calmes). Sans réseau : rien
 * n'est demandé (les pages déjà gardées par l'appli restent utilisables), aucune erreur affichée.
 */
const quandCalme = (f: () => void): (() => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  if (w.requestIdleCallback) { const id = w.requestIdleCallback(f, { timeout: 4000 }); return () => w.cancelIdleCallback?.(id); }
  const id = window.setTimeout(f, 1500);
  return () => window.clearTimeout(id);
};
const PrechargementPages = () => {
  const { user } = useAuth();
  const visibles = useCartesVisibles();
  const cle = visibles ? [...visibles].sort().join('|') : '';
  useEffect(() => {
    if (!user || !cle) return;
    const chargeurs = [...new Set(cle.split('|').map((slug) => chargeurDuChemin(`/${slug}`)).filter((f): f is () => Promise<unknown> => !!f))];
    let annule = false, arreter: (() => void) | null = null;
    const suivant = () => {
      if (annule || !chargeurs.length) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return; // pas de réseau : on ne demande rien
      const f = chargeurs.shift()!;
      f().catch(() => { /* hors ligne / mise à jour : la page se chargera à l'ouverture, comme avant */ }).finally(() => { if (!annule) arreter = quandCalme(suivant); });
    };
    // On laisse d'abord l'accueil s'afficher tranquillement
    const depart = window.setTimeout(() => { arreter = quandCalme(suivant); }, 3000);
    return () => { annule = true; window.clearTimeout(depart); arreter?.(); };
  }, [user, cle]);
  return null;
};

const queryClient = creerQueryClient();


const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, isApproved, isAdmin, approvalCheckFailed } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-gold" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin && isApproved === false) {
    return <PendingApproval />;
  }

  // Vérification impossible (réseau, navigateur…) : jamais « Inscription en attente » à tort
  if (!isAdmin && approvalCheckFailed && isApproved !== true) {
    return <ApprovalCheckFailed />;
  }

  // ⏳ 03/12 (audit de fluidité) : page pas encore chargée → le cadre reste (en-tête, menu, fond), petite roue au milieu
  return <Suspense fallback={<CadreAttente />}>{children}</Suspense>;
};

const AppRoutes = () => {
  useSwNavigate();
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-12 w-12 animate-spin text-gold" />
      </div>
    }>
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route path="/bilan/:token" element={<BilanPublic />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
        <Route path="/sourates" element={<ProtectedRoute><Sourates /></ProtectedRoute>} />
        <Route path="/ramadan" element={<ProtectedRoute><Ramadan /></ProtectedRoute>} />
        <Route path="/alphabet" element={<ProtectedRoute><AlphabetPage /></ProtectedRoute>} />
        {/* 🧸 Rubriques de l'accueil du Groupe 0 (2026-11-22) */}
        <Route path="/petits/:rubrique" element={<ProtectedRoute><PetitsPage /></ProtectedRoute>} />
        <Route path="/invocations" element={<ProtectedRoute><Invocations /></ProtectedRoute>} />
        <Route path="/nourania" element={<ProtectedRoute><Nourania /></ProtectedRoute>} />
        <Route path="/priere" element={<ProtectedRoute><Priere /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
        <Route path="/monitoring" element={<ProtectedRoute><Monitoring /></ProtectedRoute>} />
        <Route path="/classement" element={<ProtectedRoute><Classement /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
        <Route path="/module/allah-names" element={<ProtectedRoute><AllahNamesPage /></ProtectedRoute>} />
        <Route path="/allah-names" element={<ProtectedRoute><AllahNamesPage /></ProtectedRoute>} />
        <Route path="/grammaire" element={<ProtectedRoute><GrammaireConjugaisonPage /></ProtectedRoute>} />
        <Route path="/module/vocabulaire" element={<ProtectedRoute><GenericTimelinePage /></ProtectedRoute>} />
        <Route path="/module/lecture-coran" element={<ProtectedRoute><GenericTimelinePage /></ProtectedRoute>} />
        <Route path="/module/darija" element={<ProtectedRoute><GenericTimelinePage /></ProtectedRoute>} />
        <Route path="/module/dictionnaire" element={<ProtectedRoute><GenericTimelinePage /></ProtectedRoute>} />
        <Route path="/module/dhikr" element={<ProtectedRoute><DhikrPage /></ProtectedRoute>} />
        <Route path="/module/hadiths" element={<ProtectedRoute><GenericTimelinePage /></ProtectedRoute>} />
        <Route path="/module/histoires-prophetes" element={<ProtectedRoute><HistoiresProphetesPage /></ProtectedRoute>} />
        <Route path="/coran" element={<ProtectedRoute><CoranPage /></ProtectedRoute>} />
        <Route path="/module/:moduleId" element={<ProtectedRoute><GenericModulePage /></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};

// 📱↔️ Réglage « téléphone tourné » de cet appareil (Paramètres, 2026-11-21)
const EcranTourne = () => { useEcranTourne(); return null; };

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BandeauMiseAJour />
        {/* React Router 7 (2026-11-27) : useTransitions={false} = même comportement qu'en v6 (changement de page immédiat,
            roue de chargement pendant qu'une page se charge), sans l'attente « transition » ajoutée par défaut en v7. */}
        <BrowserRouter useTransitions={false}>
          <AuthProvider>
            <RealtimeSync />
            <EcranTourne />
            <DevoirEnCours />
            <AppRoutes />
            {/* 🤫 03/12 : pages du menu du bas préchargées en silence quand le téléphone est calme */}
            <SilentBoundary name="Préchargement des pages"><PrechargementPages /></SilentBoundary>
            <SilentBoundary name="Écureuil"><Suspense fallback={null}><EcureuilPartout /></Suspense></SilentBoundary>
            {/* 🎥 Le cours Zoom dans l'appli (27/11) : une seule fenêtre, gardée quand on change de page */}
            <SilentBoundary name="Cours Zoom"><Suspense fallback={null}><ZoomCours /></Suspense></SilentBoundary>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
