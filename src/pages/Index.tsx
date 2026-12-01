import PresenceEnClasse from '@/components/home/PresenceEnClasse';
import { useAccesPetits } from '@/hooks/usePetits';
const AccueilPetits = lazy(() => import('@/components/petits/AccueilPetits').then((m) => ({ default: m.AccueilPetits })));
const GestionPetits = lazy(() => import('@/components/petits/GestionPetits').then((m) => ({ default: m.GestionPetits })));
import { NouvelleCarteDialog } from '@/components/admin/NouvelleCarteDialog';
import { ModifierCarteDialog, type CarteAModifier } from '@/components/admin/ModifierCarteDialog';
import { ImageCadree } from '@/components/shared/ImageCadree';
import { useVillePriere } from '@/hooks/useVillePriere';
import { carteOuverte } from '@/hooks/useCartesVisibles';
import { accesDe, fermerATous, ouvrirATous, textePeriode } from '@/lib/cartesAcces';
import { enregistrerAcces } from '@/lib/cartesAccesEnregistrer';
import { useCartesAcces, useAccesEnAttente, rafraichirCartes } from '@/hooks/useCartesAcces';
import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { AdminTodoCard } from '@/components/home/AdminTodoCard';
import { SourateDuJour } from '@/components/home/SourateDuJour';
import { HadithDuJourCarte } from '@/components/home/HadithDuJour';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Moon, BookOpen, Hand, BookMarked, Sparkles, MessageSquare, Star, Music, Video, FileText, Image, Heart, List, Scroll, Users, MoreVertical, EyeOff, Eye, X, Sun, MessageCircle, Book, Languages, Library, RefreshCw, Feather, BookHeart, NotebookPen, ClipboardList, ScrollText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import AppLayout from '@/components/layout/AppLayout';
import HomeworkCard from '@/components/homework/HomeworkCard';
import BlocDevoirsEleve from '@/components/homework/BlocDevoirsEleve';
import CarteDevoirsEnfants from '@/components/parents/CarteDevoirsEnfants';
import { useUserProgress } from '@/hooks/useUserProgress';
import { ProgressionCompacte } from '@/components/home/ProgressionCompacte';
import { Encadre } from '@/components/home/Encadre';
import { usePrayerTimesCity, getSavedMethod } from '@/hooks/usePrayerTimesCity';
import { cn, errorMessage } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useWebPush } from '@/hooks/useWebPush';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from
'@/components/ui/dropdown-menu';
import ModuleVisibilityDialog from '@/components/admin/ModuleVisibilityDialog';
import { SortableCardList, rectSortingStrategy, type DragItemProps } from '@/components/shared/SortableCardList';
import { DraftDot } from '@/components/shared/DraftDot';
import { editDraftKey } from '@/lib/pendingDrafts';
import { SilentBoundary } from '@/components/shared/SilentBoundary';
import { BoutonSignalerAbsence } from '@/components/parents/SignalerAbsence';
import { TitreAccueil } from '@/components/home/TitreAppli';
import { FondAccueil, FONDS_ACCUEIL_AUTOMNE } from '@/components/home/FondAccueil';
import { useEssaiFond } from '@/lib/essaiFond';
import { AnnonceBilan } from '@/components/home/AnnonceBilan';
import { AbsencesSignalees } from '@/components/attendance/AbsencesSignalees';
import { ConvocationsDialog } from '@/components/convocations/ConvocationsDialog';
import { ConvocationEleve } from '@/components/convocations/ConvocationEleve';
import { useSaisonActive } from '@/lib/saisons';
import { imageDeCarte } from '@/components/saisons/dessinsAutomne';
import { imageDeCarteHiver } from '@/components/saisons/dessinsHiver';
import { imageDeCarteRamadan } from '@/components/saisons/dessinsRamadan';
import { MODULE_EMOJI_FALLBACK } from '@/lib/emojiCartes';
import { imageDeCarteClair } from '@/components/saisons/dessinsPrintempsEte';
const DecorAutomne = lazy(() => import('@/components/saisons/DecorAutomne').then((m) => ({ default: m.DecorAutomne })));
const DecorClair = lazy(() => import('@/components/saisons/DecorClair').then((m) => ({ default: m.DecorClair })));
const MeteoSaison = lazy(() => import('@/components/saisons/MeteoSaison').then((m) => ({ default: m.MeteoSaison })));
const DecorRamadan = lazy(() => import('@/components/saisons/DecorRamadan').then((m) => ({ default: m.DecorRamadan })));
const LanternesRamadan = lazy(() => import('@/components/saisons/LanternesRamadan').then((m) => ({ default: m.LanternesRamadan })));
const DecorHiver = lazy(() => import('@/components/saisons/DecorHiver').then((m) => ({ default: m.DecorHiver })));
const MaJournee = lazy(() => import('@/components/home/MaJournee').then((m) => ({ default: m.MaJournee })));
const AnniversaireEleve = lazy(() => import('@/components/anniversaire/AnniversaireEleve').then((m) => ({ default: m.AnniversaireEleve })));
const AnniversairesCamarades = lazy(() => import('@/components/anniversaire/AnniversairesDuJour').then((m) => ({ default: m.AnniversairesCamarades })));
const VilleAVerifier = lazy(() => import('@/components/ville/VilleAVerifier').then((m) => ({ default: m.VilleAVerifier })));
const CarnetLiaison = lazy(() => import('@/components/carnet/CarnetLiaison').then((m) => ({ default: m.CarnetLiaison })));
const JeuxSaison = lazy(() => import('@/components/saisons/JeuxSaison').then((m) => ({ default: m.JeuxSaison })));
// 📿 Petite carte « Dhikr du moment » (2026-11-27, idée 5) : chargée à part, jamais bloquante
const DhikrDuMoment = lazy(() => import('@/components/dhikr/DhikrDuMoment'));

/**
 * ⚙️ Gestion de chaque carte depuis son menu ⋮ de l'accueil (2026-10-27, demande de Nadia) : remplace les cartes du Tableau de bord.
 * `manage` / `progress` = écran du Tableau de bord (ouvert par /admin?section=…), ou une adresse complète (« / » au début).
 */
const ADMIN_SCREENS: Record<string, { manage: string; progress?: string; extra?: { emoji: string; label: string; target: string }[] }> = {
  // Suivi des quiz : écran qui n'était relié à rien (idée C de Nadia, 2026-10-27)
  '/ramadan': { manage: 'ramadan-manage', progress: 'ramadan', extra: [{ emoji: '📝', label: 'Suivi des quiz', target: 'ramadan-quiz-tracking' }] },
  '/nourania': { manage: 'nourania-manage', progress: 'nourania' },
  // Alphabet : la nouvelle carte garde ses outils (📎 ressources dans la fiche de chaque lettre, déblocage, modèles audio)
  '/alphabet': { manage: '/alphabet', progress: 'alphabet' },
  '/invocations': { manage: 'invocations-manage', progress: 'invocations' },
  '/sourates': { manage: 'sourates-manage', progress: 'sourates' },
  '/priere': { manage: 'prayer-manage', progress: 'prayer' },
  '/grammaire': { manage: 'grammaire-manage' },
  '/allah-names': { manage: 'allah-names-manage' },
  '/coran': { manage: 'coran-manage' },
  '/module/vocabulaire': { manage: 'vocabulaire-manage' },
  '/module/lecture-coran': { manage: 'lecture-coran-manage' },
  '/module/darija': { manage: 'darija-manage' },
  '/module/dictionnaire': { manage: 'dictionnaire-manage' },
  // 📿 Dhikr (27/11) : la carte gère son contenu elle-même (✏️ partout + onglet ⚙️ Réglages)
  '/module/dhikr': { manage: '/module/dhikr?onglet=reglages' },
  '/module/hadiths': { manage: 'hadiths-manage' },
};
/** 📝 Brouillons pas terminés à l'intérieur de « Gérer le contenu » d'une carte (idée B, 2026-10-27) */
const manageDraftKeys = (mod: { id: string; builtin_path: string | null }): string[] => {
  const withEdits = (k: string) => [k, editDraftKey(k, '')];
  switch (mod.builtin_path) {
    case '/ramadan': return ['dinislam_ramadan_quiz_'];
    case '/invocations': return withEdits('dinislam_invocation');
    case '/allah-names': return withEdits('dinislam_allah_name');
    case '/coran': return ['dinislam_sourate_story'];
    case '/nourania': case '/sourates': case '/priere': case '/alphabet': return [];
    default: return withEdits(`dinislam_module_card_${mod.id}`);
  }
};
const adminScreenUrl = (target: string) => (target.startsWith('/') ? target : `/admin?section=${target}`);

const PRAYER_EMOJI: Record<string, string> = {
  'Sobh (Fajr)': '🌅',
  'Lever du soleil': '🌄',
  'Dohr': '☀️',
  'Asr': '🍃',
  'Maghreb': '🌇',
  'Icha': '🌙',
};

const HIJRI_MONTHS = [
  'Mouharram', 'Safar', "Rabi' Al Awwal", "Rabi' Al Thani",
  'Joumada Al Oula', 'Joumada Al Akhira', 'Rajab', "Cha'bane",
  'Ramadan', 'Chawwal', "Dhou Al Qi'da", 'Dhou Al Hijja',
];

function getGregorianDate(): string {
  const raw = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function getHijriDate(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic', {
      day: 'numeric', month: 'numeric', year: 'numeric',
    }).formatToParts(new Date());
    const day = parts.find(p => p.type === 'day')?.value;
    const month = parts.find(p => p.type === 'month')?.value;
    const year = parts.find(p => p.type === 'year')?.value?.replace(/\D/g, '');
    if (day && month && year) {
      return `${day} ${HIJRI_MONTHS[parseInt(month) - 1] ?? ''} ${year}`;
    }
  } catch { /* stockage indisponible : ignoré */ }
  return '';
}

// 🕊️ Hadith du jour : liste en base + liste de secours + règle de choix → src/lib/hadithsDuJour.ts (2026-11-21)

const ICON_MAP: Record<string, LucideIcon> = {
  Moon, BookOpen, Hand, BookMarked, Sparkles, MessageSquare, Star, Music, Video, FileText, Image, Heart, List, Scroll, Users, Sun, MessageCircle, Book, Languages, Library, RefreshCw, Feather, BookHeart, NotebookPen, ClipboardList, ScrollText
};


const getModuleSlug = (mod): string => {
  if (mod.builtin_path) return mod.builtin_path.replace(/^\//, '');
  return (mod.title || '').toLowerCase().replace(/\s+/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
};

const Index = () => {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const location = useLocation();

  // Notification touchée : ?open=devoirs → on descend jusqu'aux devoirs (le bloc peut arriver après le chargement)
  useEffect(() => {
    // ?open=enfants : notification des devoirs d'un enfant (parents, 2026-11-18)
    const cible = new URLSearchParams(location.search).get('open');
    if (cible !== 'devoirs' && cible !== 'enfants') return;
    let tries = 0;
    const t = setInterval(() => {
      const el = document.getElementById(cible);
      tries++;
      if (el && el.offsetHeight > 0) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        navigate(location.pathname, { replace: true }); // par le routeur : le lien suivant marchera aussi
        clearInterval(t);
      } else if (tries > 20) clearInterval(t);
    }, 250);
    return () => clearInterval(t);
  }, [location.search, location.pathname, navigate]);
  const queryClient = useQueryClient();

  const { data: progress } = useUserProgress();

  // 📍 2026-11-15 : la ville du profil de l'élève (sinon celle choisie sur l'appareil)
  const { ville: prayerCity } = useVillePriere();
  const { prayerTimes, getNextPrayer } = usePrayerTimesCity(prayerCity, getSavedMethod());
  const nextPrayer = getNextPrayer();
  // 🔔 Rappels de prière (2026-11-09) : pastille « Me rappeler » / « Rappels activés » dans la carte Prière
  const { data: rappelsPriereActifs = false } = useQuery({
    queryKey: ['rappels-priere-actifs', user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from('notification_preferences')
        .select('fajr_reminder, dhuhr_reminder, asr_reminder, maghrib_reminder, isha_reminder').eq('user_id', user!.id).maybeSingle();
      return !!data && (data.fajr_reminder || data.dhuhr_reminder || data.asr_reminder || data.maghrib_reminder || data.isha_reminder) === true;
    },
  });

  // 🍂 Décor de saison (bouclier › Apparence appli › Décorations saisons). Soir = du Maghrib jusqu'au Fajr ; journée = du Fajr au Maghrib
  const { saison, r: reglagesSaison, fete } = useSaisonActive();
  const automne = saison === 'automne';
  const ramadan = saison === 'ramadan';
  const hiver = saison === 'hiver';
  const clair = saison === 'printemps' || saison === 'ete' ? saison : null;
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60_000); return () => clearInterval(t); }, []);
  const soir = prayerTimes
    ? maintenant >= prayerTimes.maghribDate.getTime() || maintenant < prayerTimes.fajrDate.getTime()
    : new Date(maintenant).getHours() >= 18 || new Date(maintenant).getHours() < 6;
  // ❄️ Matin = du Fajr jusqu'au Dhohr (givre dans les coins de l'écran)
  const matin = prayerTimes
    ? maintenant >= prayerTimes.fajrDate.getTime() && maintenant < prayerTimes.dhuhrDate.getTime()
    : new Date(maintenant).getHours() >= 6 && new Date(maintenant).getHours() < 13;

  // Dialog visibilité
  const [visibilityTarget, setVisibilityTarget] = useState<{ id: string; title: string } | null>(null);
  // ✏️ « Modifier la carte » (2026-11-21) : titre, titre arabe, petite phrase, image
  const [carteAModifier, setCarteAModifier] = useState<CarteAModifier | null>(null);
  const [nouvelleCarte, setNouvelleCarte] = useState(false);
  // 📨 Convocations (ouverte aussi depuis la notification « Convocations envoyées » : /?convocations=1)
  const [convocationsOuvert, setConvocationsOuvert] = useState(false);
  // 🧸 Accueil des tout-petits (2026-11-22) : moins de 6 ans et/ou groupes choisis (réglage `petits_public`) ;
  // l'enseignante le gère dans l'onglet « 🧸 Tout-petits » au-dessus des cartes (par défaut : ses cartes habituelles)
  const accesPetits = useAccesPetits(user?.id, isAdmin);
  const modePetits = accesPetits.aAccueil;
  // 🍂 Automne (Nadia, 28/11, choix A) : son image en fond de TOUT l'accueil (nuit du Maghrib au Fajr), la carte « Dhikr du jour »
  // tout en haut, posée sur la carte dessinée de l'image ; titre plus petit au-dessus. Pas pour l'accueil des tout-petits.
  // 👀 Essai d'un fond de saison (enseignante, 29/11) : l'accueil montre le fond essayé (automne = l'image avec la carte dessinée)
  const essaiFond = useEssaiFond();
  const accueilAutomne = essaiFond ? essaiFond.saison === 'automne' : automne;
  const accueilNuit = essaiFond ? essaiFond.moment === 'nuit' : soir;
  const fondAccueil = accueilAutomne && !modePetits ? FONDS_ACCUEIL_AUTOMNE[accueilNuit ? 'nuit' : 'jour'] : null;
  const carteDhikrRef = useRef<HTMLDivElement>(null);
  const [margeDhikr, setMargeDhikr] = useState(0);
  const [ongletAccueil, setOngletAccueil] = useState<'cartes' | 'petits'>('cartes');
  const [paramsConv, setParamsConv] = useSearchParams();
  useEffect(() => {
    if (paramsConv.get('convocations') !== '1' || !isAdmin) return;
    setConvocationsOuvert(true);
    const p = new URLSearchParams(paramsConv); p.delete('convocations'); setParamsConv(p, { replace: true });
  }, [paramsConv, isAdmin, setParamsConv]);

  // Fetch modules from DB
  const { data: modules, refetch: refetchModules } = useQuery({
    queryKey: ['learning-modules', isAdmin],
    queryFn: async () => {
      // On récupère tous les modules — le filtrage is_active est géré côté client
      // pour permettre aux modules ciblés (via module_visibility) d'être visibles
      // même s'ils sont masqués globalement
      const { data, error } = await supabase.from('learning_modules').select('*').order('display_order');
      if (error) throw error;
      return data || [];
    }
  });

  // Fetch visibilités des modules
  const { data: visibilityRows, refetch: refetchVisibility } = useQuery({
    queryKey: ['module-visibility'],
    queryFn: async () => {
      const { data } = await supabase.from('module_visibility').select('*');
      return (data || []) as { module_id: string; visibility_type: string; user_ids: string[]; group_ids: string[] }[];
    }
  });

  // Fetch groupes de l'utilisateur courant (pour le filtrage côté élève)
  const { data: myGroupIds } = useQuery({
    queryKey: ['my-group-ids', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('student_group_members').select('group_id').eq('user_id', user.id);
      return (data || []).map(r => r.group_id);
    },
    enabled: !!user && !isAdmin,
  });

  // 👁️ Élèves différents qui ont ouvert chaque carte ces 7 derniers jours (admin, idée B du 2026-10-27)
  const { data: visitsByModule = {} } = useQuery({
    queryKey: ['module-visits', 'week'],
    enabled: isAdmin,
    queryFn: async () => {
      const since = new Date(Date.now() - 6 * 86400000);
      const day = `${since.getFullYear()}-${String(since.getMonth() + 1).padStart(2, '0')}-${String(since.getDate()).padStart(2, '0')}`;
      const { data, error } = await supabase.from('module_visits').select('module_id, user_id').gte('day', day);
      if (error) throw error;
      const sets: Record<string, Set<string>> = {};
      for (const r of data || []) (sets[r.module_id] ??= new Set()).add(r.user_id);
      return Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v.size])) as Record<string, number>;
    },
  });

  // Map module_id → visibilité
  const visibilityMap = Object.fromEntries((visibilityRows || []).map(v => [v.module_id, v]));

  // Filtrage des modules pour les élèves
  // Règle unique partagée avec le Classement (useCartesVisibles.ts › carteOuverte)
  const visibleModules = (modules || []).filter(mod => carteOuverte(mod, visibilityMap[mod.id], user?.id, myGroupIds || [], isAdmin));

  // Réordonner les cartes par appui long + glisser (admin, 2026-10-27 : remplace les flèches ▲▼)
  const saveModuleOrder = useCallback(async (order: NonNullable<typeof modules>) => {
    const updated = order.map((m, i) => ({ ...m, display_order: i }));
    queryClient.setQueryData(['learning-modules', isAdmin], updated);
    const results = await Promise.all(updated.map((m) => supabase.from('learning_modules').update({ display_order: m.display_order }).eq('id', m.id)));
    if (results.some((r) => r.error)) {
      queryClient.invalidateQueries({ queryKey: ['learning-modules'] });
      toast.error('Erreur lors de la mise à jour');
      return false;
    }
    return true;
  }, [isAdmin, queryClient]);
  const reorderModules = useCallback(async (newOrder: NonNullable<typeof modules>) => {
    const before = modules ? [...modules] : null;
    if (!(await saveModuleOrder(newOrder))) return;
    // ↩️ Pendant quelques secondes, on peut remettre l'ordre d'avant (idée C, 2026-10-27)
    toast.success('Ordre mis à jour', {
      duration: 8000,
      action: before ? { label: '↩️ Remettre l\'ordre d\'avant', onClick: () => { void saveModuleOrder(before).then((ok) => ok && toast.success('Ordre d\'avant remis')); } } : undefined,
    });
  }, [modules, saveModuleOrder]);

  // 🌍 / 🔒 Ouvrir ou fermer une carte à tout le monde (menu ⋮). 2026-11-11 : passe par « Qui voit quoi »
  // (avant : seul is_active changeait → sans effet sur une carte ciblée, et notification envoyée à TOUS les élèves)
  const acces = useCartesAcces(isAdmin);
  useAccesEnAttente(isAdmin);
  const basculerTous = async (id: string, ouvrir: boolean) => {
    const c = acces.cartes.find((x) => x.id === id);
    if (!c) { toast.error('Cartes pas encore chargées, réessaie dans un instant'); return; }
    try {
      const r = await enregistrerAcces({ carte: c, avant: c.acces, apres: ouvrir ? ouvrirATous() : fermerATous(), eleves: acces.eleves, nomGroupe: acces.nomGroupe, nomEleve: acces.nomEleve });
      rafraichirCartes(queryClient);
      if (r === 'en_attente') toast.info('📡 Hors connexion : gardé sur cet appareil, envoyé au retour du réseau');
      else if (r === 'ok') toast.success(ouvrir ? `🌍 « ${c.title} » ouverte à tout le monde` : `🔒 « ${c.title} » fermée à tout le monde`);
    } catch (e) {
      toast.error(`Pas enregistré : ${(e as Error).message}`);
    }
  };

  // Fetch user profile to check if name is set
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase.
      from('profiles').
      select('full_name, date_of_birth').
      eq('user_id', user.id).
      maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });


const handleModuleClick = (mod) => {
    // 👁️ Une visite par élève, par carte et par jour (« Vu par N élèves cette semaine », 2026-10-27)
    // ⚠️ Une requête Supabase ne part que si on l'attend (.then) : le « void » seul ne l'envoyait jamais (corrigé 2026-11-04)
    if (user && !isAdmin) supabase.from('module_visits').upsert({ user_id: user.id, module_id: mod.id }, { ignoreDuplicates: true }).then(() => {}, () => {});
    if (mod.is_builtin && mod.builtin_path) {
      navigate(mod.builtin_path);
    } else {
      navigate(`/module/${mod.id}`);
    }
  };

  // 📿 La carte « Dhikr du jour » : élève = mêmes règles que la grille ; enseignante = carte pas réglée « Personne »
  const carteDhikrVisible = (isAdmin
    ? (modules || []).some((m) => m.builtin_path === '/module/dhikr' && accesDe(m, visibilityMap[m.id]).mode !== 'personne')
    : visibleModules.some((m) => m.builtin_path === '/module/dhikr'));
  return (
    <>
{/* 2026-11-26 (Nadia) : le menu du bas aussi sur l'accueil ; le décor du bas se pose au-dessus (--menu-bas) */}
<AppLayout sansFondEcran={!!fondAccueil}>
        {fondAccueil && <FondAccueil fond={fondAccueil} carte={carteDhikrRef} marge={margeDhikr} setMarge={setMargeDhikr} />}
        <div className={cn('p-4 space-y-6', (automne || hiver || clair || ramadan) && 'relative isolate pb-32')}>
          {automne && (
            <SilentBoundary name="Décor de saison">
              <Suspense fallback={null}><DecorAutomne r={reglagesSaison} soir={soir} userId={user?.id ?? null} /></Suspense>
            </SilentBoundary>
          )}
          {hiver && (
            <SilentBoundary name="Décor d'hiver">
              <Suspense fallback={null}><DecorHiver r={reglagesSaison} soir={soir} matin={matin} userId={user?.id ?? null} /></Suspense>
            </SilentBoundary>
          )}
          {clair && (
            <SilentBoundary name="Décor de saison (printemps / été)">
              <Suspense fallback={null}><DecorClair saison={clair} r={reglagesSaison} soir={soir} matin={matin} userId={user?.id ?? null} /></Suspense>
            </SilentBoundary>
          )}
          {ramadan && (
            <SilentBoundary name="Décor du Ramadan">
              <Suspense fallback={null}><DecorRamadan r={reglagesSaison} soir={soir} fete={fete} userId={user?.id ?? null} /></Suspense>
            </SilentBoundary>
          )}
          {/* 🎠 Petits jeux des décors (2026-11-11) : compagnon qui grandit et parle, arbre de la semaine, surprise, question du coin du feu */}
          {saison && (
            <SilentBoundary name="Jeux de saison">
              <Suspense fallback={null}><JeuxSaison saison={saison} r={reglagesSaison} userId={user?.id ?? null} isAdmin={isAdmin}
                prenom={(profile?.full_name || '').trim().split(/\s+/)[0]} largeurHautGauche={[0, 76, 92, 110][reglagesSaison.tailleArbre] ?? 92} /></Suspense>
            </SilentBoundary>
          )}
          {saison && (
            <SilentBoundary name="Pluie et arc-en-ciel">
              <Suspense fallback={null}><MeteoSaison saison={saison} r={reglagesSaison} soir={soir} ville={prayerCity} /></Suspense>
            </SilentBoundary>
          )}
          {/* ✨ Titre de l'accueil, réglable dans le bouclier › 🔧 Apparence appli › Le titre (2026-10-29) */}
          {fondAccueil ? (
            <>
              {carteDhikrVisible ? (
                <>
                  {/* 🍂 Titre court, dans le ciel de l'image (choix A de Nadia, 28/11) */}
                  <div className={cn('text-center leading-tight', fondAccueil.nuit ? 'text-white [text-shadow:0_1px_4px_rgba(10,15,50,.9)]' : 'text-[#3b1d2e] [text-shadow:0_0_6px_rgba(255,248,240,.95)]')}>
                    <p className="text-sm font-bold">Assalamou Alaykoum</p>
                    <h1 className="text-xl sm:text-2xl font-black [overflow-wrap:anywhere]">Bienvenue{(profile?.full_name || '').trim().split(/\s+/)[0] ? `, ${(profile?.full_name || '').trim().split(/\s+/)[0]}` : ''} !</h1>
                    {/* 29/11 (Nadia) : basmala plus grosse et plus visible (or soutenu + halo clair le jour, or clair + ombre la nuit) */}
                    <p className="font-arabic font-bold text-3xl sm:text-4xl leading-[1.5]"
                      style={fondAccueil.nuit
                        ? { color: '#ffe08a', textShadow: '0 1px 3px rgba(10,15,50,.95), 0 0 10px rgba(10,15,50,.7)' }
                        : { color: '#8a5a00', textShadow: '0 0 2px #fffdf6, 0 0 8px rgba(255,250,238,.95), 0 0 14px rgba(255,246,228,.9)' }}>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
                  </div>
                  {/* La carte « Dhikr du jour », posée sur la carte dessinée de l'image */}
                  <div ref={carteDhikrRef} style={{ marginTop: margeDhikr, marginInline: 'auto', width: 'min(100%, 80vw)' }}>
                    <SilentBoundary name="Dhikr du moment"><Suspense fallback={<div style={{ minHeight: `${fondAccueil.hauteur}vw` }} />}>
                      <DhikrDuMoment surFond={fondAccueil.hauteur} />
                    </Suspense></SilentBoundary>
                  </div>
                </>
              ) : (
                // Carte Dhikr fermée (élèves, tant que Nadia ne l'ouvre pas) : le message de bienvenue prend la place de la carte dessinée
                <div ref={carteDhikrRef} style={{ marginTop: margeDhikr, marginInline: 'auto', width: 'min(100%, 80vw)' }}>
                  <section style={{ minHeight: `${fondAccueil.hauteur + 2}vw` }}
                    className="relative mt-3 flex flex-col items-center justify-center rounded-[2rem] border-2 border-[#e3b341] bg-[#fffaf1] px-3 pb-3 pt-5 text-center leading-tight text-[#2b1630] shadow-[0_4px_16px_rgba(150,100,30,.18)] outline outline-1 outline-offset-[-6px] outline-[#ecd6aa]">
                    <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#e3b341] bg-gradient-to-b from-[#fff6df] to-[#fbe7b8] font-extrabold text-[#6b4200] shadow-sm"
                      style={{ top: '-2.9vw', fontSize: 'clamp(12px, 2.1vw, 22px)', padding: '0.45em 1.6em' }}>🍂 Assalamou Alaykoum</span>
                    <h1 className="text-xl sm:text-3xl font-black [overflow-wrap:anywhere]">Bienvenue{(profile?.full_name || '').trim().split(/\s+/)[0] ? `, ${(profile?.full_name || '').trim().split(/\s+/)[0]}` : ''} !</h1>
                    <p className="font-arabic mt-1 text-2xl sm:text-3xl text-[#b8860b]">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
                  </section>
                </div>
              )}
              {!isAdmin && <div className="flex justify-end"><SilentBoundary name="Signaler une absence"><BoutonSignalerAbsence /></SilentBoundary></div>}
            </>
          ) : (
          <SilentBoundary name="Titre de l'accueil">
            <TitreAccueil nom={profile?.full_name ?? null}>
              {/* 🙋 Parents : signaler une absence (compte d'un enfant, ou d'un parent élève adulte) */}
              {!isAdmin && (
                <div className="flex justify-end -mt-4 mb-2">
                  <SilentBoundary name="Signaler une absence"><BoutonSignalerAbsence /></SilentBoundary>
                </div>
              )}
            </TitreAccueil>
          </SilentBoundary>
          )}

          {/* 📿 Dhikr du moment (2026-11-27, idée 5) : seulement si la carte Dhikr est ouverte à cette personne
              (élève : mêmes règles que la grille ; enseignante : carte pas réglée « Personne »). Calcul sans hook (ordre des hooks inchangé).
              01/12 (Nadia : « je ne vois pas la carte Dhikr du jour ») : tout en haut, juste sous le titre, comme en automne
              (avant : sous Prière / Hadith, loin en bas une fois l'automne fini). */}
          {carteDhikrVisible && !fondAccueil && !modePetits && (
            <SilentBoundary name="Dhikr du moment"><Suspense fallback={null}><DhikrDuMoment /></Suspense></SilentBoundary>
          )}
          {/* 🙈 Bulle « Essaie de me trouver ! » du cache-cache : entre l'arbre / le message de bienvenue et le carnet (Nadia, 2026-11-12).
              🏡 À droite (2026-11-26) : la maisonnette de l'écureuil qui se cache dans toute l'appli (à la place de l'ancienne cachette
              du décor). L'écureuil ne se cache jamais dedans (data-pas-ecureuil).
              🐛 2026-11-26 (Nadia : « la maisonnette disparaît ») : la rangée était cachée par une règle CSS « :has(… :empty) » que
              Safari / iPhone ne recalcule pas quand la maisonnette arrive après coup (vérifié dans WebKit) → rangée restée cachée.
              Maintenant elle est là dès qu'un des 2 jeux est allumé, et la maisonnette n'est plus jamais cachée par le CSS. */}
          {saison && (reglagesSaison.jeux.cacheCache || reglagesSaison.jeux.ecureuil !== false) && (
            <div data-pas-ecureuil className="rangee-jeux flex items-end justify-between gap-2 ps-1">
              <div id="bulle-cache-cache" className="min-w-0 empty:hidden" />
              <div id="maison-ecureuil" className="ms-auto shrink-0" />
            </div>
          )}
          {/* 🏮 Ramadan (2026-11-16) : 30 lanternes (une s'allume par jour passé), compte à rebours et moment de l'iftar */}
          {ramadan && fete?.mode === 'ramadan' && (reglagesSaison.ramadan.lanternesMois || reglagesSaison.ramadan.compteRebours || reglagesSaison.ramadan.iftar) && (
            <SilentBoundary name="Lanternes du Ramadan">
              <Suspense fallback={null}><LanternesRamadan jour={fete.jour} r={reglagesSaison.ramadan} maghrib={prayerTimes?.maghribDate ?? null} /></Suspense>
            </SilentBoundary>
          )}
          {/* 📍 Ville manquante ou introuvable (2026-11-15) : à corriger, à chaque connexion */}
          {!isAdmin && user && <SilentBoundary name="Ma ville"><Suspense fallback={null}><VilleAVerifier /></Suspense></SilentBoundary>}
          {/* 🎉 Un an de plus (2026-11-15) : son message + 24 h de fête ; ses camarades de groupe qui ont un an de plus aujourd'hui */}
          {!isAdmin && user && (
            <SilentBoundary name="Un an de plus">
              <Suspense fallback={null}>
                <AnniversaireEleve userId={user.id} naissance={profile?.date_of_birth ?? null} />
                <AnniversairesCamarades />
              </Suspense>
            </SilentBoundary>
          )}
          {/* 📒 Carnet de liaison (2026-11-12) : juste sous le message de bienvenue, élèves ET enseignante */}
          {/* 🖼️ <Encadre> : cadre choisi dans le bouclier › 🔧 Apparence appli › Modifications générales (2026-11-18) */}
          <Encadre carte="carnet">
            <SilentBoundary name="Carnet de liaison">
              <Suspense fallback={null}><CarnetLiaison isAdmin={isAdmin} /></Suspense>
            </SilentBoundary>
          </Encadre>
          {modePetits ? (
            <>
              <SilentBoundary name="Annonce bilan"><AnnonceBilan /></SilentBoundary>
              {!isAdmin && <SilentBoundary name="Convocation"><ConvocationEleve /></SilentBoundary>}
              <SilentBoundary name="Accueil des petits">
                <Suspense fallback={<div className="h-64 rounded-3xl bg-muted animate-pulse" />}>
                  <AccueilPetits isAdmin={false} userId={user?.id ?? null} prayerTimes={prayerTimes} lettresValidees={progress?.alphabet.validated ?? 0} ouverte={accesPetits.ouverte} />
                </Suspense>
              </SilentBoundary>
            </>
          ) : (
          <>
          {/* 📋 Ma journée (2026-11-12) : tout ce qui attend l'enseignante, un appui y emmène */}
          {isAdmin && <Encadre carte="majournee"><SilentBoundary name="Ma journée"><Suspense fallback={null}><MaJournee /></Suspense></SilentBoundary></Encadre>}

          {/* 📊 Nouveau bilan trimestriel pas encore ouvert par un parent : jaune bordé de rouge (2026-11-02) */}
          <SilentBoundary name="Annonce bilan"><AnnonceBilan /></SilentBoundary>

          {/* À FAIRE : enseignante seulement */}
          {/* 📨 Convocations (2026-11-11, demande de Nadia : bouton rouge juste au-dessus des absences signalées) */}
          {isAdmin && (
            <button type="button" onClick={() => setConvocationsOuvert(true)}
              className="w-full rounded-2xl bg-[#d92d20] hover:bg-[#b42318] text-white py-3 text-base font-extrabold shadow-md active:scale-[0.99] transition">
              📨 Convocations
            </button>
          )}
          {isAdmin && <ConvocationsDialog open={convocationsOuvert} onOpenChange={setConvocationsOuvert} />}
          {/* 📨 Côté élève : sa convocation avec « Je viens / Absent » */}
          {!isAdmin && <SilentBoundary name="Convocation"><ConvocationEleve /></SilentBoundary>}
          {/* 📩 Absences signalées par les parents (aujourd'hui et à venir), juste au-dessus du Cahier de texte (2026-10-30) */}
          {isAdmin && <SilentBoundary name="Absences signalées"><AbsencesSignalees compacte /></SilentBoundary>}
          {isAdmin && <Encadre carte="cahier"><AdminTodoCard /></Encadre>}

          {/* Prochaine Prière — version compacte sur 2 lignes (2026-11-04) :
              ligne 1 = date + hégire + prochaine prière + ville, ligne 2 = les 5 horaires (la prochaine est entourée) */}
          {/* Les deux cartes côte à côte sur tablette/ordinateur, l'une sous l'autre sur téléphone (trop étroit) — 2026-11-05 */}
          {/* 📋 Présence en classe (2026-11-19) : la ligne de l'élève, toujours visible, juste au-dessus de Prière / Hadith */}
          {!isAdmin && <SilentBoundary name="Présence en classe"><PresenceEnClasse /></SilentBoundary>}
          <div className="grid gap-4 sm:grid-cols-2 items-stretch">
          <Encadre carte="priere">
          {/* 🔗 2026-11-26 (Nadia : liens entre cartes, L1) : toucher la carte ouvre la page Prière ; le 🔔 garde son action */}
          <div role="link" tabIndex={0} aria-label="Ouvrir la page Prière"
            onClick={() => navigate('/priere')}
            onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); navigate('/priere'); } }}
            className="carte-givre relative rounded-2xl overflow-hidden shadow-md animate-fade-in border-2 border-indigo-300 dark:border-indigo-700 flex flex-col cursor-pointer hover:shadow-lg transition-shadow">
            <div className="bg-gradient-to-r from-violet-100 via-indigo-100 to-blue-100 dark:from-violet-900/40 dark:via-indigo-900/40 dark:to-blue-900/40 px-3 py-2 relative">
              <div className="absolute inset-0 opacity-40 pointer-events-none select-none overflow-hidden">
                <span className="absolute top-0 right-2 text-2xl">🌙</span>
              </div>
              <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="text-sm font-bold text-indigo-800 dark:text-indigo-100 flex flex-wrap items-baseline gap-x-2">
                  <span>🕌 <span className="capitalize">{getGregorianDate()}</span></span>
                  {getHijriDate() && (
                    <span className="text-xs font-medium text-indigo-500 dark:text-indigo-400">{getHijriDate()}</span>
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pr-7">
                  {nextPrayer && (
                    <span className="text-sm text-indigo-700 dark:text-indigo-200">
                      {PRAYER_EMOJI[nextPrayer.name] ?? '🕌'} Prochaine : <b className="font-extrabold">{nextPrayer.name}</b>{' '}
                      <b className="font-black text-indigo-900 dark:text-white">{nextPrayer.time}</b>
                    </span>
                  )}
                  <span className="text-[11px] text-indigo-500 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-800/50 px-2 py-0.5 rounded-full">{prayerCity.label}</span>
                  <button type="button" onClick={(e) => { e.stopPropagation(); navigate('/settings#notifications'); }}
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full transition-colors ${rappelsPriereActifs ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                    {rappelsPriereActifs ? '🔔 Rappels activés' : '🔔 Me rappeler'}
                  </button>
                </div>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-800 px-2 py-1.5 flex-1 flex flex-col justify-center">
              {!prayerTimes ? (
                <p className="text-sm text-muted-foreground text-center py-0.5">Chargement...</p>
              ) : (
                <div className="grid grid-cols-5 gap-1 text-center">
                  {[
                    { name: 'Fajr', emoji: '🌅', time: prayerTimes.fajr, color: 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300' },
                    { name: 'Dohr', emoji: '☀️', time: prayerTimes.dhuhr, color: 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300' },
                    { name: 'Asr', emoji: '🍃', time: prayerTimes.asr, color: 'bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300' },
                    { name: 'Maghrib', emoji: '🌇', time: prayerTimes.maghrib, color: 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300' },
                    { name: 'Icha', emoji: '🌙', time: prayerTimes.isha, color: 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300' },
                  ].map(p => {
                    const estProchaine = nextPrayer?.time === p.time;
                    return (
                      <div key={p.name} className={`rounded-lg py-1 px-0.5 flex flex-wrap items-center justify-center gap-x-1 leading-tight ${p.color} ${estProchaine ? 'ring-2 ring-indigo-400 dark:ring-indigo-300' : ''}`}>
                        <span className="text-[11px] font-semibold whitespace-nowrap">{p.emoji} {p.name}</span>
                        <span className="text-xs font-bold">{p.time}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          </Encadre>

          {/* Hadith du Jour — version compacte sur 2 lignes (2026-11-04) :
              ligne 1 = titre + thème + arabe, ligne 2 = le hadith suivi de sa source */}
          <Encadre carte="hadith">
          {/* 🕊️ 2026-11-21 : hadiths lus en base (table hadiths_du_jour), ✏️ pour l'enseignante ; liste de secours si la base est vide */}
          <SilentBoundary name="Hadith du jour"><HadithDuJourCarte isAdmin={isAdmin} userId={user?.id ?? null} /></SilentBoundary>
          </Encadre>
          </div>


          {/* Sourate du jour (carte Coran, fiches validées par l'enseignante) */}
          <Encadre carte="sourateJour"><SourateDuJour /></Encadre>

          {/* Homework Card - only for admin ; id « devoirs » : cible des notifications de devoirs (?open=devoirs) */}
          <div id="devoirs" className="scroll-mt-20 space-y-4">
            {isAdmin && <HomeworkCard />}
            <BlocDevoirsEleve />
          </div>

          {/* 👪 Devoirs de mes enfants (parents reliés et confirmés, 2026-11-18) : carte à part, jamais mélangée avec les siens */}
          {!isAdmin && <SilentBoundary name="Devoirs de mes enfants"><CarteDevoirsEnfants /></SilentBoundary>}

          {/* 📈 Progrès (2026-11-02) : un anneau par carte QUE L'ÉLÈVE VOIT sur son accueil (mêmes règles que la grille :
              cartes ouvertes à tous + cartes ouvertes à lui ou à son groupe), sous le cahier de texte. Admin : cartes actives ou ciblées. */}
          {progress && modules && (() => {
            const PROGRESS_MAP: Record<string, { label: string; court: string; valeur: number; total: number | null }> = {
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
            const source = isAdmin ? modules.filter((m) => accesDe(m, visibilityMap[m.id]).mode !== 'personne') : visibleModules;
            const elements = source
              .filter((m) => m.is_builtin && m.builtin_path && PROGRESS_MAP[m.builtin_path] && PROGRESS_MAP[m.builtin_path].total !== 0)
              .sort((a, b) => a.display_order - b.display_order)
              .map((m) => {
                const fb = MODULE_EMOJI_FALLBACK[getModuleSlug(m)];
                // Même visuel que la carte de l'accueil (image, ou emoji + fond pastel)
                return { path: m.builtin_path!, ...PROGRESS_MAP[m.builtin_path!], emoji: fb?.emoji ?? '📚', fond: fb?.bgColor ?? '#f3f4f6', image: m.image_url ?? undefined };
              });
            return <Encadre carte="progres"><ProgressionCompacte elements={elements} /></Encadre>;
          })()}

          {/* 🧸 Onglets de l'enseignante (22/11) : « 📚 Mes cartes » (par défaut) / « 🧸 Tout-petits » (gérer leur accueil) */}
          {isAdmin && (
            <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
              {([['cartes', '📚 Les cartes'], ['petits', '🧸 Tout-petits']] as const).map(([v, l]) => (
                <button key={v} type="button" role="tab" aria-selected={ongletAccueil === v} onClick={() => setOngletAccueil(v)}
                  className={cn('rounded-xl py-2.5 text-sm font-extrabold transition-all', ongletAccueil === v ? 'bg-card shadow-md text-foreground' : 'text-muted-foreground')}>{l}</button>
              ))}
            </div>
          )}
          {isAdmin && ongletAccueil === 'petits' ? (
            <SilentBoundary name="Gestion des tout-petits">
              <Suspense fallback={<div className="h-64 rounded-3xl bg-muted animate-pulse" />}>
                <GestionPetits userId={user?.id ?? null} prayerTimes={prayerTimes} />
              </Suspense>
            </SilentBoundary>
          ) : (
          /* Module Cards Grid - Dynamic from DB */
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {(() => {
              const renderModule = (mod: (typeof visibleModules)[number], index: number, dragProps?: DragItemProps) => {
              const { ref: dragRef, style: dragStyle, isDragging, ...dragAttrs } = dragProps ?? { ref: undefined, style: undefined, isDragging: false };
              const Icon = ICON_MAP[mod.icon] || null;
              const slug = getModuleSlug(mod);
              const fallback = MODULE_EMOJI_FALLBACK[slug];
              return (
                <div
                  key={mod.id}
                  ref={dragRef}
                  style={dragStyle}
                  {...dragAttrs}
                  className={cn('flex flex-col items-center relative', isDragging && 'opacity-60')}
                >
                  <Encadre carte="matieres" className="w-full">
                  <button
                    onClick={() => handleModuleClick(mod)}
                    data-carte-nom={mod.title}
                    data-carte-chemin={mod.is_builtin && mod.builtin_path ? mod.builtin_path : `/module/${mod.id}`}
                    className={cn(
                      'carte-accueil relative bg-card rounded-2xl p-4 shadow-sm border border-border w-full',
                      'flex flex-col items-center justify-center min-h-[160px]',
                      'animate-slide-up',
                      `stagger-${index % 6 + 1}`,
                      isAdmin && accesDe(mod, visibilityMap[mod.id]).mode === 'personne' && 'opacity-50 grayscale'
                    )}
                    style={{ animationFillMode: 'both' }}>

                    {/* 🗂️ Qui voit la carte (admin, 2026-11-11) : avant, « Masqué » s'affichait aussi sur une carte ouverte à des groupes */}
                    {isAdmin && (() => {
                      const mode = accesDe(mod, visibilityMap[mod.id]).mode;
                      const dates = textePeriode(mod);
                      if (mode === 'tous' && !dates) return null;
                      return (
                        <div className={cn('absolute top-2 left-2 z-20 text-white text-[9px] px-1.5 py-0.5 rounded font-medium', mode === 'personne' ? 'bg-destructive/80' : mode === 'certains' ? 'bg-blue-500/80' : 'bg-emerald-600/80')}
                          title={dates ? `Ouverte ${dates}` : undefined}>
                          {mode === 'personne' ? '🔒 Personne' : mode === 'certains' ? '🎯 Ciblé' : '🌍'}{dates ? ' ⏰' : ''}
                        </div>
                      );
                    })()}

                    {/* Icon */}
                    <div className="relative z-10">
                      {mod.image_url ?
                      <ImageCadree src={mod.image_url} alt={mod.title} cadrages={(mod as { image_cadrage?: unknown }).image_cadrage} emplacement="carte" className="w-14 h-14 rounded-2xl shadow-lg mx-auto mb-2" /> :
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-2"
                        style={{ backgroundColor: fallback?.bgColor || '#f3f4f6' }}>
                        {fallback?.emoji ?? '📚'}
                      </div>
                      }
                    </div>

                    {/* Text */}
                    <p className="font-arabic text-xs text-muted-foreground text-center">
                      {mod.title_arabic}
                    </p>
                    <p className="font-bold text-center text-sm text-foreground">
                      {mod.title}
                    </p>
                    <p className="text-xs text-muted-foreground text-center mt-0.5">
                      {mod.description}
                    </p>
                  </button>
                  </Encadre>

                  {/* 🍂 Image de saison en haut à droite de la carte (à gauche du menu ⋮ pour l'enseignante, pour ne rien cacher) */}
                  {((automne && reglagesSaison.automne.images) || (hiver && reglagesSaison.hiver.images) || (clair && reglagesSaison[clair].images) || (ramadan && reglagesSaison.ramadan.images)) && (
                    <svg aria-hidden viewBox="0 0 48 48" className="saison-sticker" style={{ right: isAdmin ? 34 : -8 }}
                      dangerouslySetInnerHTML={{ __html: ramadan ? imageDeCarteRamadan(slug, index) : clair ? imageDeCarteClair(clair, slug, index) : hiver ? imageDeCarteHiver(slug, index) : imageDeCarte(slug, index) }} />
                  )}

                  {/* Admin 3-dot menu */}
                  {isAdmin &&
                  <div className="absolute top-2 right-2 z-20">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                          onClick={(e) => e.stopPropagation()}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="relative w-7 h-7 rounded-full bg-background/80 backdrop-blur-sm border border-border flex items-center justify-center hover:bg-muted transition-colors shadow-sm">
                          
                            <MoreVertical className="h-3.5 w-3.5 text-foreground" />
                            <DraftDot draftKey={manageDraftKeys(mod)} className="absolute -top-1 -right-1" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setCarteAModifier(mod); }}>
                            <span className="mr-2">✏️</span><span className="font-semibold">Modifier la carte</span>
                          </DropdownMenuItem>
                          {(() => {
                            const screens = mod.builtin_path ? ADMIN_SCREENS[mod.builtin_path] : undefined;
                            const manage = screens ? adminScreenUrl(screens.manage) : !mod.is_builtin ? `/admin?section=generic-module-manage&module=${mod.id}` : null;
                            return (
                              <>
                                {manage && (
                                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(manage); }}>
                                    <span className="mr-2">⚙️</span><span className="font-semibold">Gérer le contenu</span><DraftDot draftKey={manageDraftKeys(mod)} className="ml-1.5" />
                                  </DropdownMenuItem>
                                )}
                                {screens?.progress && (
                                  <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate(adminScreenUrl(screens.progress!)); }}>
                                    <span className="mr-2">📖</span><span className="font-semibold">Voir la progression</span>
                                  </DropdownMenuItem>
                                )}
                                {screens?.extra?.map((x) => (
                                  <DropdownMenuItem key={x.target} onClick={(e) => { e.stopPropagation(); navigate(adminScreenUrl(x.target)); }}>
                                    <span className="mr-2">{x.emoji}</span><span className="font-semibold">{x.label}</span>
                                  </DropdownMenuItem>
                                ))}
                              </>
                            );
                          })()}
                          <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground border-b border-border mb-1">
                            👁️ Vu par {visitsByModule[mod.id] ?? 0} élève{(visitsByModule[mod.id] ?? 0) > 1 ? 's' : ''} cette semaine
                          </div>
                          {accesDe(mod, visibilityMap[mod.id]).mode === 'tous' ? (
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); void basculerTous(mod.id, false); }}>
                              <EyeOff className="h-4 w-4 mr-2 text-destructive" /><span className="text-destructive">Fermer à tout le monde</span>
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={(e) => { e.stopPropagation(); void basculerTous(mod.id, true); }}>
                              <Eye className="h-4 w-4 mr-2 text-green-600" /><span className="text-green-600">Ouvrir à tout le monde</span>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={(e) => { e.stopPropagation(); setVisibilityTarget({ id: mod.id, title: mod.title }); }}>
                            <Users className="h-4 w-4 mr-2 text-blue-500" />
                            <span className="text-blue-600">Afficher à…</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); navigate('/admin?section=cartes-acces'); }}>
                            <span className="mr-2">🗂️</span><span className="font-semibold">Qui voit quelles cartes</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  }
                </div>);
              };
              // Admin : appui long sur une carte puis glisser pour la déplacer ; élèves : simple grille
              return isAdmin
                ? <SortableCardList items={visibleModules} strategy={rectSortingStrategy} onReorder={reorderModules} onDragStart={() => { try { navigator.vibrate?.(15); } catch { /* pas de vibration (iPhone) */ } }} renderItem={(mod, dp) => renderModule(mod, visibleModules.indexOf(mod), dp)} />
                : visibleModules.map((mod, index) => renderModule(mod, index));
            })()}
            {/* ➕ Nouvelle carte, pré-remplie d'après une carte modèle (2026-11-21) */}
            {isAdmin && (
              <button type="button" onClick={() => setNouvelleCarte(true)}
                className="rounded-2xl border-2 border-dashed border-primary/50 text-primary font-bold text-sm min-h-[140px] grid place-items-center hover:bg-primary/5">
                ➕ Nouvelle carte
              </button>
            )}
          </div>
          )}
          </>
          )}

        </div>
      </AppLayout>

      {isAdmin && <ModifierCarteDialog carte={carteAModifier} onClose={() => setCarteAModifier(null)} />}
      {isAdmin && <NouvelleCarteDialog open={nouvelleCarte} modules={modules || []} onClose={() => setNouvelleCarte(false)}
        onCreee={(m) => { refetchModules(); setCarteAModifier(m); }} />}

      {/* Dialog visibilité module */}
      <ModuleVisibilityDialog
        open={!!visibilityTarget}
        onOpenChange={(v) => { if (!v) setVisibilityTarget(null); }}
        module={visibilityTarget}
        onSaved={() => { refetchModules(); refetchVisibility(); }}
      />
    </>);

};

export default Index;