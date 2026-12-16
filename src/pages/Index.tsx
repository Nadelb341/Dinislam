import NoteEvaluationCarte from '@/components/evaluations/NoteEvaluationCarte';
import PresenceEnClasse from '@/components/home/PresenceEnClasse';
import { PostItMemo } from '@/components/home/PostItMemo';
import { useAccesPetits } from '@/hooks/usePetits';
const AccueilPetits = lazy(() => import('@/components/petits/AccueilPetits').then((m) => ({ default: m.AccueilPetits })));
const GestionPetits = lazy(() => import('@/components/petits/GestionPetits').then((m) => ({ default: m.GestionPetits })));
import { useVillePriere } from '@/hooks/useVillePriere';
import { carteOuverte, slugCarte } from '@/hooks/useCartesVisibles';
import { accesDe } from '@/lib/cartesAcces';
import { useModulesAccueil } from '@/hooks/useGestionCartes';
import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
// ⚡ 03/12 (audit de fluidité) : ce qui est réservé à l'enseignante ou ne s'ouvre qu'au toucher est chargé à la demande
const AdminTodoCard = lazy(() => import('@/components/home/AdminTodoCard').then((m) => ({ default: m.AdminTodoCard })));
const ConvocationsDialog = lazy(() => import('@/components/convocations/ConvocationsDialog').then((m) => ({ default: m.ConvocationsDialog })));
import { SourateDuJour } from '@/components/home/SourateDuJour';
import { HadithDuJourCarte } from '@/components/home/HadithDuJour';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import AppLayout from '@/components/layout/AppLayout';
import HomeworkCard from '@/components/homework/HomeworkCard';
import BlocDevoirsEleve from '@/components/homework/BlocDevoirsEleve';
import CarteDevoirsEnfants from '@/components/parents/CarteDevoirsEnfants';
import { useUserProgress } from '@/hooks/useUserProgress';
import { Encadre } from '@/components/home/Encadre';
import { usePrayerTimesCity, getSavedMethod } from '@/hooks/usePrayerTimesCity';
import { cn } from '@/lib/utils';
import { SilentBoundary } from '@/components/shared/SilentBoundary';
import { BoutonSignalerAbsence } from '@/components/parents/SignalerAbsence';
import { TitreAccueil } from '@/components/home/TitreAppli';
import { FondAccueil, FONDS_ACCUEIL_AUTOMNE } from '@/components/home/FondAccueil';
import { useEssaiFond } from '@/lib/essaiFond';
import { AnnonceBilan } from '@/components/home/AnnonceBilan';
import { AbsencesSignalees } from '@/components/attendance/AbsencesSignalees';
import { ConvocationEleve } from '@/components/convocations/ConvocationEleve';
import { useSaisonActive } from '@/lib/saisons';
import { stickersSaison } from '@/components/saisons/imagesCartesAccueil';
import { AccueilCartes } from '@/components/home/AccueilCartes';
import { MODULE_EMOJI_FALLBACK } from '@/lib/emojiCartes';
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

// 🗂️ 03/12 (Nadia) : les GRANDES CARTES du bas de l'accueil (grille, ⋮, glisser, ➕ Nouvelle carte, 🎯/🔒) sont retirées :
// doublon du menu du bas, qui reprend toutes leurs fonctions (components/layout/BottomNav.tsx + hooks/useGestionCartes.ts).
// 🕊️ Hadith du jour : liste en base + liste de secours + règle de choix → src/lib/hadithsDuJour.ts (2026-11-21)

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
  const { data: progress } = useUserProgress();

  // 📍 2026-11-15 : la ville du profil de l'élève (sinon celle choisie sur l'appareil)
  const { ville: prayerCity } = useVillePriere();
  const { prayerTimes } = usePrayerTimesCity(prayerCity, getSavedMethod());
  // 🍂 Décor de saison (bouclier › Apparence appli › Décorations saisons). Soir = du Maghrib jusqu'au Fajr ; journée = du Fajr au Maghrib
  const { saison, r: reglagesSaison, fete } = useSaisonActive();
  const automne = saison === 'automne';
  const ramadan = saison === 'ramadan';
  const hiver = saison === 'hiver';
  const clair = saison === 'printemps' || saison === 'ete' ? saison : null;
  // 🐿️ 04/12 : petites images de saison en haut à droite de TOUTES les cartes de l'accueil (réglage « Images en haut à droite des cartes »)
  const imagesCartes = (automne && reglagesSaison.automne.images) || (hiver && reglagesSaison.hiver.images) || (clair && reglagesSaison[clair].images) || (ramadan && reglagesSaison.ramadan.images);
  const stickers = useMemo(() => (imagesCartes && saison ? stickersSaison(saison as 'automne' | 'hiver' | 'printemps' | 'ete' | 'ramadan') : null), [imagesCartes, saison]);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60_000); return () => clearInterval(t); }, []);
  const soir = prayerTimes
    ? maintenant >= prayerTimes.maghribDate.getTime() || maintenant < prayerTimes.fajrDate.getTime()
    : new Date(maintenant).getHours() >= 18 || new Date(maintenant).getHours() < 6;
  // ❄️ Matin = du Fajr jusqu'au Dhohr (givre dans les coins de l'écran)
  const matin = prayerTimes
    ? maintenant >= prayerTimes.fajrDate.getTime() && maintenant < prayerTimes.dhuhrDate.getTime()
    : new Date(maintenant).getHours() >= 6 && new Date(maintenant).getHours() < 13;

  // 📨 Convocations (ouverte aussi depuis la notification « Convocations envoyées » : /?convocations=1)
  const [convocationsOuvert, setConvocationsOuvert] = useState(false);
  // 🧸 Accueil des tout-petits (2026-11-22) : moins de 6 ans et/ou groupes choisis (réglage `petits_public`) ;
  // l'enseignante le gère avec le bouton « 🧸 Gérer l'accueil des tout-petits » (03/12 : avant, un onglet à côté des grandes cartes)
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
  const [gestionPetits, setGestionPetits] = useState(false);
  const [paramsConv, setParamsConv] = useSearchParams();
  useEffect(() => {
    if (paramsConv.get('convocations') !== '1' || !isAdmin) return;
    setConvocationsOuvert(true);
    const p = new URLSearchParams(paramsConv); p.delete('convocations'); setParamsConv(p, { replace: true });
  }, [paramsConv, isAdmin, setParamsConv]);

  // 🗂️ Les cartes + qui les voit (lecture partagée avec le menu du bas) : servent à la ligne des progrès et à la carte « Dhikr du jour »
  const { modules, visibilityMap } = useModulesAccueil(isAdmin);

  // Groupes de l'utilisateur courant (pour le filtrage côté élève)
  const { data: myGroupIds } = useQuery({
    queryKey: ['my-group-ids', user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from('student_group_members').select('group_id').eq('user_id', user.id);
      return (data || []).map(r => r.group_id);
    },
    enabled: !!user && !isAdmin,
  });

  // Cartes ouvertes à cette personne — règle unique partagée avec le menu du bas et le Classement (lib/cartesAcces.ts › carteOuverte)
  const visibleModules = (modules || []).filter(mod => carteOuverte(mod, visibilityMap[mod.id], user?.id, myGroupIds || [], isAdmin));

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


  // 📿 La carte « Dhikr du jour » : élève = carte ouverte pour lui ; enseignante = carte pas réglée « Personne »
  const carteDhikrVisible = (isAdmin
    ? (modules || []).some((m) => m.builtin_path === '/module/dhikr' && accesDe(m, visibilityMap[m.id]).mode !== 'personne')
    : visibleModules.some((m) => m.builtin_path === '/module/dhikr'));
  // 📈 04/12 (Nadia) : la ligne des progrès de l'accueil est RETIRÉE (doublon des cercles du menu du bas, lib/progresCartes.ts).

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

          {/* ❄️ 04/12 (Nadia) : TOUTES les cartes de l'accueil, actuelles et futures, sont « habillées » selon la saison (hiver = neige
              posée dessus). La règle CSS vise chaque enfant direct de « .accueil-cartes » (lib/neigeCartes.ts) : une nouvelle
              carte ajoutée ici reçoit la neige toute seule. « sans-neige » pour une rangée qui n'est pas une carte. */}
          <AccueilCartes className={stickers ? 'avec-stickers' : undefined} style={stickers ?? undefined}>
          {/* 📌 11/12 (Nadia) : post-it « Mémo des groupes » (enseignante) juste sous le message de bienvenue, seulement s'il y a quelque chose */}
          {isAdmin && <SilentBoundary name="Post-it mémo"><PostItMemo /></SilentBoundary>}
          {/* 📿 Dhikr du moment (2026-11-27, idée 5) : seulement si la carte Dhikr est ouverte à cette personne
              (élève : mêmes règles que la grille ; enseignante : carte pas réglée « Personne »). Calcul sans hook (ordre des hooks inchangé).
              01/12 (Nadia : « je ne vois pas la carte Dhikr du jour ») : tout en haut, juste sous le titre, comme en automne
              (avant : sous Prière / Hadith, loin en bas une fois l'automne fini). */}
          {/* 📚 03/12 (Nadia) : côté élève, « Devoirs du jour » (ex-Cahier de texte, PLIÉ par défaut) remonte juste AU-DESSUS de la
              carte « Dhikr du jour », avec la ligne des progrès au-dessus (demande du 02/12 : progrès juste au-dessus du cahier) */}
          {/* 📋 Présence en classe : 11/12 (Nadia) remontée juste SOUS « Signaler une absence » et AU-DESSUS de « Devoirs du jour »,
              pliée (titre + une ligne de ronds + « En savoir + ») pour prendre peu de place */}
          {/* 🏅 16/12 (Nadia) : « Résultat de l'évaluation du … » juste AU-DESSUS de « Présence en classe » (cachée tant qu'aucune note n'est publiée) */}
          {!isAdmin && <SilentBoundary name="Note pour évaluation"><NoteEvaluationCarte /></SilentBoundary>}
          {!isAdmin && <SilentBoundary name="Présence en classe"><PresenceEnClasse repliable /></SilentBoundary>}
          {!isAdmin && !modePetits && (
            <>
              <div id="devoirs" className="scroll-mt-20"><BlocDevoirsEleve /></div>
            </>
          )}
          {/* 🧸 Accueil des tout-petits (22/11) : avant, onglet « 🧸 Tout-petits » à côté de « 📚 Les cartes ».
              03/12 (Nadia) : les grandes cartes sont retirées (tout est dans le menu du bas) → il ne reste qu'un simple bouton,
              remonté juste AU-DESSUS de « Dhikr du jour » et surligné en ROUGE CLAIR (Nadia, 03/12). */}
          {isAdmin && (
            <button type="button" aria-expanded={gestionPetits} onClick={() => setGestionPetits((v) => !v)}
              className={cn('flex w-full items-center justify-center gap-2 rounded-2xl border-2 px-3 py-3 text-base font-extrabold shadow-sm transition active:scale-[0.99]',
                gestionPetits ? 'border-red-400 bg-red-100 text-red-950' : 'border-red-300 bg-red-50 text-red-900 hover:bg-red-100')}>
              <span>🧸 Gérer l'accueil des tout-petits</span>
              <span aria-hidden className={cn('transition-transform', gestionPetits && 'rotate-180')}>▾</span>
            </button>
          )}
          {isAdmin && gestionPetits && (
            <SilentBoundary name="Gestion des tout-petits">
              <Suspense fallback={<div className="h-64 rounded-3xl bg-muted animate-pulse" />}>
                <GestionPetits userId={user?.id ?? null} prayerTimes={prayerTimes} />
              </Suspense>
            </SilentBoundary>
          )}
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
            <div data-pas-ecureuil className="rangee-jeux sans-neige flex items-end justify-between gap-2 ps-1">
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
          {isAdmin && convocationsOuvert && (
            <SilentBoundary name="Convocations"><Suspense fallback={null}><ConvocationsDialog open onOpenChange={setConvocationsOuvert} /></Suspense></SilentBoundary>
          )}
          {/* 📨 Côté élève : sa convocation avec « Je viens / Absent » */}
          {!isAdmin && <SilentBoundary name="Convocation"><ConvocationEleve /></SilentBoundary>}
          {/* 📩 Absences signalées par les parents (aujourd'hui et à venir), juste au-dessus du Cahier de texte (2026-10-30) */}
          {isAdmin && <SilentBoundary name="Absences signalées"><AbsencesSignalees compacte /></SilentBoundary>}
          {isAdmin && <Encadre carte="cahier"><Suspense fallback={<div className="h-40 rounded-2xl bg-muted animate-pulse" />}><AdminTodoCard /></Suspense></Encadre>}

          {/* 🕌 01/12 (Nadia) : la carte « Prochaine prière » est retirée de l'accueil (les horaires restent dans la page Prière,
              la date du jour est passée à côté du titre de la carte « Dhikr du jour »). */}
          {/* Hadith du Jour — version compacte sur 2 lignes (2026-11-04) :
              ligne 1 = titre + thème + arabe, ligne 2 = le hadith suivi de sa source */}
          <Encadre carte="hadith">
          {/* 🕊️ 2026-11-21 : hadiths lus en base (table hadiths_du_jour), ✏️ pour l'enseignante ; liste de secours si la base est vide */}
          <SilentBoundary name="Hadith du jour"><HadithDuJourCarte isAdmin={isAdmin} userId={user?.id ?? null} /></SilentBoundary>
          </Encadre>


          {/* Sourate du jour (carte Coran, fiches validées par l'enseignante) */}
          <Encadre carte="sourateJour"><SourateDuJour /></Encadre>

          {/* Homework Card - only for admin ; id « devoirs » : cible des notifications de devoirs (?open=devoirs) */}
          {isAdmin && (
            <div id="devoirs" className="scroll-mt-20 space-y-4">
              <HomeworkCard />
              <BlocDevoirsEleve />
            </div>
          )}

          {/* 👪 Devoirs de mes enfants (parents reliés et confirmés, 2026-11-18) : carte à part, jamais mélangée avec les siens */}
          {!isAdmin && <SilentBoundary name="Devoirs de mes enfants"><CarteDevoirsEnfants /></SilentBoundary>}


          {/* 🐿️ Pont pour l'écureuil qui se cache dans toute l'appli (saisons/Ecureuil.tsx lit sur l'accueil les
              « .carte-accueil[data-carte-chemin] » pour savoir dans quelles pages il peut se cacher) : les grandes cartes sont
              retirées le 03/12, cette liste invisible garde ces pages (= les cartes ouvertes à cette personne). Rien d'affiché. */}
          <div hidden aria-hidden="true" className="sans-neige">
            {visibleModules.map((m) => (
              <span key={m.id} className="carte-accueil" data-carte-nom={m.title}
                data-carte-chemin={m.is_builtin && m.builtin_path ? m.builtin_path : `/module/${m.id}`} />
            ))}
          </div>
          </>
          )}
          </AccueilCartes>

        </div>
      </AppLayout>

    </>);

};

export default Index;