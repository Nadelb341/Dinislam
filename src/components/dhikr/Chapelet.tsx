import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { PastilleSource } from '@/components/shared/DegreAuthenticite';
import { sonPerle, sonTour } from '@/lib/sonsChapelet';
import { BoutonRecitationDhikr, cleVoixDhikr } from './BoutonRecitationDhikr';
import { arreterVoix } from '@/lib/voixFabriquees';
import { BoutonMainDhikr } from './BoutonMainDhikr';
import {
  avancer, CHAPELETS, CLE_REGLAGES, compteurDepart, ecrireLocal, estPerleRepere, etatCercle, intervalleAuto, lireReglages, REPERE_TOUTES_LES, reculer,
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
  cle?: string | null }

// ─── Le chapelet en CERCLE (Nadia, 27/11, 2ᵉ demande, d'après sa capture) ───
// 01/12 (Nadia) : 33 perles en cercle autour du compteur (avant : 11) ; la 11ᵉ, la 22ᵉ et la 33ᵉ sont DORÉES (repères) ;
// la perle à compter est dorée avec un halo. Plus de « Tour : 1 / 3 » (inutile avec 33 perles). 100 = le cercle refait 4 fois.
// Moins de 33 (ex. 3 fois) : autant de perles que de fois.
const sansAnimation = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const vibrer = (m: number | number[]) => { try { navigator.vibrate?.(m); } catch { /* pas de vibration (iPhone) */ } };

/** Le cercle de perles dessiné, avec le compteur au centre ; toucher le cercle = une perle de plus */
export function CercleChapelet({ compte, nombre, style, onToucher, tourComplet = 1, son, onSon, enMarche, onPlay }: {
  compte: number; nombre: number; style: ReglagesChapelet['chapelet']; onToucher?: () => void;
  /** « Encore un tour » : 2, 3… (affiché discrètement) */
  tourComplet?: number;
  /** 🔊 28/11 : bouton haut-parleur au-dessus du compte (son des perles allumé / coupé) */
  son?: boolean; onSon?: () => void;
  /** ▶ 28/11 : bouton lecture sous « Tour » (lance / met en pause le mode automatique) */
  enMarche?: boolean; onPlay?: () => void;
}) {
  const uid = useId().replace(/:/g, '');
  const c = etatCercle(compte, nombre);
  const R = c.parTour === 1 ? 0 : 108;                 // rayon du cercle des perles
  const r = c.parTour <= 4 ? 24 : c.parTour <= 11 ? 20 : c.parTour <= 20 ? 13 : 9; // rayon d'une perle (33 perles : 9)
  const anime = !sansAnimation();
  const perles = Array.from({ length: c.parTour }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / c.parTour;
    return { i, x: 150 + R * Math.cos(a), y: (c.parTour === 1 ? 46 : 150) + R * Math.sin(a) };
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
        <circle cx="150" cy="150" r={c.parTour > 1 ? R - r - 12 : 70} fill={`url(#${uid}-centre)`} stroke="#e8c98a" strokeWidth="1.5" />
        {perles.map((p) => {
          // 03/12 (Nadia) : un dhikr à dire UNE seule fois = une perle BLANCHE qui devient dorée une fois dit
          const unique = c.parTour === 1;
          const aCompter = !unique && !c.fini && p.i === c.position;
          const passee = c.fini || p.i < c.position;
          const inutile = p.i >= c.utiles;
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
        <p className="font-black tabular-nums leading-none text-[#2b1630]">
          <span className={nombre >= 100 ? 'dhk-num-long' : 'dhk-num'}>{compte}</span><span className="dhk-sur text-[#8a5300]"> /{nombre}</span>
        </p>
        {tourComplet > 1 && <p className="dhk-fois mt-1 font-bold text-[#5b3a52]">🔁 {tourComplet}ᵉ fois</p>}
        {onPlay && (
          <button type="button" onClick={onPlay} aria-label={enMarche ? 'Mettre en pause' : 'Lancer le chapelet automatique'}
            className="pointer-events-auto mt-1 grid place-items-center rounded-full bg-gradient-to-b from-[#ffc164] to-[#e2861f] text-[#3d1f00] shadow-[0_2px_8px_rgba(205,120,20,.45)] ring-2 ring-white/80 active:scale-95"
            style={{ width: 'max(26px, 10cqw)', height: 'max(26px, 10cqw)' }}>
            {enMarche ? <Pause className="h-[50%] w-[50%]" /> : <Play className="h-[50%] w-[50%] translate-x-[6%]" />}
          </button>
        )}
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


export function Chapelet({ etapes, merite, source, degre, divergence, onFini, ambiance, onTerminer, libelleTerminer = '✅ Terminer', choixDhikr }: {
  etapes: EtapeChapelet[]; merite?: string | null; source?: string | null;
  /** 🕌 27/11 : degré d'authenticité de la source (vide = deviné d'après la source) */
  degre?: string | null; divergence?: string | null;
  /** Appelé à CHAQUE tour terminé, avec le nombre de dhikr du tour */
  onFini?: (nombre: number) => void;
  ambiance: Couleurs;
  /** Bouton de fin (ex. « Geste suivant ») ; absent = seulement « Encore un tour » */
  onTerminer?: () => void;
  libelleTerminer?: string;
  /** 28/11 (Nadia) : le bouton « Tous les dhikrs » (menu déroulant), en haut de la colonne de gauche */
  choixDhikr?: ReactNode;
}) {
  const [reglages, setReglages] = useState<ReglagesChapelet>(() => lireReglages());
  const changer = (r: Partial<ReglagesChapelet>) => setReglages((v) => { const n = { ...v, ...r }; ecrireLocal(CLE_REGLAGES, n); return n; });
  const [etat, setEtat] = useState<EtatCompteur>(compteurDepart);
  const etatRef = useRef(etat);
  const [enMarche, setEnMarche] = useState(false);
  const [passage, setPassage] = useState<string | null>(null);
  const [choix, setChoix] = useState(false);
  const onFiniRef = useRef(onFini);
  onFiniRef.current = onFini;
  const etapesRef = useRef(etapes);
  etapesRef.current = etapes;
  const totalTour = useMemo(() => etapes.reduce((s, e) => s + Math.max(1, e.nombre), 0), [etapes]);

  const sonRef = useRef(reglages.son);
  sonRef.current = reglages.son;
  const compter = useCallback(() => {
    const r = avancer(etatRef.current, etapesRef.current);
    if (r.evt === 'rien') return;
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
      setEnMarche(false);
      onFiniRef.current?.(etapesRef.current.reduce((s, e) => s + Math.max(1, e.nombre), 0));
    } else if (r.evt === 'etape') {
      vibrer([30, 40, 30]);
      const fait = etapesRef.current[r.etat.etape - 1], suite = etapesRef.current[r.etat.etape];
      setPassage(`✓ ${fait?.titre ?? ''} — maintenant : ${suite?.titre ?? ''}`);
    } else vibrer(12);
  }, []);
  const annulerPerle = () => {
    const e = reculer(etatRef.current, etapesRef.current);
    if (e === etatRef.current) return;
    etatRef.current = e; setEtat(e);
  };
  const encoreUnTour = () => {
    const e = { etape: 0, compte: 0, tour: etatRef.current.tour + 1, fini: false };
    etatRef.current = e; setEtat(e);
    if (reglages.mode === 'auto') setEnMarche(true);
  };
  const recommencer = () => { const e = compteurDepart(); etatRef.current = e; setEtat(e); setEnMarche(false); };

  // Le message « ✓ … — maintenant : … » s'efface tout seul
  useEffect(() => { if (!passage) return; const t = setTimeout(() => setPassage(null), 2200); return () => clearTimeout(t); }, [passage]);

  // ▶️ Mode automatique : une perle toutes les 1,6 s (×1) ou 3,2 s (×0,5) — 15 s / 30 s pour le tahlil ×100 ;
  // s'arrête si l'appli passe en arrière-plan
  const cleEtape = etapes[Math.min(etat.etape, etapes.length - 1)]?.cle ?? null;
  // 🔊 03/12 (Nadia) : « faire partir le dhikr avec la prononciation » : en automatique, la voix dit le dhikr et le compte avance
  // À LA FIN de chaque prononciation (toujours synchronisé : de 1,4 s pour Al-hamdou lillâh à 22 s pour un long texte) ;
  // à mon rythme, chaque perle touchée fait entendre la prononciation. Seulement si ce dhikr a sa voix (jamais le Coran).
  const [avecVoix, setAvecVoix] = useState(false);
  const [menuPlay, setMenuPlay] = useState(false);
  const etapeCourante = etapes[Math.min(etat.etape, etapes.length - 1)];
  const voixEtape = etapeCourante ? cleVoixDhikr(etapeCourante.cle, etapeCourante.arabe) : null;
  const voixPossible = etapes.some((e) => cleVoixDhikr(e.cle, e.arabe));
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const couperVoix = useCallback(() => { try { audioRef.current?.pause(); } catch { /* rien */ } audioRef.current = null; }, []);
  useEffect(() => () => couperVoix(), [couperVoix]);
  const voixGuidee = avecVoix && !!voixEtape && reglages.mode === 'auto';
  useEffect(() => {
    if (reglages.mode !== 'auto' || !enMarche || etat.fini || voixGuidee) return;
    const t = setInterval(() => { if (document.visibilityState === 'visible') compter(); }, intervalleAuto(reglages.vitesse, cleEtape));
    return () => clearInterval(t);
  }, [reglages.mode, reglages.vitesse, enMarche, etat.fini, compter, cleEtape, voixGuidee]);
  // La voix qui guide : une prononciation → une perle → la suivante (petit silence entre deux, plus long à ×0,5)
  useEffect(() => {
    if (!voixGuidee || !enMarche || etat.fini || !voixEtape) return;
    let fini = false;
    let t: number | undefined;
    arreterVoix(); couperVoix();
    const a = new Audio(`/sons/voix/dhikr/${voixEtape}.m4a`);
    audioRef.current = a;
    const suite = () => { if (fini) return; t = window.setTimeout(() => { if (!fini && document.visibilityState === 'visible') compter(); }, reglages.vitesse === 1 ? 250 : 900); };
    a.addEventListener('ended', suite, { once: true });
    // Hors ligne et jamais écoutée : pas de voix → on garde le rythme habituel pour cette perle
    a.addEventListener('error', () => { if (!fini) t = window.setTimeout(compter, intervalleAuto(reglages.vitesse, cleEtape)); }, { once: true });
    void a.play().catch(() => { if (!fini) t = window.setTimeout(compter, intervalleAuto(reglages.vitesse, cleEtape)); });
    return () => { fini = true; if (t) window.clearTimeout(t); try { a.pause(); } catch { /* rien */ } };
  }, [voixGuidee, enMarche, etat.fini, etat.compte, etat.etape, voixEtape, compter, couperVoix, reglages.vitesse, cleEtape]);
  // À mon rythme + voix : chaque perle touchée fait entendre la prononciation
  const compterAuDoigt = useCallback(() => {
    if (avecVoix && voixEtape && reglages.mode === 'rythme') {
      arreterVoix(); couperVoix();
      const a = new Audio(`/sons/voix/dhikr/${voixEtape}.m4a`); audioRef.current = a; void a.play().catch(() => {});
    }
    compter();
  }, [avecVoix, voixEtape, reglages.mode, compter, couperVoix]);

  const etape = etapes[Math.min(etat.etape, etapes.length - 1)] ?? { titre: '', arabe: '', phonetique: '', sens: '', nombre: 1 };
  const nuit = ambiance.nom === 'nuit';
  const pastille = nuit ? 'bg-white/10 border-white/25' : 'bg-white/80 border-white';
  const nomChapelet = CHAPELETS.find((c) => c.cle === reglages.chapelet)?.titre ?? '';

  return (
    <div className="space-y-2" style={{ color: ambiance.texte }}>
      {/* Barre des étapes (après la prière : 4 étapes ; soir : 3) */}
      {etapes.length > 1 && (
        <ol className="grid gap-1" style={{ gridTemplateColumns: `repeat(${etapes.length}, minmax(0, 1fr))` }} aria-label="Les étapes">
          {etapes.map((e, i) => {
            const faite = i < etat.etape || (etat.fini && i === etat.etape);
            const enCours = i === etat.etape && !etat.fini;
            return (
              <li key={i} className={cn('rounded-xl px-1 py-1.5 text-center border text-[11px] sm:text-xs font-bold leading-tight [overflow-wrap:anywhere]',
                faite ? 'bg-amber-400 border-amber-500 text-amber-950' : enCours ? (nuit ? 'bg-white/20 border-amber-300 text-white' : 'bg-white border-amber-400 text-slate-900') : (nuit ? 'bg-white/5 border-white/15 text-white/70' : 'bg-white/50 border-white text-slate-600'))}>
                <span className="block text-[10px] opacity-80">{faite ? '✓' : `${i + 1}`} · {e.nombre}</span>{e.titre}
              </li>
            );
          })}
        </ol>
      )}

      {/* 03/12 (Nadia : « simplifier ») : le texte à dire À GAUCHE du chapelet (on a l'œil sur les deux en même temps) ;
          sous le chapelet : 🎨 (palette seule), ×0,5 / ×1, Prononciation, la main ; plus de bouton « Commencer » (le ▶ est
          dans le chapelet) ; « À mon rythme / Automatique » n'apparaît qu'après un appui sur ▶. */}
      {choixDhikr && <div className="max-w-sm">{choixDhikr}</div>}
      {passage && <p className="dhk-apparait mx-auto w-fit rounded-full bg-amber-400 text-amber-950 px-3 py-1 text-xs sm:text-sm font-extrabold text-center [overflow-wrap:anywhere]">{passage}</p>}
      <div className="grid grid-cols-2 gap-x-2 gap-y-2 sm:gap-x-4 items-start lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Le texte à dire : encadré BEIGE CLAIR (28/11 soir) — l'arabe, la phonétique, le sens, puis le mérite et sa source */}
        <div className="min-w-0 self-start rounded-2xl border border-[#e3cfa6] bg-[#f6ecd9] px-2.5 py-2 shadow-sm text-center leading-tight space-y-1">
          <p dir="rtl" lang="ar" className={cn('font-arabic leading-[1.6] font-bold [overflow-wrap:anywhere]', etape.arabe.length > 90 ? 'text-lg sm:text-2xl' : 'text-xl sm:text-3xl')} style={{ color: ambiance.or }}>
            {etape.arabe}
          </p>
          <p className="italic text-sm sm:text-lg font-black [overflow-wrap:anywhere]">{etape.phonetique}</p>
          <p className="text-xs sm:text-sm font-bold [overflow-wrap:anywhere]" style={{ color: ambiance.texte }}>{etape.sens}</p>
          {merite && (
            <p className="border-t border-[#e3cfa6] pt-1.5 text-[11px] sm:text-sm font-bold leading-snug [overflow-wrap:anywhere]" style={{ color: ambiance.texte }}>
              ✨ {merite}{source && <span className="font-bold"> — {source}</span>}
              {source && <PastilleSource source={source} degre={degre} divergence={divergence} compact className="ml-1" />}
            </p>
          )}
        </div>

        {/* Le chapelet et, dessous, ses réglages */}
        <div className="relative min-w-0 flex flex-col items-center gap-2">
          <CercleChapelet compte={etat.compte} nombre={etape.nombre} style={reglages.chapelet} tourComplet={etat.tour}
            onToucher={!etat.fini && reglages.mode === 'rythme' ? compterAuDoigt : undefined}
            son={reglages.son} onSon={() => changer({ son: !reglages.son })}
            enMarche={reglages.mode === 'auto' && enMarche}
            onPlay={etat.fini ? undefined : () => {
              // ▶ au milieu du chapelet : en marche → pause ; sinon (03/12, Nadia) un petit menu déroulant pour CHOISIR
              // « À mon rythme » ou « Automatique », avec en dessous « 🔊 avec la prononciation »
              if (reglages.mode === 'auto' && enMarche) { setEnMarche(false); couperVoix(); }
              else setMenuPlay((o) => !o);
            }} />
          {etat.fini && <EtoilesDorees />}
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button type="button" onClick={() => setChoix(true)} aria-label={`Mon chapelet : ${nomChapelet} (changer)`} title={`Mon chapelet : ${nomChapelet}`}
              className={cn('grid h-8 w-10 place-items-center rounded-full border text-lg', pastille)}>🎨</button>
            {([0.5, 1] as const).map((v) => (
              <button key={v} type="button" onClick={() => changer({ vitesse: v })} aria-pressed={reglages.vitesse === v} aria-label={`Vitesse ×${v === 0.5 ? '0,5' : '1'}`}
                className={cn('rounded-full border-2 px-2.5 py-0.5 text-sm font-bold', reglages.vitesse === v ? 'border-amber-400 bg-amber-100 text-amber-950' : cn(pastille, nuit ? 'text-white' : 'text-slate-700'))}>
                ×{v === 0.5 ? '0,5' : '1'}
              </button>
            ))}
          </div>
          {/* ▼ Le menu du ▶ (Nadia, 03/12) : choisir sa façon de compter, et la voix si on ne connaît pas encore les mots */}
          {menuPlay && !etat.fini && (
            <div role="dialog" aria-label="Comment veux-tu compter ?" className={cn('dhk-apparait w-full max-w-[15rem] rounded-[1.2rem] border-2 border-amber-300 p-1.5 space-y-1 shadow-lg', nuit ? 'bg-[#1d2a66]/95 text-white' : 'bg-white/95 text-slate-800')}>
              <p className="text-center text-xs font-extrabold">Comment veux-tu compter ?</p>
              {([['rythme', '👆 À mon rythme'], ['auto', '▶️ Automatique']] as const).map(([m, l]) => (
                <button key={m} type="button" aria-pressed={reglages.mode === m}
                  onClick={() => { changer({ mode: m }); setEnMarche(m === 'auto'); setMenuPlay(false); if (m === 'rythme') couperVoix(); }}
                  className={cn('block w-full rounded-full px-2 py-1.5 text-sm font-extrabold transition active:scale-95',
                    reglages.mode === m ? 'bg-amber-400 text-amber-950 shadow' : 'bg-amber-50 text-amber-950')}>
                  {l}
                </button>
              ))}
              {voixPossible && (
                <label className="flex items-center justify-center gap-1.5 rounded-full px-2 py-1 text-xs font-bold cursor-pointer">
                  <input type="checkbox" checked={avecVoix} onChange={(e) => { setAvecVoix(e.target.checked); if (!e.target.checked) couperVoix(); }} className="h-4 w-4 accent-amber-500" />
                  🔊 Avec la prononciation
                </label>
              )}
            </div>
          )}
          {/* 🔊 Prononciation (28/11, ex-« Récitation ») et ✋ la main (seulement pour 33 fois ou plus, 02/12) */}
          <div className="flex w-full flex-wrap items-center justify-center gap-2">
            <BoutonRecitationDhikr cle={etape.cle} arabe={etape.arabe} />
            {etapes.some((e) => e.nombre >= 33) && <BoutonMainDhikr />}
          </div>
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
            {onTerminer && <button type="button" onClick={onTerminer} className="rounded-full bg-amber-500 hover:bg-amber-600 text-amber-950 px-4 py-2 font-extrabold shadow active:scale-95">{libelleTerminer}</button>}
          </div>
        </div>
      ) : reglages.mode === 'rythme' && (
        <button type="button" onClick={compterAuDoigt}
          className="mx-auto block w-full max-w-sm rounded-full bg-gradient-to-b from-[#f9dc85] via-[#ecb948] to-[#d29a2a] text-[#3d2500] px-2 py-3 sm:py-4 text-base sm:text-lg font-black whitespace-nowrap shadow-[0_4px_14px_rgba(185,131,31,.45)] ring-2 ring-white/80 active:scale-[0.98] transition-transform">
          👆 Touchez pour compter
        </button>
      )}
      {(!etat.fini && (etat.compte > 0 || etat.etape > 0)) || etat.tour > 1 ? (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
          {!etat.fini && (etat.compte > 0 || etat.etape > 0) && (
            <button type="button" onClick={annulerPerle} className={cn('inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-bold', pastille, nuit ? 'text-white' : 'text-slate-800')}>
              <Undo2 className="h-3.5 w-3.5" /> Une perle en arrière
            </button>
          )}
          <button type="button" onClick={recommencer} className={cn('inline-flex items-center gap-1 rounded-full border px-3 py-1.5 font-bold', pastille, nuit ? 'text-white' : 'text-slate-800')}>
            <RotateCcw className="h-3.5 w-3.5" /> Recommencer
          </button>
        </div>
      ) : null}
      <ChoixChapelet ouvert={choix} onFermer={() => setChoix(false)} valeur={reglages.chapelet} onChoisir={(c) => changer({ chapelet: c })} />
    </div>
  );
}
