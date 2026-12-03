import { useCartesVisibles, slugCarte } from '@/hooks/useCartesVisibles';
import React, { lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { Moon, BookOpen, Hand, BookMarked, Sparkles, MessageSquare, Star, Music, Video, FileText, Image, MoreVertical, Eye, EyeOff, Users, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';
import { MODULE_EMOJI_FALLBACK } from '@/lib/emojiCartes';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import type { CarteAModifier } from '@/components/admin/ModifierCarteDialog';
import { ADMIN_SCREENS, adminScreenUrl, manageDraftKeys } from '@/lib/ecransAdminCartes';
import { DraftDot } from '@/components/shared/DraftDot';
import { useGestionCartes, type CarteModule } from '@/hooks/useGestionCartes';
import { useUserProgress } from '@/hooks/useUserProgress';
import { progresDeCarte, progresParChemin, type ProgresCarte } from '@/lib/progresCartes';
import { AnneauProgres } from '@/components/home/ProgressionCompacte';
import { textePeriode, type Acces } from '@/lib/cartesAcces';

// ⚡ 03/12 : fenêtres de l'enseignante chargées seulement quand elle les ouvre (rien de plus à télécharger pour les élèves)
const ModifierCarteDialog = lazy(() => import('@/components/admin/ModifierCarteDialog').then((m) => ({ default: m.ModifierCarteDialog })));
const NouvelleCarteDialog = lazy(() => import('@/components/admin/NouvelleCarteDialog').then((m) => ({ default: m.NouvelleCarteDialog })));
const ModuleVisibilityDialog = lazy(() => import('@/components/admin/ModuleVisibilityDialog'));

const ICON_MAP: Record<string, LucideIcon> = {
  Moon, BookOpen, Hand, BookMarked, Sparkles, MessageSquare, Star, Music, Video, FileText, Image,
};

const PAR_LIGNE = 5;

/**
 * 🧭 Menu du bas : une case par carte (Alphabet, Nourania, Sourates…).
 * 03/12 (Nadia) : les grandes cartes du bas de l'accueil sont RETIRÉES (doublon) ; toutes leurs fonctions sont ici :
 * - ⭕ cercle de progression avec le décompte (10/17) à la place de l'émoji, pour les cartes qui ont un suivi chiffré ;
 * - enseignante : elle voit AUSSI les cartes fermées à tout le monde (repère 🔒, case grisée), les cartes ciblées (🎯),
 *   le ⋮ complet (modifier, gérer, progression, vu par N élèves, ouvrir / fermer à tout le monde, afficher à…,
 *   qui voit quelles cartes, ⬅️ ➡️ ranger) et une case « ➕ Nouvelle carte » à la fin.
 * Élèves : seulement leurs cartes ouvertes (même règle qu'avant, `useCartesVisibles`).
 */
const BottomNav = React.forwardRef<HTMLElement>((_, ref) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAdmin, user } = useAuth();
  // 👁️ Une visite par élève, par carte et par jour (« Vu par N élèves cette semaine », 2026-10-27). 03/12 : notée ici
  // (avant : au toucher d'une grande carte de l'accueil). ⚠️ Une requête Supabase ne part que si on l'attend (.then).
  const noterVisite = React.useCallback((moduleId: string) => {
    if (user && !isAdmin) supabase.from('module_visits').upsert({ user_id: user.id, module_id: moduleId }, { ignoreDuplicates: true }).then(() => {}, () => {});
  }, [user, isAdmin]);
  const gestion = useGestionCartes(isAdmin);
  const { modules, accesCarte } = gestion;
  const [aModifier, setAModifier] = React.useState<CarteAModifier | null>(null);
  const [nouvelleCarte, setNouvelleCarte] = React.useState(false);
  const [aAfficher, setAAfficher] = React.useState<{ id: string; title: string } | null>(null);
  const { data: progress } = useUserProgress();
  const progresMap = React.useMemo(() => (progress ? progresParChemin(progress) : null), [progress]);

  // 2026-11-11 : même règle que l'accueil (avant : « is_active » seul → une carte réservée à un groupe apparaissait chez tout le monde)
  const visibles = useCartesVisibles();
  const navItems = React.useMemo(() => {
    if (!modules || !visibles) return [];
    return modules.filter((mod) => visibles.has(slugCarte(mod))).map((mod) => {
      const acces = accesCarte(mod);
      return {
        icon: ICON_MAP[mod.icon] || BookOpen,
        label: mod.title,
        path: mod.is_builtin && mod.builtin_path ? mod.builtin_path : `/module/${mod.id}`,
        imageUrl: mod.image_url,
        slug: slugCarte(mod),
        mod,
        acces,
        // Même règle que la ligne des progrès de l'accueil ; ici seulement les cartes avec un total connu
        progres: progresDeCarte(mod, progresMap, { fermeePourTous: isAdmin && acces.mode === 'personne', avecTotal: true }),
      };
    });
  }, [modules, visibles, accesCarte, progresMap, isAdmin]);

  // 📐 Hauteur réelle du menu → variable CSS « --menu-bas » : le bas des pages et les boutons ⬆️⬇️ restent au-dessus
  const interne = React.useRef<HTMLElement | null>(null);
  const brancher = React.useCallback((el: HTMLElement | null) => {
    interne.current = el;
    if (typeof ref === 'function') ref(el); else if (ref) ref.current = el;
  }, [ref]);
  React.useLayoutEffect(() => {
    const el = interne.current;
    if (!el) return;
    const racine = document.documentElement;
    const mesurer = () => racine.style.setProperty('--menu-bas', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => { ro.disconnect(); racine.style.removeProperty('--menu-bas'); };
  }, []);

  // 2026-11-26 (Nadia : « comme pour l'agenda ») : 5 icônes par ligne, JAMAIS de défilement à gauche / droite.
  // Lecture de gauche à droite, de haut en bas, dans l'ordre des cartes (display_order). La case ➕ de l'enseignante compte aussi.
  const nbCases = navItems.length + (isAdmin && navItems.length ? 1 : 0);
  const lignes = Math.max(1, Math.ceil(nbCases / PAR_LIGNE));
  const serre = lignes > 2;
  const premier = modules?.[0]?.id, dernier = modules?.at(-1)?.id;

  return (
    // 2026-11-26 (Nadia : téléphone tourné) : en paysage peu haut, une seule ligne d'icônes (nom en bulle et pour les lecteurs d'écran)
    <nav ref={brancher} aria-label="Menu des cartes" className="fixed bottom-0 left-0 right-0 z-50 bottom-nav safe-bottom">
      {/* 03/12 (Nadia) : chaque case a un contour ambre ; 5 cases par ligne sur téléphone, un peu d'air entre elles */}
      <ul className="mx-auto grid max-w-3xl grid-cols-5 gap-x-1 gap-y-1 px-1.5 pt-1.5 pb-1.5 paysage:flex paysage:max-w-none paysage:justify-around paysage:gap-x-1 paysage:py-0.5">
        {navItems.map((item) => (
          <li key={item.path} className={cn('nav-case relative min-w-0 paysage:flex-1', location.pathname.startsWith(item.path) && 'actif')}>
            <NavButton item={item} location={location} navigate={navigate} onOuvrir={() => noterVisite(item.mod.id)} serre={serre} estompee={isAdmin && item.acces.mode === 'personne'} />
            {isAdmin && <RepereAcces mod={item.mod} acces={item.acces} />}
            {isAdmin && (
              <MenuAdmin mod={item.mod} acces={item.acces} navigate={navigate} vus={gestion.visitesParCarte[item.mod.id] ?? 0}
                premier={item.mod.id === premier} dernier={item.mod.id === dernier}
                onModifier={() => setAModifier(item.mod)} onAfficher={() => setAAfficher({ id: item.mod.id, title: item.mod.title })}
                onBasculer={(ouvrir) => void gestion.basculerTous(item.mod.id, ouvrir)} onDeplacer={(sens) => gestion.deplacer(item.mod.id, sens)} />
            )}
          </li>
        ))}
        {/* ➕ Nouvelle carte, pré-remplie d'après une carte modèle (2026-11-21) : ENSEIGNANTE seulement, toujours en dernier */}
        {isAdmin && navItems.length > 0 && (
          <li className="nav-case relative min-w-0 paysage:flex-1">
            <button type="button" onClick={() => setNouvelleCarte(true)} aria-label="Nouvelle carte" title="Nouvelle carte"
              className={cn('nav-bouton flex w-full flex-col items-center justify-center gap-px overflow-hidden rounded-2xl border-dashed px-0.5 transition-transform active:scale-90 [-webkit-tap-highlight-color:transparent]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5651d]', serre ? 'h-[68px]' : 'h-[76px]', 'paysage:h-11')}>
              <span aria-hidden className={cn('grid shrink-0 place-items-center', serre ? 'h-6' : 'h-[26px]', 'paysage:h-7')}><Plus className="h-6 w-6" strokeWidth={3} /></span>
              <TitreCase texte="Nouvelle carte" actif={false} base={serre ? 11.5 : 12.5} />
            </button>
          </li>
        )}
      </ul>
      {aModifier && (
        <Suspense fallback={null}><ModifierCarteDialog carte={aModifier} onClose={() => setAModifier(null)} /></Suspense>
      )}
      {nouvelleCarte && (
        <Suspense fallback={null}>
          <NouvelleCarteDialog open modules={modules || []} onClose={() => setNouvelleCarte(false)}
            onCreee={(m) => { void gestion.refetchModules(); setAModifier(m); }} />
        </Suspense>
      )}
      {aAfficher && (
        <Suspense fallback={null}>
          <ModuleVisibilityDialog open onOpenChange={(v) => { if (!v) setAAfficher(null); }} module={aAfficher}
            onSaved={() => { void gestion.refetchModules(); void gestion.refetchVisibility(); }} />
        </Suspense>
      )}
    </nav>
  );
});

/**
 * 🗂️ Petit repère de l'enseignante en haut à gauche de la case (03/12, avant : étiquette sur la grande carte) :
 * 🔒 fermée à tout le monde, 🎯 ouverte à certains, ⏰ dates d'ouverture. Rien si elle est ouverte à tous sans date.
 */
function RepereAcces({ mod, acces }: { mod: CarteModule; acces: Acces }) {
  const dates = textePeriode(mod);
  if (acces.mode === 'tous' && !dates) return null;
  const emoji = acces.mode === 'personne' ? '🔒' : acces.mode === 'certains' ? '🎯' : '⏰';
  const texte = `${acces.mode === 'personne' ? 'Fermée à tout le monde' : acces.mode === 'certains' ? 'Ouverte à certains élèves (ciblée)' : 'Ouverte à tout le monde'}${dates ? `, ${dates}` : ''}`;
  return (
    <span title={texte} aria-label={texte} role="img"
      className={cn('pointer-events-none absolute left-[2px] top-[2px] z-10 grid h-3.5 w-3.5 place-items-center rounded-full border text-[8px] leading-none shadow-sm',
        'paysage:left-0 paysage:top-0 paysage:h-3 paysage:w-3 paysage:text-[7px]',
        acces.mode === 'personne' ? 'border-red-300 bg-red-50' : acces.mode === 'certains' ? 'border-blue-300 bg-blue-50' : 'border-emerald-300 bg-emerald-50')}>
      {emoji}
    </span>
  );
}

/**
 * ⋮ Menu de l'enseignante sur chaque case (02/12, complété le 03/12 : EXACTEMENT les fonctions du ⋮ des grandes cartes de l'accueil,
 * qui sont retirées) + ⬅️ ➡️ pour ranger les cartes (remplace l'appui long + glisser de la grille).
 */
function MenuAdmin({ mod, acces, navigate, vus, premier, dernier, onModifier, onAfficher, onBasculer, onDeplacer }: {
  mod: CarteModule; acces: Acces; navigate: ReturnType<typeof useNavigate>; vus: number; premier: boolean; dernier: boolean;
  onModifier: () => void; onAfficher: () => void; onBasculer: (ouvrir: boolean) => void; onDeplacer: (sens: -1 | 1) => void;
}) {
  const ecrans = mod.builtin_path ? ADMIN_SCREENS[mod.builtin_path] : undefined;
  const gerer = ecrans ? adminScreenUrl(ecrans.manage) : !mod.is_builtin ? `/admin?section=generic-module-manage&module=${mod.id}` : null;
  const brouillons = manageDraftKeys(mod);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`Menu de la carte ${mod.title}`}
          className="absolute right-[3px] top-[3px] z-10 grid h-4 w-4 place-items-center rounded-full border border-[#d9a441] bg-white text-[#5b3a1e] shadow-sm paysage:right-0 paysage:top-0 paysage:h-3 paysage:w-3">
          <MoreVertical className="h-2.5 w-2.5 paysage:h-2 paysage:w-2" />
          <DraftDot draftKey={brouillons} tiny className="absolute -right-1 -top-1" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side="top" className="w-56 max-h-[70dvh] overflow-y-auto">
        <div className="px-2 py-1 text-xs font-extrabold [overflow-wrap:anywhere]">{mod.title}</div>
        <DropdownMenuItem onSelect={onModifier}><span className="mr-2">✏️</span><span className="font-semibold">Modifier la carte</span></DropdownMenuItem>
        {gerer && (
          <DropdownMenuItem onSelect={() => navigate(gerer)}>
            <span className="mr-2">⚙️</span><span className="font-semibold">Gérer le contenu</span><DraftDot draftKey={brouillons} className="ml-1.5" />
          </DropdownMenuItem>
        )}
        {ecrans?.progress && <DropdownMenuItem onSelect={() => navigate(adminScreenUrl(ecrans.progress!))}><span className="mr-2">📖</span><span className="font-semibold">Voir la progression</span></DropdownMenuItem>}
        {ecrans?.extra?.map((x) => (
          <DropdownMenuItem key={x.target} onSelect={() => navigate(adminScreenUrl(x.target))}><span className="mr-2">{x.emoji}</span><span className="font-semibold">{x.label}</span></DropdownMenuItem>
        ))}
        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground border-y border-border my-1">
          👁️ Vu par {vus} élève{vus > 1 ? 's' : ''} cette semaine
        </div>
        {acces.mode === 'tous' ? (
          <DropdownMenuItem onSelect={() => onBasculer(false)}>
            <EyeOff className="h-4 w-4 mr-2 text-destructive" /><span className="text-destructive">Fermer à tout le monde</span>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => onBasculer(true)}>
            <Eye className="h-4 w-4 mr-2 text-green-600" /><span className="text-green-600">Ouvrir à tout le monde</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onAfficher}>
          <Users className="h-4 w-4 mr-2 text-blue-500" /><span className="text-blue-600">Afficher à…</span>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/admin?section=cartes-acces')}><span className="mr-2">🗂️</span><span className="font-semibold">Qui voit quelles cartes</span></DropdownMenuItem>
        <DropdownMenuSeparator />
        {/* ↕️ Ranger : avant = appui long + glisser dans la grille de l'accueil (03/12) */}
        <DropdownMenuItem disabled={premier} onSelect={() => onDeplacer(-1)}><span className="mr-2">⬅️</span><span className="font-semibold">Déplacer avant</span></DropdownMenuItem>
        <DropdownMenuItem disabled={dernier} onSelect={() => onDeplacer(1)}><span className="mr-2">➡️</span><span className="font-semibold">Déplacer après</span></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface NavButtonProps {
  item: { icon: LucideIcon; label: string; path: string; imageUrl?: string | null; slug: string; mod: CarteModule; progres: ProgresCarte | null };
  location: ReturnType<typeof useLocation>;
  navigate: ReturnType<typeof useNavigate>;
  onOuvrir: () => void;
  serre?: boolean;
  /** Enseignante : carte fermée à tout le monde → case grisée (comme l'ancienne grande carte) */
  estompee?: boolean;
}

const NavButton = ({ item, location, navigate, onOuvrir, serre, estompee }: NavButtonProps) => {
  const isActive = location.pathname.startsWith(item.path);
  const emoji = MODULE_EMOJI_FALLBACK[item.slug.replace(/^module\//, '')]?.emoji;
  const Icon = item.icon;
  const p = item.progres;

  // 2026-11-27 (Nadia, version « a ») : plus de tuiles pastel ; émoji + nom sur le fond beige, la carte ouverte dans une pilule claire
  return (
    <button
      onClick={() => { onOuvrir(); navigate(item.path); }}
      aria-label={p ? `${item.label} : ${p.valeur} sur ${p.total}` : item.label}
      aria-current={isActive ? 'page' : undefined}
      title={item.label}
      className={cn(
        'nav-bouton group flex w-full flex-col items-center justify-center gap-px overflow-hidden rounded-2xl px-0.5 transition-transform duration-200 active:scale-90 [-webkit-tap-highlight-color:transparent]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b5651d] dark:focus-visible:ring-[#ffd8a3]',
        serre ? 'h-[68px]' : 'h-[76px]',
        'paysage:h-11',
        isActive && 'nav-pilule',
      )}
    >
      <span className={cn('grid shrink-0 place-items-center transition-transform duration-200 group-hover:scale-110', p && p.total !== null ? (serre ? 'h-9' : 'h-[39px]') : (serre ? 'h-6' : 'h-[26px]'), 'paysage:h-7', estompee && 'opacity-50 grayscale')}>
        {p && p.total !== null ? (
          // ⭕ 03/12 : cercle de progression + décompte, comme la ligne des progrès de l'accueil
          <AnneauProgres path={item.mod.builtin_path ?? ''} valeur={p.valeur} total={p.total} echelle={1.5} className={cn(serre ? 'h-9 w-9' : 'h-[39px] w-[39px]', 'paysage:h-[30px] paysage:w-[30px]')} />
        ) : item.imageUrl ? (
          <img src={item.imageUrl} alt="" className="h-6 w-6 rounded-lg object-cover" />
        ) : emoji ? (
          <span aria-hidden className={cn('leading-none', serre ? 'text-lg' : 'text-xl', emoji === 'أ' && 'font-arabic font-bold text-[#2457a5] dark:text-[#a9c8ff]')}>{emoji}</span>
        ) : (
          <Icon className="h-5 w-5" />
        )}
      </span>
      {/* 03/12 (Nadia) : titres le plus gros possible ; jamais coupés au milieu d'un mot ni tronqués ;
          les noms longs (« Grammaire & Conjugaison ») sur 2 lignes, mots entiers */}
      <TitreCase texte={item.label} actif={isActive} base={serre ? 11.5 : 12.5} />
    </button>
  );
};

/**
 * 🔤 Titre d'une case du menu du bas (03/12, Nadia : « agrandir les titres au maximum pour qu'on les lise bien »).
 * Part d'une grande taille et la réduit par petits pas tant que : un mot dépasse de la case (jamais de mot coupé),
 * ou le titre prend plus de 2 lignes. Les retours à la ligne se font seulement aux espaces.
 */
const LIGNES_MAX = 2;
const HAUTEUR_LIGNE = 1.08;
function TitreCase({ texte, actif, base }: { texte: string; actif: boolean; base: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ajuster = () => {
      if (!el.clientWidth) return; // caché (téléphone couché) : rien à mesurer
      let taille = base;
      el.style.fontSize = `${taille}px`;
      let garde = 0;
      while (garde < 40 && taille > 7 && (el.scrollWidth > el.clientWidth + 0.5 || el.scrollHeight > taille * HAUTEUR_LIGNE * LIGNES_MAX + 1.5)) {
        taille -= 0.25;
        el.style.fontSize = `${taille}px`;
        garde++;
      }
    };
    ajuster();
    let largeur = el.clientWidth;
    const ro = new ResizeObserver(() => { if (el.clientWidth !== largeur) { largeur = el.clientWidth; ajuster(); } });
    ro.observe(el);
    // Les polices arrivent parfois après le 1er affichage : on remesure une fois prêtes
    document.fonts?.ready.then(ajuster).catch(() => {});
    return () => ro.disconnect();
  }, [texte, base]);
  return (
    <span ref={ref}
      className={cn('nav-titre block w-full overflow-hidden text-center [hyphens:none] [overflow-wrap:normal] [word-break:normal] paysage:hidden', actif ? 'font-extrabold' : 'font-bold')}
      style={{ fontSize: base, lineHeight: HAUTEUR_LIGNE }}>
      {texte}
    </span>
  );
}

BottomNav.displayName = 'BottomNav';

export default BottomNav;
