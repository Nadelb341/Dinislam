import type React from 'react';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, Pause, Play, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { debloquerSonsChapelet, sonPerle, sonTour } from '@/lib/sonsChapelet';
import { BoutonRecitationDhikr, cleVoixDhikr } from './BoutonRecitationDhikr';
import { arreterVoix } from '@/lib/voixFabriquees';
import { debloquerLecteur, jouerSuite, urlVerset, urlVoix } from '@/lib/lectureSuite';
import { cheminPart, perleEnCours, perlesParEtape, type PerleEtape } from '@/lib/perlesEtapes';
import { BoutonMainDhikr } from './BoutonMainDhikr';
import { TexteADire } from './TexteADire';
import {
  avancer, CHAPELETS, CLE_REGLAGES, compteurDepart, ecrireLocal, estPerleRepere, etatCercle, intervalleAuto, lireReglages, perleAllumee, RALENTI_X05, REPERE_TOUTES_LES, reculer,
  type EtatCompteur, type ReglagesChapelet,
} from '@/lib/dhikr';
import { ApercuChapelet, DefsPerles, FIL, Perle } from './Perles';
import type { Couleurs } from './Ambiance';

/**
 * 📿 LE CHAPELET (Nadia, 27/11, présentation A) — utilisé PARTOUT où l'on compte (chapelet libre, séries, après la prière…).
 * En haut l'arabe doré, la phonétique, le sens, puis le mérite + sa source (27/11 soir : sous le sens ; plus de bulle d'encouragement) ;
 * puis le choix du dhikr (tous côte à côte), puis 2 colonnes : à gauche les boutons, à droite le chapelet (le verset 40:14 est parti dans la carte Hadiths, 28/11) ; le grand compteur « 18/33 » +
 * au CENTRE d’un cercle de 33 perles (01/12 : la 11ᵉ, la 22ᵉ et la 33ᵉ dorées ; la perle à compter en doré) ;
 * dessous le gros bouton doré « 👆 Touchez pour compter » et le verset (Ghâfir 40:14) avec « En savoir plus ».
 * Deux modes : 👆 À mon rythme (toucher le grand bouton ou le chapelet) / ▶️ Automatique (vitesse ×0,5 / ×1, pause).
 * Petite vibration à chaque perle, plus forte à la fin. Tout marche sans réseau ; le choix du chapelet et du mode est gardé sur l'appareil.
 */
export interface EtapeChapelet { titre: string; arabe: string; phonetique: string; sens: string; nombre: number;
  /** Clé du dhikr (dhikr_items.cle) : certains ont leur propre temps en automatique (`intervalleAuto`) */
  cle?: string | null;
  /** 📖 04/12 : versets récités par Al-'Afâsî pour CETTE étape (ex. Al-Ikhlâs = 112001…112004) : « Avec la récitation » */
  recitation?: string[];
  /** Temps d'une perle en automatique à ×1 (ms), ex. la durée de la récitation ; sinon `intervalleAuto` */
  dureeAuto?: number }

/** Les sons d'une étape : sa récitation (Coran, Al-'Afâsî) sinon sa prononciation fabriquée (jamais de voix de synthèse pour le Coran) */
export function sonsEtape(e: Pick<EtapeChapelet, 'recitation' | 'cle' | 'arabe'> | undefined): string[] {
  if (!e) return [];
  if (e.recitation?.length) return e.recitation.map(urlVerset);
  const k = cleVoixDhikr(e.cle, e.arabe);
  return k ? [urlVoix(k)] : [];
}

/**
 * ▼ Le menu du ▶ (Nadia, 03/12 puis 04/12 : il s'ouvre JUSTE SOUS le bouton ▶, sans avoir à descendre dans la page) :
 * « À mon rythme » / « Automatique », et dessous la case « Avec la prononciation » (ou « Avec la récitation » pour le Coran).
 * Le même partout où il y a un ▶ (chapelets, petit chapelet des gestes, perle des gestes).
 */
export function MenuPlay({ mode, onChoisir, avecSon, onAvecSon, libelleSon, nuit }: {
  mode: 'rythme' | 'auto'; onChoisir: (m: 'rythme' | 'auto') => void;
  avecSon: boolean; onAvecSon?: (v: boolean) => void; libelleSon?: string | null; nuit?: boolean;
}) {
  return (
    <div role="dialog" aria-label="Comment veux-tu compter ?" data-menu-play
      className={cn('dhk-apparait w-[14.5rem] rounded-[1.2rem] border-2 border-amber-300 p-1.5 space-y-1 shadow-xl text-left', nuit ? 'bg-[#1d2a66] text-white' : 'bg-white text-slate-800')}>
      <p className="text-center text-xs font-extrabold">Comment veux-tu compter ?</p>
      {([['rythme', '👆 À mon rythme'], ['auto', '▶️ Automatique']] as const).map(([m, l]) => (
        <button key={m} type="button" aria-pressed={mode === m} onClick={() => onChoisir(m)}
          className={cn('block w-full rounded-full px-2 py-1.5 text-sm font-extrabold transition active:scale-95',
            mode === m ? 'bg-amber-400 text-amber-950 shadow' : 'bg-amber-50 text-amber-950')}>
          {l}
        </button>
      ))}
      {libelleSon && onAvecSon && (
        <label className="flex items-center justify-center gap-1.5 rounded-full px-2 py-1 text-xs font-bold cursor-pointer">
          <input type="checkbox" checked={avecSon} onChange={(e) => onAvecSon(e.target.checked)} className="h-4 w-4 accent-amber-500" />
          {libelleSon}
        </label>
      )}
    </div>
  );
}

/** Ferme le menu du ▶ quand on touche ailleurs */
export function useFermerMenuPlay(ouvert: boolean, fermer: () => void) {
  useEffect(() => {
    if (!ouvert) return;
    const f = (ev: PointerEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t?.closest?.('[data-menu-play], [data-bouton-play]')) return;
      fermer();
    };
    document.addEventListener('pointerdown', f, true);
    return () => document.removeEventListener('pointerdown', f, true);
  }, [ouvert, fermer]);
}

// ─── Le chapelet en CERCLE (Nadia, 27/11, 2ᵉ demande, d'après sa capture) ───
// 01/12 (Nadia) : 33 perles en cercle autour du compteur (avant : 11) ; la 11ᵉ, la 22ᵉ et la 33ᵉ sont DORÉES (repères) ;
// la perle à compter est dorée avec un halo. Plus de « Tour : 1 / 3 » (inutile avec 33 perles). 100 = le cercle refait 4 fois.
// Moins de 33 (ex. 3 fois) : autant de perles que de fois.
const sansAnimation = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const vibrer = (m: number | number[]) => { try { navigator.vibrate?.(m); } catch { /* pas de vibration (iPhone) */ } };

/** Le cercle de perles dessiné, avec le compteur au centre ; toucher le cercle = une perle de plus */
export function CercleChapelet({ compte, nombre, style, onToucher, tourComplet = 1, son, onSon, enMarche, onPlay, menu, perlesEtapes, compteTexte, onSuivant }: {
  compte: number; nombre: number; style: ReglagesChapelet['chapelet']; onToucher?: () => void;
  /** « Encore un tour » : 2, 3… (affiché discrètement) */
  tourComplet?: number;
  /** 🔊 28/11 : bouton haut-parleur au-dessus du compte (son des perles allumé / coupé) */
  son?: boolean; onSon?: () => void;
  /** ▶ 28/11 : bouton lecture sous « Tour » (lance / met en pause le mode automatique) */
  enMarche?: boolean; onPlay?: () => void;
  /** ▼ 04/12 : le menu du ▶, affiché JUSTE SOUS le bouton (par-dessus le bas du chapelet) */
  menu?: ReactNode;
  /** 04/12 : une perle par dhikr, coupée en parts (3 sourates × 3, 2 versets…) à la place du cercle de 33 */
  perlesEtapes?: PerleEtape[];
  /** Texte du compteur au centre (sinon « compte /nombre ») */
  compteTexte?: ReactNode;
  /** ➡️ 04/12 (Nadia) : « À mon rythme » : une flèche à droite du compte pour faire avancer les perles soi-même */
  onSuivant?: () => void;
}) {
  const uid = useId().replace(/:/g, '');
  if (perlesEtapes) return <CerclePerlesEtapes uid={uid} perles={perlesEtapes} style={style} onToucher={onToucher} son={son} onSon={onSon} enMarche={enMarche} onPlay={onPlay} menu={menu} compteTexte={compteTexte} onSuivant={onSuivant} />;
  const c = etatCercle(compte, nombre);
  const R = c.parTour === 1 ? 0 : 108;                 // rayon du cercle des perles
  // 04/12 (Nadia) : un dhikr à dire UNE fois = une GROSSE perle au milieu, avec le ▶ dessus
  const r = c.parTour === 1 ? 62 : c.parTour <= 4 ? 24 : c.parTour <= 11 ? 20 : c.parTour <= 20 ? 13 : 9; // rayon d'une perle (33 perles : 9)
  // 04/12 (Nadia) : la perle n° k est à la place k (place 0 = EN HAUT = la dernière du tour) : la 1ʳᵉ est juste après midi.
  // 10/12 (Nadia) : la perle allumée = celle du dhikr qu'on VIENT de dire → « 11/33 » pile sur la 1ʳᵉ perle dorée,
  // « 22/33 » sur la 2ᵉ, « 33/33 » sur celle d'en haut ; à 0, c'est la perle d'en haut (le départ).
  const aCompterPlace = perleAllumee(compte, nombre);
  const anime = !sansAnimation();
  const perles = Array.from({ length: c.parTour }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / c.parTour;
    return { i, x: 150 + R * Math.cos(a), y: 150 + R * Math.sin(a) };
  });
  return (
    <div className="dhk-cercle relative w-full max-w-[min(300px,30dvh)] lg:max-w-[min(300px,32dvh)] paysage:max-w-[min(250px,45dvh)] mx-auto aspect-square select-none">
      <svg viewBox="0 0 300 300" className={cn('absolute inset-0 w-full h-full touch-manipulation', onToucher && 'cursor-pointer')}
        role={onToucher ? 'button' : 'img'} tabIndex={onToucher ? 0 : undefined}
        aria-label={onToucher ? 'Toucher le chapelet pour compter une perle' : 'Chapelet'}
        onClick={onToucher} onKeyDown={(e) => { if (onToucher && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onToucher(); } }}>
        <DefsPerles uid={uid} style={style} />
        <DefsPerles uid={`${uid}or`} style="dore" />
        <defs>
          <radialGradient id={`${uid}-halo`}><stop offset="0" stopColor="#fff4c4" stopOpacity=".95" /><stop offset=".55" stopColor="#f5c542" stopOpacity=".5" /><stop offset="1" stopColor="#f5c542" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${uid}-centre`} cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#fffdf8" stopOpacity=".96" /><stop offset="1" stopColor="#fbeedd" stopOpacity=".9" /></radialGradient>
          <filter id={`${uid}-ombre`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2.2" stdDeviation="2.4" floodColor="#7a4b1e" floodOpacity=".28" /></filter>
        </defs>
        {/* Le fil du chapelet */}
        {c.parTour > 1 && <circle cx="150" cy="150" r={R} stroke={FIL[style]} strokeWidth="2.2" fill="none" opacity=".9" />}
        {/* Le disque crème du compteur, au centre */}
        {c.parTour > 1 && <circle cx="150" cy="150" r={R - r - 12} fill={`url(#${uid}-centre)`} stroke="#e8c98a" strokeWidth="1.5" />}
        {perles.map((p) => {
          // 03/12 (Nadia) : un dhikr à dire UNE seule fois = une perle BLANCHE qui devient dorée une fois dit
          const unique = c.parTour === 1;
          const aCompter = !unique && p.i === aCompterPlace;
          // perles déjà comptées dans ce tour : places 1 … position (la place 0 = la dernière du tour)
          const passee = c.fini || (p.i >= 1 && p.i <= c.position);
          // dernier tour incomplet (ex. 100 = 3 × 33 + 1) : seules les places 1 … utiles servent
          const inutile = !aCompter && c.utiles < c.parTour && (p.i === 0 || p.i > c.utiles);
          return (
            <g key={p.i} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`} opacity={inutile ? 0.28 : 1}>
              {aCompter && <circle r={r + 12} fill={`url(#${uid}-halo)`} className={anime ? 'dhk-halo' : undefined} />}
              <g filter={`url(#${uid}-ombre)`} className={aCompter && anime ? 'dhk-perle-active' : undefined}>
                {unique ? (c.fini ? <Perle uid={`${uid}or`} style="dore" r={r + 2} n={p.i} /> : <Perle uid={uid} style="nacre" r={r} n={p.i} />)
                  : aCompter ? <Perle uid={`${uid}or`} style="dore" r={r + 2} n={p.i} />
                  : estPerleRepere(p.i, c.parTour) ? <Perle uid={`${uid}or`} style="dore" r={r + 1} n={p.i} />
                  : <Perle uid={uid} style={style} r={r} n={p.i} />}
              </g>
              {aCompter && <circle r={r + (r < 12 ? 3.5 : 5)} fill="none" stroke="#d8a531" strokeWidth={r < 12 ? 1.8 : 2.4} />}
              {passee && !aCompter && <circle r={r + 2.5} fill="none" stroke="#e3b341" strokeWidth="1.4" opacity=".55" />}
            </g>
          );
        })}
      </svg>
      {/* Le compteur au centre : « 1 /33 » (01/12 : plus de « Tour : 1 / 3 », Nadia) */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" aria-live="polite">
        {onSon && (
          <button type="button" onClick={onSon} aria-pressed={!!son} aria-label={son ? 'Couper le son des perles' : 'Remettre le son des perles'}
            className="pointer-events-auto mb-1 grid place-items-center rounded-full border border-[#e3c48a] bg-white/90 text-[#6b4200] shadow-sm active:scale-95"
            style={{ width: 'max(24px, 8cqw)', height: 'max(24px, 8cqw)' }}>
            {son ? <Volume2 className="h-[55%] w-[55%]" /> : <VolumeX className="h-[55%] w-[55%]" />}
          </button>
        )}
        {c.parTour > 1 && (
          <AvecFleche onSuivant={onSuivant}>
            {compteTexte ?? (
              <p className="font-black tabular-nums leading-none text-[#2b1630]">
                <span className={nombre >= 100 ? 'dhk-num-long' : 'dhk-num'}>{compte}</span><span className="dhk-sur text-[#8a5300]"> /{nombre}</span>
              </p>
            )}
          </AvecFleche>
        )}
        {tourComplet > 1 && <p className="dhk-fois mt-1 font-bold text-[#5b3a52]">🔁 {tourComplet}ᵉ fois</p>}
        {onPlay && <BoutonPlay enMarche={enMarche} onPlay={onPlay} menu={menu} grand={c.parTour === 1} />}
      </div>
    </div>
  );
}

/** Largeur visible de l'écran (sans ce qui dépasserait) */
const largeurEcran = () => Math.min(window.innerWidth, document.documentElement.clientWidth || Infinity, window.visualViewport?.width ?? Infinity, window.screen?.width || Infinity);
/** Décalage pour qu'un menu de `l` px centré sous `ancre` reste entièrement dans l'écran (8 px de marge) */
function decalageDansEcran(ancre: HTMLElement | null, l: number) {
  if (!ancre) return 0;
  const r = ancre.getBoundingClientRect();
  const centre = r.left + r.width / 2, large = largeurEcran(), bord = 8;
  let d = 0;
  if (centre + l / 2 + d > large - bord) d = large - bord - (centre + l / 2);
  if (centre - l / 2 + d < bord) d = bord - (centre - l / 2);
  return d;
}
/**
 * ➡️ La flèche « perle suivante » (04/12) : une petite perle dorée avec un chevron, comme le ▶ du chapelet (même or,
 * même liseré blanc), posée à droite du compte ; le compte reste au centre (la flèche ne le pousse pas).
 */
function AvecFleche({ onSuivant, children }: { onSuivant?: () => void; children: ReactNode }) {
  return (
    <span className="relative inline-flex items-center">
      {children}
      {onSuivant && (
        <button type="button" onClick={onSuivant} aria-label="Perle suivante"
          className="pointer-events-auto absolute left-full top-1/2 ml-1 grid -translate-y-1/2 place-items-center rounded-full bg-gradient-to-br from-[#fff3c4] via-[#f5c542] to-[#b8860b] text-[#5a3d00] shadow-[0_2px_6px_rgba(150,100,20,.45)] ring-2 ring-white/90 active:scale-90 transition-transform"
          style={{ width: 'max(24px, 9cqw)', height: 'max(24px, 9cqw)' }}>
          <ChevronRight className="h-[70%] w-[70%] translate-x-[5%]" strokeWidth={3} />
        </button>
      )}
    </span>
  );
}

/** Le menu sous le ▶, placé DÈS le 1ᵉʳ affichage pour rester dans l'écran (petit téléphone : le ▶ est près du bord droit) */
function MenuDansEcran({ ancre, children }: { ancre: React.RefObject<HTMLElement | null>; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [decalage, setDecalage] = useState(() => decalageDansEcran(ancre.current, 232));
  useLayoutEffect(() => {
    const l = ref.current?.getBoundingClientRect().width;
    if (!l) return;
    const d = decalageDansEcran(ancre.current, l);
    if (Math.abs(d - decalage) > 0.5) setDecalage(d);
  }, [ancre, decalage]);
  return (
    <span ref={ref} className="absolute left-1/2 top-full z-40 mt-1.5" style={{ transform: `translateX(calc(-50% + ${decalage}px))` }}>{children}</span>
  );
}

/** ▶ au milieu du chapelet ; le menu s'ouvre JUSTE EN DESSOUS (04/12) */
export function BoutonPlay({ enMarche, onPlay, menu, grand, taille }: { enMarche?: boolean; onPlay: () => void; menu?: ReactNode; grand?: boolean; taille?: string }) {
  const t = taille ?? (grand ? 'max(34px, 14cqw)' : 'max(26px, 10cqw)');
  const ancre = useRef<HTMLButtonElement | null>(null);
  return (
    <span className="pointer-events-auto relative mt-1 inline-block">
      <button ref={ancre} type="button" onClick={onPlay} data-bouton-play aria-label={enMarche ? 'Mettre en pause' : 'Lancer le chapelet'} aria-expanded={!!menu}
        className="grid place-items-center rounded-full bg-gradient-to-b from-[#ffc164] to-[#e2861f] text-[#3d1f00] shadow-[0_2px_8px_rgba(205,120,20,.45)] ring-2 ring-white/80 active:scale-95"
        style={{ width: t, height: t }}>
        {enMarche ? <Pause className="h-[50%] w-[50%]" /> : <Play className="h-[50%] w-[50%] translate-x-[6%]" />}
      </button>
      {menu && <MenuDansEcran ancre={ancre}>{menu}</MenuDansEcran>}
    </span>
  );
}

/** 📿 Une perle par dhikr, coupée en parts dorées une à une (04/12) */
function CerclePerlesEtapes({ uid, perles, style, onToucher, son, onSon, enMarche, onPlay, menu, compteTexte, onSuivant }: {
  uid: string; perles: PerleEtape[]; style: ReglagesChapelet['chapelet']; onToucher?: () => void;
  son?: boolean; onSon?: () => void; enMarche?: boolean; onPlay?: () => void; menu?: ReactNode; compteTexte?: ReactNode; onSuivant?: () => void;
}) {
  const n = perles.length;
  const R = n === 1 ? 0 : 104;
  const r = n <= 3 ? 30 : 24;
  const enCours = perleEnCours(perles);
  const anime = !sansAnimation();
  return (
    <div className="dhk-cercle relative w-full max-w-[min(300px,30dvh)] lg:max-w-[min(300px,32dvh)] paysage:max-w-[min(250px,45dvh)] mx-auto aspect-square select-none">
      <svg viewBox="0 0 300 300" className={cn('absolute inset-0 w-full h-full touch-manipulation', onToucher && 'cursor-pointer')}
        role={onToucher ? 'button' : 'img'} tabIndex={onToucher ? 0 : undefined}
        aria-label={onToucher ? 'Toucher le chapelet pour compter' : 'Chapelet'}
        onClick={onToucher} onKeyDown={(e) => { if (onToucher && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onToucher(); } }}>
        <DefsPerles uid={uid} style={style} />
        <DefsPerles uid={`${uid}or`} style="dore" />
        <defs>
          <radialGradient id={`${uid}-halo`}><stop offset="0" stopColor="#fff4c4" stopOpacity=".95" /><stop offset=".55" stopColor="#f5c542" stopOpacity=".5" /><stop offset="1" stopColor="#f5c542" stopOpacity="0" /></radialGradient>
          <radialGradient id={`${uid}-centre`} cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#fffdf8" stopOpacity=".96" /><stop offset="1" stopColor="#fbeedd" stopOpacity=".9" /></radialGradient>
          <filter id={`${uid}-ombre`} x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2.2" stdDeviation="2.4" floodColor="#7a4b1e" floodOpacity=".28" /></filter>
        </defs>
        {n > 1 && <circle cx="150" cy="150" r={R} stroke={FIL[style]} strokeWidth="2.2" fill="none" opacity=".9" />}
        {n > 1 && <circle cx="150" cy="150" r={R - r - 12} fill={`url(#${uid}-centre)`} stroke="#e8c98a" strokeWidth="1.5" />}
        {perles.map((p, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          const x = 150 + R * Math.cos(a), y = 150 + R * Math.sin(a);
          const pleine = p.faits >= p.segments;
          const active = i === enCours;
          return (
            <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
              {active && <circle r={r + 12} fill={`url(#${uid}-halo)`} className={anime ? 'dhk-halo' : undefined} />}
              <g filter={`url(#${uid}-ombre)`}>
                {pleine ? <Perle uid={`${uid}or`} style="dore" r={r + 1} n={i} /> : <Perle uid={uid} style={style} r={r} n={i} />}
                {!pleine && Array.from({ length: p.faits }, (_, k) => <path key={k} d={cheminPart(k, p.segments, r)} fill={`url(#${uid}or-p)`} />)}
                {!pleine && p.segments > 1 && Array.from({ length: p.segments }, (_, k) => {
                  const b = -Math.PI / 2 + (k * 2 * Math.PI) / p.segments;
                  return <line key={k} x1="0" y1="0" x2={(r * Math.cos(b)).toFixed(2)} y2={(r * Math.sin(b)).toFixed(2)} stroke="#c99a3e" strokeWidth="1.4" opacity=".75" />;
                })}
              </g>
              {active && <circle r={r + 5} fill="none" stroke="#d8a531" strokeWidth="2.4" />}
            </g>
          );
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center" aria-live="polite">
        {onSon && (
          <button type="button" onClick={onSon} aria-pressed={!!son} aria-label={son ? 'Couper le son des perles' : 'Remettre le son des perles'}
            className="pointer-events-auto mb-1 grid place-items-center rounded-full border border-[#e3c48a] bg-white/90 text-[#6b4200] shadow-sm active:scale-95"
            style={{ width: 'max(24px, 8cqw)', height: 'max(24px, 8cqw)' }}>
            {son ? <Volume2 className="h-[55%] w-[55%]" /> : <VolumeX className="h-[55%] w-[55%]" />}
          </button>
        )}
        <AvecFleche onSuivant={onSuivant}>{compteTexte}</AvecFleche>
        {onPlay && <BoutonPlay enMarche={enMarche} onPlay={onPlay} menu={menu} />}
      </div>
    </div>
  );
}

/** Les étoiles dorées de la fin */
function EtoilesDorees() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} className="dhk-etoile absolute text-xl" style={{ left: `${6 + ((i * 37) % 88)}%`, bottom: `${8 + ((i * 23) % 40)}%`, animationDelay: `${(i % 6) * 0.35}s`, color: '#f5c542', textShadow: '0 0 8px rgba(245,197,66,.8)' }}>✦</span>
      ))}
    </div>
  );
}

export function ChoixChapelet({ ouvert, onFermer, valeur, onChoisir }: { ouvert: boolean; onFermer: () => void; valeur: ReglagesChapelet['chapelet']; onChoisir: (c: ReglagesChapelet['chapelet']) => void }) {
  const uid = useId().replace(/:/g, '');
  return (
    <Dialog open={ouvert} onOpenChange={(o) => { if (!o) onFermer(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>🎨 Choisis ton chapelet</DialogTitle>
          <DialogDescription>Gardé sur cet appareil.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {CHAPELETS.map((c) => (
            <button key={c.cle} type="button" onClick={() => { onChoisir(c.cle); onFermer(); }} aria-pressed={valeur === c.cle}
              className={cn('rounded-2xl border-2 p-2 bg-gradient-to-b from-sky-50 to-white text-slate-800 transition active:scale-95',
                valeur === c.cle ? 'border-amber-500 ring-2 ring-amber-300' : 'border-slate-200 hover:border-amber-300')}>
              <ApercuChapelet style={c.cle} uid={`${uid}${c.cle}`} />
              <span className="block text-sm font-bold">{c.titre}{valeur === c.cle ? ' ✓' : ''}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}


export function Chapelet({ etapes, merite, source, degre, divergence, onFini, ambiance, onTerminer, libelleTerminer = '✅ Terminer', choixDhikr, perles, cycle }: {
  etapes: EtapeChapelet[]; merite?: string | null; source?: string | null;
  /** 🕌 27/11 : degré d'authenticité de la source (vide = deviné d'après la source) */
  degre?: string | null; divergence?: string | null;
  /** Appelé à CHAQUE tour terminé, avec le nombre de dhikr du tour */
  onFini?: (nombre: number) => void;
  ambiance: Couleurs;
  /** Bouton de fin (ex. « Geste suivant ») ; absent = seulement « Encore un tour » */
  onTerminer?: () => void;
  libelleTerminer?: string;
  /** 28/11 (Nadia) : un bouton en haut de la colonne de gauche (ex. « Écouter (Al-'Afâsî) ») */
  choixDhikr?: ReactNode;
  /** 04/12 : une perle par dhikr, coupée en parts (au lieu du cercle de 33) */
  perles?: boolean;
  /** 04/12 : la suite des étapes se répète par tours de `cycle` (soir : les 3 sourates, 3 fois) ; cases = les `cycle` premières */
  cycle?: number;
}) {
  const [reglages, setReglages] = useState<ReglagesChapelet>(() => lireReglages());
  const changer = (r: Partial<ReglagesChapelet>) => setReglages((v) => { const n = { ...v, ...r }; ecrireLocal(CLE_REGLAGES, n); return n; });
  const [etat, setEtat] = useState<EtatCompteur>(compteurDepart);
  const etatRef = useRef(etat);
  const [enMarche, setEnMarche] = useState(false);
  // ⏸️ 04/12 (Nadia) : après une pause, ▶ repart LÀ OÙ on s'était arrêté (sans repasser par le menu)
  const [enPause, setEnPause] = useState(false);
  const [passage, setPassage] = useState<string | null>(null);
  const [choix, setChoix] = useState(false);
  // 🎯 04/12 (Nadia) : l'élève peut ne faire QU'UN dhikr de la série (toucher sa case) : le compte s'arrête à sa fin
  const [seul, setSeul] = useState<number | null>(null);
  const seulRef = useRef<number | null>(null);
  seulRef.current = seul;
  const onFiniRef = useRef(onFini);
  onFiniRef.current = onFini;
  const etapesRef = useRef(etapes);
  etapesRef.current = etapes;
  const totalSerie = useMemo(() => etapes.reduce((s, e) => s + Math.max(1, e.nombre), 0), [etapes]);
  const totalTour = seul !== null ? Math.max(1, etapes[seul]?.nombre ?? 1) : totalSerie;

  const sonRef = useRef(reglages.son);
  sonRef.current = reglages.son;
  const compter = useCallback(() => {
    let r = avancer(etatRef.current, etapesRef.current);
    if (r.evt === 'rien') return;
    // Un seul dhikr choisi : sa fin = la fin (on ne passe pas au suivant)
    const sl = seulRef.current;
    if (sl !== null && r.evt === 'etape') r = { etat: { ...r.etat, etape: sl, compte: Math.max(1, etapesRef.current[sl]?.nombre ?? 1), fini: true }, evt: 'fini' };
    etatRef.current = r.etat; setEtat(r.etat);
    // 🔔 28/11 : son doux à chaque perle ; son différent à chaque tour de 11 (et à la fin d'une étape / du dhikr)
    if (sonRef.current) {
      if (r.evt !== 'perle') sonTour();
      else {
        const e = etapesRef.current[r.etat.etape];
        const c = etatCercle(r.etat.compte, Math.max(1, e?.nombre ?? 1));
        // 01/12 : son « repère » à chaque perle dorée (11ᵉ, 22ᵉ, 33ᵉ) et à chaque tour complet
        const repere = c.parTour > REPERE_TOUTES_LES && r.etat.compte % REPERE_TOUTES_LES === 0;
        if ((c.parTour > 1 && r.etat.compte % c.parTour === 0) || repere) sonTour(); else sonPerle();
      }
    }
    if (r.evt === 'fini') {
      vibrer([90, 60, 180]);
      setEnMarche(false); setEnPause(false);
      onFiniRef.current?.(sl !== null ? Math.max(1, etapesRef.current[sl]?.nombre ?? 1) : etapesRef.current.reduce((s, e) => s + Math.max(1, e.nombre), 0));
    } else if (r.evt === 'etape') {
      vibrer([30, 40, 30]);
      const fait = etapesRef.current[r.etat.etape - 1], suite = etapesRef.current[r.etat.etape];
      setPassage(`✓ ${fait?.titre ?? ''} — maintenant : ${suite?.titre ?? ''}`);
    } else vibrer(12);
  }, []);
  const annulerPerle = () => {
    const e = reculer(etatRef.current, etapesRef.current);
    if (e === etatRef.current) return;
    if (seulRef.current !== null && e.etape < seulRef.current) return;
    etatRef.current = e; setEtat(e);
  };
  const depart = (etape: number, tour: number): EtatCompteur => ({ etape, compte: 0, tour, fini: false });
  const encoreUnTour = () => {
    const e = depart(seul ?? 0, etatRef.current.tour + 1);
    etatRef.current = e; setEtat(e);
    if (reglages.mode === 'auto') setEnMarche(true);
  };
  const recommencer = () => { const e = depart(seul ?? 0, 1); etatRef.current = e; setEtat(e); setEnMarche(false); setEnPause(false); couperVoix(); };

  // Le message « ✓ … — maintenant : … » s'efface tout seul
  useEffect(() => { if (!passage) return; const t = setTimeout(() => setPassage(null), 2200); return () => clearTimeout(t); }, [passage]);

  const etapeCourante = etapes[Math.min(etat.etape, etapes.length - 1)];
  const cleEtape = etapeCourante?.cle ?? null;
  const tempsPerle = etapeCourante?.dureeAuto
    ? Math.round(etapeCourante.dureeAuto * (reglages.vitesse === 1 ? 1 : RALENTI_X05))
    : intervalleAuto(reglages.vitesse, cleEtape);
  // 🔊 03/12 puis 04/12 (Nadia) : « faire partir le dhikr avec la prononciation » (ou la RÉCITATION d'Al-'Afâsî pour le Coran) :
  // en automatique, le compte avance À LA FIN de chaque son → toujours synchronisé ; à mon rythme, chaque perle le fait entendre.
  const [avecVoix, setAvecVoix] = useState(false);
  const [menuPlay, setMenuPlay] = useState(false);
  const fermerMenu = useCallback(() => setMenuPlay(false), []);
  useFermerMenuPlay(menuPlay, fermerMenu);
  const sonsCourants = useMemo(() => sonsEtape(etapeCourante), [etapeCourante]);
  const cleSons = sonsCourants.join('|');
  const recitationPossible = etapes.some((e) => e.recitation?.length);
  const voixPossible = etapes.some((e) => sonsEtape(e).length > 0);
  const stopRef = useRef<(() => void) | null>(null);
  const couperVoix = useCallback(() => { stopRef.current?.(); stopRef.current = null; }, []);
  useEffect(() => () => couperVoix(), [couperVoix]);
  const voixGuidee = avecVoix && sonsCourants.length > 0 && reglages.mode === 'auto';
  useEffect(() => {
    if (reglages.mode !== 'auto' || !enMarche || etat.fini || voixGuidee) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') compter(); }, tempsPerle);
    return () => clearInterval(t);
  }, [reglages.mode, enMarche, etat.fini, compter, tempsPerle, voixGuidee]);
  // Le son qui guide : un son → une perle → le suivant (petit silence entre deux, plus long à ×0,5)
  useEffect(() => {
    if (!voixGuidee || !enMarche || etat.fini || !cleSons) return;
    let fini = false;
    let t: number | undefined;
    arreterVoix(); couperVoix();
    const stop = jouerSuite(cleSons.split('|'),
      () => { if (!fini) t = window.setTimeout(() => { if (!fini && document.visibilityState === 'visible') compter(); }, reglages.vitesse === 1 ? 250 : 900); },
      // Hors ligne et jamais écouté : pas de son → on garde le rythme habituel pour cette perle
      () => { if (!fini) t = window.setTimeout(compter, tempsPerle); });
    stopRef.current = stop;
    return () => { fini = true; if (t) window.clearTimeout(t); stop(); };
  }, [voixGuidee, enMarche, etat.fini, etat.compte, etat.etape, cleSons, compter, couperVoix, reglages.vitesse, tempsPerle]);
  // À mon rythme + son : chaque perle touchée le fait entendre
  const compterAuDoigt = useCallback(() => {
    debloquerSonsChapelet();
    if (avecVoix && cleSons && reglages.mode === 'rythme') {
      arreterVoix(); couperVoix();
      stopRef.current = jouerSuite(cleSons.split('|'), () => {}, () => {});
    }
    compter();
  }, [avecVoix, cleSons, reglages.mode, compter, couperVoix]);

  // 🎯 Toucher une case = ne faire que ce dhikr
  const choisirSeul = (i: number) => {
    couperVoix(); setEnMarche(false); setEnPause(false); setMenuPlay(false);
    setSeul(i);
    const e = depart(i, etatRef.current.tour); etatRef.current = e; setEtat(e);
  };
  const toutLaSerie = () => {
    couperVoix(); setEnMarche(false); setEnPause(false); setSeul(null);
    const e = depart(0, etatRef.current.tour); etatRef.current = e; setEtat(e);
  };

  const etape = etapeCourante ?? { titre: '', arabe: '', phonetique: '', sens: '', nombre: 1 };
  const nuit = ambiance.nom === 'nuit';
  const pastille = nuit ? 'bg-white/10 border-white/25' : 'bg-white/80 border-white';
  const nomChapelet = CHAPELETS.find((c) => c.cle === reglages.chapelet)?.titre ?? '';

  // 📿 Perles coupées (04/12) et compteur du centre
  const perlesEtapes = perles ? perlesParEtape(etapes.map((e) => e.nombre), etat.etape, etat.compte, etat.fini, cycle) : undefined;
  const tousUneFois = etapes.every((e) => Math.max(1, e.nombre) === 1);
  const compteTexte = perlesEtapes ? (
    <p className="font-black tabular-nums leading-none text-[#2b1630]">
      {cycle ? (
        <><span className="dhk-num">{perlesEtapes.filter((p) => p.faits >= p.segments).length}</span><span className="dhk-sur text-[#8a5300]"> /{perlesEtapes.length}</span><span className="block text-[11px] font-bold text-[#8a5300]">tours</span></>
      ) : tousUneFois ? (
        <><span className="dhk-num">{etat.fini ? etapes.length : etat.etape}</span><span className="dhk-sur text-[#8a5300]"> /{etapes.length}</span></>
      ) : (
        <><span className="dhk-num">{etat.compte}</span><span className="dhk-sur text-[#8a5300]"> /{Math.max(1, etape.nombre)}</span></>
      )}
    </p>
  ) : undefined;

  // Les cases (Dhikr du jour : 4 ; 3 sourates ; 2 versets…) : en cours = BLANCHE qui clignote doucement, faite = VERTE
  const tuiles = cycle ? etapes.slice(0, cycle) : etapes;
  const etatTuile = (i: number): 'faite' | 'encours' | 'attente' => {
    if (cycle) { const j = etat.etape % cycle; return etat.fini || i < j ? 'faite' : i === j ? 'encours' : 'attente'; }
    if (seul !== null) return i !== seul ? 'attente' : etat.fini ? 'faite' : 'encours';
    if (etat.fini) return i <= etat.etape ? 'faite' : 'attente';
    return i < etat.etape ? 'faite' : i === etat.etape ? 'encours' : 'attente';
  };
  const tourCycle = cycle ? Math.min(Math.floor(etat.etape / cycle) + 1, Math.ceil(etapes.length / cycle)) : 0;

  return (
    <div className="space-y-2" style={{ color: ambiance.texte }}>
      {tuiles.length > 1 && (
        <div className="space-y-1">
          <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tuiles.length}, minmax(0, 1fr))` }} aria-label="Les dhikr de la série">
            {tuiles.map((e, i) => {
              const et = etatTuile(i);
              return (
                <li key={i} className="min-w-0">
                  <button type="button" disabled={!!cycle} onClick={() => choisirSeul(i)} aria-pressed={seul === i}
                    aria-label={cycle ? e.titre : `Ne faire que : ${e.titre}`}
                    className={cn('w-full h-full rounded-xl px-1 py-1.5 text-center border-2 text-[11px] sm:text-xs font-bold leading-tight [overflow-wrap:anywhere] transition',
                      et === 'faite' ? 'bg-emerald-500 border-emerald-600 text-white'
                        : et === 'encours' ? 'dhk-clignote bg-[#fff0c2] border-[#e3b341] text-[#5a3d00]'
                        : nuit ? 'bg-white/5 border-white/15 text-white/70' : 'bg-white/45 border-white text-slate-600',
                      !cycle && 'active:scale-95')}>
                    <span className="block text-[10px] opacity-80">{et === 'faite' ? '✓' : `${i + 1}`} · {cycle ? '1' : e.nombre}</span>{e.titre}
                  </button>
                </li>
              );
            })}
          </ol>
          {cycle ? (
            <p className="text-center text-xs font-bold">🔁 Tour {tourCycle} sur {Math.ceil(etapes.length / cycle)}</p>
          ) : seul !== null ? (
            <div className="flex justify-center">
              <button type="button" onClick={toutLaSerie} className={cn('rounded-full border px-3 py-1 text-xs font-bold', pastille, nuit ? 'text-white' : 'text-slate-800')}>📿 Toute la série</button>
            </div>
          ) : etat.etape === 0 && etat.compte === 0 && !etat.fini ? (
            <p className="text-center text-[11px] font-semibold opacity-80">👆 Touche un dhikr pour ne faire que lui</p>
          ) : null}
        </div>
      )}

      {/* 03/12 (Nadia : « simplifier ») : le texte à dire À GAUCHE du chapelet (on a l'œil sur les deux en même temps) ;
          sous le chapelet : 🎨 (palette seule), ×0,5 / ×1, Prononciation, la main ; plus de bouton « Commencer » (le ▶ est
          dans le chapelet) ; « À mon rythme / Automatique » n'apparaît qu'après un appui sur ▶ (menu JUSTE SOUS le ▶, 04/12). */}
      {choixDhikr && <div className="max-w-sm">{choixDhikr}</div>}
      {passage && <p className="dhk-apparait mx-auto w-fit rounded-full bg-amber-400 text-amber-950 px-3 py-1 text-xs sm:text-sm font-extrabold text-center [overflow-wrap:anywhere]">{passage}</p>}
      <div className="grid grid-cols-2 gap-x-2 gap-y-2 sm:gap-x-4 items-start lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Le texte à dire (04/12, choix 1 de Nadia) : arabe + phonétique, badge du hadith, « En savoir plus » → À dire / Sens / Mérite */}
        <div className="min-w-0 self-start space-y-1.5">
          {/* 🔊 04/12 (Nadia) : « Prononciation » AU-DESSUS du texte à dire (avant : sous le chapelet) */}
          <div className="flex justify-center"><BoutonRecitationDhikr cle={etape.cle} arabe={etape.arabe} /></div>
          <TexteADire arabe={etape.arabe} phonetique={etape.phonetique} sens={etape.sens} merite={merite} source={source} degre={degre} divergence={divergence}
            couleurOr={ambiance.or} compact />
        </div>

        {/* Le chapelet et, dessous, ses réglages */}
        <div className="relative min-w-0 flex flex-col items-center gap-2">
          <CercleChapelet compte={etat.compte} nombre={etape.nombre} style={reglages.chapelet} tourComplet={etat.tour}
            perlesEtapes={perlesEtapes} compteTexte={compteTexte}
            onToucher={!etat.fini && reglages.mode === 'rythme' ? compterAuDoigt : undefined}
            son={reglages.son} onSon={() => changer({ son: !reglages.son })}
            enMarche={reglages.mode === 'auto' && enMarche}
            menu={menuPlay && !etat.fini ? (
              <MenuPlay mode={reglages.mode} nuit={nuit}
                onChoisir={(m) => { debloquerSonsChapelet(); debloquerLecteur(); changer({ mode: m }); setEnMarche(m === 'auto'); setEnPause(false); setMenuPlay(false); if (m === 'rythme') couperVoix(); }}
                avecSon={avecVoix} onAvecSon={(v) => { setAvecVoix(v); if (!v) couperVoix(); }}
                libelleSon={voixPossible ? (recitationPossible ? "🔊 Avec la récitation (Al-'Afâsî)" : '🔊 Avec la prononciation') : null} />
            ) : null}
            onSuivant={!etat.fini && reglages.mode === 'rythme' ? compterAuDoigt : undefined}
            onPlay={etat.fini ? undefined : () => {
              debloquerSonsChapelet(); debloquerLecteur();
              // ▶ au milieu du chapelet : en marche → pause ; en pause → ça repart là où on s'était arrêté (04/12) ;
              // sinon (03/12, Nadia) le petit menu déroulant pour CHOISIR
              if (reglages.mode === 'auto' && enMarche) { setEnMarche(false); setEnPause(true); couperVoix(); }
              else if (enPause && reglages.mode === 'auto') { setEnPause(false); setEnMarche(true); }
              else setMenuPlay((o) => !o);
            }} />
          {etat.fini && <EtoilesDorees />}
          <div className="flex flex-nowrap items-center justify-center gap-1">
            <button type="button" onClick={() => setChoix(true)} aria-label={`Mon chapelet : ${nomChapelet} (changer)`} title={`Mon chapelet : ${nomChapelet}`}
              className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-full border text-base', pastille)}>🎨</button>
            {([0.5, 1] as const).map((v) => (
              <button key={v} type="button" onClick={() => changer({ vitesse: v })} aria-pressed={reglages.vitesse === v} aria-label={`Vitesse ×${v === 0.5 ? '0,5' : '1'}`}
                className={cn('shrink-0 rounded-full border-2 px-2 py-0.5 text-sm font-bold', reglages.vitesse === v ? 'border-amber-400 bg-amber-100 text-amber-950' : cn(pastille, nuit ? 'text-white' : 'text-slate-700'))}>
                ×{v === 0.5 ? '0,5' : '1'}
              </button>
            ))}
            {/* ✋ 04/12 (Nadia) : la main, 2 fois plus petite, à droite de « ×1 » (seulement pour 33 fois ou plus, 02/12) */}
            {etapes.some((e) => e.nombre >= 33) && <BoutonMainDhikr />}
          </div>
          {/* ↺ 04/12 (Nadia) : « Recommencer » juste sous 🎨 ×0,5 ×1, dès que le compte a commencé */}
          {(etat.compte > 0 || etat.etape > (seul ?? 0) || etat.fini || etat.tour > 1) && (
            <button type="button" onClick={recommencer} className={cn('inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-bold', pastille, nuit ? 'text-white' : 'text-slate-800')}>
              <RotateCcw className="h-3.5 w-3.5" /> Recommencer
            </button>
          )}
        </div>
      </div>

      {/* Sous les deux colonnes : compter au doigt, la fin, une perle en arrière / recommencer */}
      {etat.fini ? (
        <div className={cn('dhk-apparait relative overflow-hidden rounded-3xl border-2 p-3 sm:p-4 text-center space-y-2 sm:space-y-3', pastille)} style={{ borderColor: '#e3b341' }}>
          <EtoilesDorees />
          <p className="relative text-lg sm:text-2xl font-black">Qu'Allah accepte ton dhikr 🤲</p>
          <p className="relative text-sm" style={{ color: ambiance.doux }}>{totalTour} dhikr ce tour-ci</p>
          <div className="relative flex flex-wrap justify-center gap-2">
            <button type="button" onClick={encoreUnTour} className="rounded-full border-2 border-amber-400 bg-white text-slate-900 px-4 py-2 font-bold shadow-sm active:scale-95">🔁 Encore un tour</button>
            {seul !== null && <button type="button" onClick={toutLaSerie} className="rounded-full border-2 border-amber-400 bg-white text-slate-900 px-4 py-2 font-bold shadow-sm active:scale-95">📿 Toute la série</button>}
            {onTerminer && <button type="button" onClick={onTerminer} className="rounded-full bg-amber-500 hover:bg-amber-600 text-amber-950 px-4 py-2 font-extrabold shadow active:scale-95">{libelleTerminer}</button>}
          </div>
        </div>
      ) : reglages.mode === 'rythme' && (
        <button type="button" onClick={compterAuDoigt}
          className="mx-auto block w-full max-w-sm rounded-full bg-gradient-to-b from-[#f9dc85] via-[#ecb948] to-[#d29a2a] text-[#3d2500] px-2 py-3 sm:py-4 text-base sm:text-lg font-black whitespace-nowrap shadow-[0_4px_14px_rgba(185,131,31,.45)] ring-2 ring-white/80 active:scale-[0.98] transition-transform">
          👆 Touchez pour compter
        </button>
      )}
      {!etat.fini && (etat.compte > 0 || etat.etape > (seul ?? 0)) && (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          <button type="button" onClick={annulerPerle} className={cn('inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-bold', pastille, nuit ? 'text-white' : 'text-slate-800')}>
            <Undo2 className="h-3.5 w-3.5" /> Une perle en arrière
          </button>
        </div>
      )}
      <ChoixChapelet ouvert={choix} onFermer={() => setChoix(false)} valeur={reglages.chapelet} onChoisir={(c) => changer({ chapelet: c })} />
    </div>
  );
}
