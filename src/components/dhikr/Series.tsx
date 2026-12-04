import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Pause, Pencil, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { prochainGeste } from '@/lib/dhikr';
import { noterDhikr, useAvancee } from '@/hooks/useDhikr';
import { useConfetti } from '@/hooks/useConfetti';
import type { DhikrGeste } from '@/data/dhikrContenu';
import { BoutonPlay, Chapelet, MenuPlay, useFermerMenuPlay } from './Chapelet';
import { PastilleSource } from '@/components/shared/DegreAuthenticite';
import { BoutonRecitation, RappelIstiadha, RECITATIONS } from './BoutonRecitation';
import { BoutonRecitationDhikr, cleVoixDhikr } from './BoutonRecitationDhikr';
import { arreterVoix } from '@/lib/voixFabriquees';
import { urlVerset, urlVoix } from '@/lib/lectureSuite';
import { dureeMinuterie, gesteEnEtapes } from '@/lib/gestesSeries';
import { sonTour } from '@/lib/sonsChapelet';
import type { Couleurs } from './Ambiance';
import { STATUTS } from './EditeurDhikr';

/** Arabe doré, phonétique en italique, sens (même présentation partout) */
export function TexteDhikr({ arabe, phonetique, sens, ambiance, grand }: { arabe?: string | null; phonetique?: string | null; sens?: string | null; ambiance: Couleurs; grand?: boolean }) {
  const lignes = (t: string) => t.split('\n').filter(Boolean);
  return (
    <div className="space-y-2 text-center">
      {arabe && lignes(arabe).map((l, i) => (
        <p key={i} dir="rtl" lang="ar" className={cn('font-arabic font-bold leading-[2] [overflow-wrap:anywhere]', grand && arabe.length < 140 ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl')}
          style={{ color: ambiance.or, textShadow: ambiance.nom === 'nuit' ? '0 0 12px rgba(245,210,122,.3)' : '0 1px 0 rgba(255,255,255,.7)' }}>{l}</p>
      ))}
      {phonetique && lignes(phonetique).map((l, i) => <p key={i} className="italic font-semibold [overflow-wrap:anywhere]">{l}</p>)}
      {sens && <p className="text-sm [overflow-wrap:anywhere]" style={{ color: ambiance.doux }}>{sens}</p>}
    </div>
  );
}

export const BadgeStatut = ({ g }: { g: { statut: string; visible: boolean } }) => (
  <>
    {!g.visible && <span className="rounded-full bg-slate-700 text-white px-2 py-0.5 text-[10px] font-bold whitespace-nowrap">🙈 Caché aux élèves</span>}
    {g.statut !== 'ok' && <span className="rounded-full bg-amber-200 text-amber-950 px-2 py-0.5 text-[10px] font-bold [overflow-wrap:anywhere]">{STATUTS[g.statut] ?? g.statut}</span>}
  </>
);

/**
 * Le cercle doré : une perle par geste, qui s'allume quand le geste est fait.
 * 01/12 (Nadia) : un bouton ▶ au centre (comme sur la page Dhikr) lance la perle qui se remplit du geste en cours.
 */
function CercleDore({ ids, faits, courant, onChoisir, nuit, onPlay, enMarche, centre, grand }: {
  ids: string[]; faits: string[]; courant: number; onChoisir: (i: number) => void; nuit: boolean;
  onPlay?: () => void; enMarche?: boolean;
  /** 04/12 (Nadia) : la perle du geste (minuteur + ▶ + décompte) DANS le petit chapelet, à la place de « 1/5 gestes » */
  centre?: ReactNode;
  grand?: boolean;
}) {
  const n = ids.length;
  return (
    <div className={cn('relative shrink-0', grand ? 'w-36 h-36 sm:w-44 sm:h-44' : 'w-28 h-28 sm:w-32 sm:h-32')}>
      <svg viewBox="0 0 140 140" className="absolute inset-0 w-full h-full" role="group" aria-label={`${faits.length} gestes faits sur ${n}`}>
        <defs><radialGradient id="dhk-point"><stop offset="0" stopColor="#fff6cf" /><stop offset=".6" stopColor="#f5c542" /><stop offset="1" stopColor="#b8860b" /></radialGradient></defs>
        <circle cx="70" cy="70" r="52" fill="none" stroke="#e3b341" strokeWidth="3" opacity=".85" />
        <circle cx="70" cy="70" r="44" fill={nuit ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.55)'} />
        {ids.map((id, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          const x = 70 + 52 * Math.cos(a), y = 70 + 52 * Math.sin(a);
          const fait = faits.includes(id);
          return (
            <g key={id} onClick={() => onChoisir(i)} className="cursor-pointer" role="button" aria-label={`Geste ${i + 1}${fait ? ', fait' : ''}`}>
              {fait && <circle cx={x} cy={y} r="13" fill="#f5c542" opacity=".35" />}
              <circle cx={x} cy={y} r={i === courant ? 10 : 8} fill={fait ? 'url(#dhk-point)' : nuit ? '#1d2a66' : '#fff'} stroke="#c9961f" strokeWidth={i === courant ? 3 : 2} />
              <text x={x} y={y + 3.5} textAnchor="middle" fontSize="9" fontWeight="800" fill={fait ? '#5a3d00' : nuit ? '#f5d27a' : '#8a6200'}>{fait ? '✓' : i + 1}</text>
            </g>
          );
        })}
        {!centre && <text x="70" y={onPlay ? 58 : 66} textAnchor="middle" fontSize="12" fontWeight="800" fill={nuit ? '#f5d27a' : '#8a6200'}>{faits.length}/{n}</text>}
        {!centre && <text x="70" y={onPlay ? 72 : 82} textAnchor="middle" fontSize="9" fontWeight="700" fill={nuit ? '#c9d3f5' : '#3b5277'}>gestes</text>}
      </svg>
      {centre && <div className="absolute inset-[22%] flex flex-col items-center justify-center">{centre}</div>}
      {!centre && onPlay && (
        <button type="button" onClick={onPlay} aria-label={enMarche ? 'Mettre en pause' : 'Lancer le geste'}
          className="absolute left-1/2 top-[71%] grid h-7 w-7 sm:h-8 sm:w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gradient-to-b from-[#ffc164] to-[#e2861f] text-[#3d1f00] shadow-[0_2px_8px_rgba(205,120,20,.45)] ring-2 ring-white/80 active:scale-95">
          {enMarche ? <Pause className="h-[50%] w-[50%]" /> : <Play className="h-[50%] w-[50%] translate-x-[6%]" />}
        </button>
      )}
    </div>
  );
}

/** ⏱️ La perle blanche qui devient dorée petit à petit, comme une montre (01/12, Nadia) ; p = 0 → 1 */
function PerleMinuterie({ p, className = 'h-24 w-24 sm:h-28 sm:w-28', onToucher }: { p: number; className?: string; onToucher?: () => void }) {
  const uid = useId().replace(/:/g, '');
  const a = Math.min(1, Math.max(0, p)) * 2 * Math.PI;
  const x = 28 * Math.sin(a), y = -28 * Math.cos(a);
  const plein = p >= 1;
  return (
    <svg viewBox="-34 -34 68 68" className={cn(className, onToucher && 'cursor-pointer')} role={onToucher ? 'button' : 'img'} onClick={onToucher}
      aria-label={onToucher ? 'Toucher la perle quand tu l\'as dit' : plein ? 'Geste terminé' : `${Math.round(p * 100)} %`}>
      <defs>
        <radialGradient id={`${uid}b`} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#ffffff" /><stop offset=".6" stopColor="#f6f2ea" /><stop offset="1" stopColor="#d9d1c2" /></radialGradient>
        <radialGradient id={`${uid}o`} cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#fff6cf" /><stop offset=".55" stopColor="#f5c542" /><stop offset="1" stopColor="#b8860b" /></radialGradient>
      </defs>
      {plein && <circle r="33" fill="#f5c542" opacity=".3" />}
      <circle r="28" fill={`url(#${uid}b)`} stroke="#d8b46a" strokeWidth="1.5" />
      {plein ? <circle r="28" fill={`url(#${uid}o)`} />
        : p > 0 && <path d={`M0 0 L0 -28 A28 28 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`} fill={`url(#${uid}o)`} />}
      <ellipse cx="-9" cy="-11" rx="7" ry="4.5" fill="#fff" opacity=".7" />
      {plein && <text y="6" textAnchor="middle" fontSize="18" fontWeight="900" fill="#5a3d00">✓</text>}
    </svg>
  );
}

/**
 * 📜 Le texte à dire, bien en évidence (02/12, Nadia) : même encadré beige que sous le chapelet, partout dans les dhikr du
 * matin et du soir — l'arabe doré, la phonétique en gras, le sens, puis le mérite et sa source.
 */
function BoiteTexte({ g, ambiance, compact }: { g: DhikrGeste; ambiance: Couleurs; compact?: boolean }) {
  const lignes = (t: string | null | undefined) => (t ?? '').split('\n').filter(Boolean);
  if (!g.arabe && !g.phonetique && !g.sens) return null;
  return (
    <div className={cn('rounded-2xl border border-[#e3cfa6] bg-[#f6ecd9] shadow-sm text-center space-y-1.5 text-[#2b1630]', compact ? 'px-2 py-2' : 'px-3 py-2.5')}>
      {/* 04/12 : `compact` = à gauche du petit chapelet (colonne étroite sur téléphone) : texte un peu plus petit */}
      {lignes(g.arabe).map((l, i) => <p key={`a${i}`} dir="rtl" lang="ar" className={cn('font-arabic font-bold [overflow-wrap:anywhere]', compact ? 'text-lg sm:text-2xl leading-[1.7]' : 'text-2xl sm:text-3xl leading-[1.8]')} style={{ color: '#8a5300' }}>{l}</p>)}
      {lignes(g.phonetique).map((l, i) => <p key={`p${i}`} className={cn('italic font-black leading-snug [overflow-wrap:anywhere]', compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg')}>{l}</p>)}
      {g.sens && <p className={cn('font-bold [overflow-wrap:anywhere]', compact ? 'text-xs sm:text-sm' : 'text-sm')}>{g.sens}</p>}
      {g.merite && (
        <p className="border-t border-[#e3cfa6] pt-1.5 text-xs sm:text-sm font-bold leading-snug [overflow-wrap:anywhere]" style={{ color: ambiance.texte }}>
          ✨ {g.merite}{g.source && <span className="whitespace-nowrap"> — {g.source}</span>}
          {g.source && <PastilleSource source={g.source} degre={g.degre} divergence={g.degre_divergence} compact className="ml-1" />}
        </p>
      )}
    </div>
  );
}

const sommeCompteur = (g: DhikrGeste) => (g.compteur?.length ? g.compteur.reduce((s, e) => s + e.nombre, 0) : 1);

/**
 * 🌅🌙 C · Les séries « 5 gestes » (Nadia, 27/11) : le cercle doré, « Geste 2/5 · Ayat al-Kursi », la source ;
 * les gestes comptés se font avec le chapelet ; on reprend là où on s'était arrêté (gardé jusqu'à la fin de la journée).
 * Marche avec le nombre de gestes visibles (3 à 5). Série terminée = 1 ligne en base par jour → points du barème.
 * 01/12 (Nadia) : « Dhikr du matin » / « Dhikr du soir » ; les gestes sans chapelet ont une perle blanche qui devient dorée
 * en N secondes (`MINUTERIE_GESTE`), lancée par ▶ au centre du petit chapelet des gestes ; vitesse ×0,5 / ×1 ;
 * bouton « Suivant › » sous ce petit chapelet ; bouton « Prononciation » sur les gestes qui ne sont pas du Coran.
 */
export function SerieGestes({ serie, gestes, userId, isAdmin, ambiance, onEditer }: {
  serie: 'matin' | 'soir'; gestes: DhikrGeste[]; userId: string | null; isAdmin: boolean; ambiance: Couleurs;
  onEditer: (g: DhikrGeste) => void;
}) {
  const navigate = useNavigate();
  const { fireConfetti } = useConfetti();
  const { avancee, ecrire } = useAvancee(userId, serie);
  const intro = gestes.find((g) => g.serie === serie && g.genre === 'intro');
  const liste = useMemo(() => gestes.filter((g) => g.serie === serie && g.genre === 'geste' && g.visible).sort((a, b) => a.position - b.position), [gestes, serie]);
  const final = gestes.find((g) => g.serie === serie && g.genre === 'final' && g.visible);
  const ids = liste.map((g) => g.id);
  const prochain = prochainGeste(ids, avancee.faits);
  const [courant, setCourant] = useState(() => (prochain === -1 ? liste.length : prochain));
  useEffect(() => { if (courant > liste.length) setCourant(liste.length); }, [courant, liste.length]);
  const nuit = ambiance.nom === 'nuit';
  const carte = nuit ? 'bg-white/10 border-white/20' : 'bg-white/75 border-white';
  const sousTitre = (intro?.consigne ?? '').replace(/\d+\s+gestes/, `${liste.length} gestes`);

  const faire = (g: DhikrGeste) => {
    const faits = avancee.faits.includes(g.id) ? avancee.faits : [...avancee.faits, g.id];
    ecrire({ ...avancee, faits });
    const p = prochainGeste(ids, faits);
    setCourant(p === -1 ? liste.length : p);
  };
  const defaire = (g: DhikrGeste) => ecrire({ ...avancee, faits: avancee.faits.filter((x) => x !== g.id), finie: false });
  const terminer = async () => {
    const nombre = liste.reduce((s, g) => s + sommeCompteur(g), 0) + (final ? 1 : 0);
    ecrire({ ...avancee, finie: true });
    fireConfetti();
    toast.success(`🤲 Qu'Allah accepte ta série ${serie === 'matin' ? 'du matin' : 'du soir'} ! ✨`);
    await noterDhikr(userId, { moment: serie, nombre, journee: `serie:${serie}`, serie, dhikr: { cle: `serie:${serie}`, titre: serie === 'matin' ? 'Série du matin' : 'Série du soir' } });
  };

  const g = liste[courant];
  // 📿 04/12 : 3 sourates / 2 versets d'Al-Baqara découpés en dhikr séparés (cases + perles coupées + récitation)
  const enEtapes = useMemo(() => (g ? gesteEnEtapes(g) : null), [g]);
  const avecChapelet = !!g && (!!enEtapes || !!g.compteur?.length);
  // ⏱️ La perle qui se remplit (gestes sans chapelet qui ont un temps)
  const dureeX1 = g?.cle && !avecChapelet ? dureeMinuterie(g.cle, 1) : 0;
  const [vitesse, setVitesse] = useState<0.5 | 1>(1);
  const [minuterie, setMinuterie] = useState<{ id: string; p: number; enMarche: boolean }>({ id: '', p: 0, enMarche: false });
  // ▼ 04/12 (Nadia) : même menu du ▶ que les chapelets : « À mon rythme » / « Automatique » + la voix qui suit la perle
  const [modeGeste, setModeGeste] = useState<'auto' | 'rythme' | null>(null);
  const [avecSon, setAvecSon] = useState(false);
  const [menuGeste, setMenuGeste] = useState(false);
  const fermerMenuGeste = useCallback(() => setMenuGeste(false), []);
  useFermerMenuPlay(menuGeste, fermerMenuGeste);
  const avanceeRef = useRef(avancee);
  avanceeRef.current = avancee;
  const p = g && minuterie.id === g.id ? minuterie.p : 0;
  const enMarche = !!g && minuterie.id === g.id && minuterie.enMarche;
  const duree = g?.cle && dureeX1 ? dureeMinuterie(g.cle, vitesse) : 0;
  // Le son du geste : la récitation (Coran) sinon la prononciation fabriquée
  const sonGeste = !g ? null : RECITATIONS[g.cle ?? ''] ? RECITATIONS[g.cle ?? ''].map(urlVerset) : (() => { const k = cleVoixDhikr(g.cle, g.arabe ?? ''); return k ? [urlVoix(k)] : null; })();
  const sonEstRecitation = !!g && !!RECITATIONS[g.cle ?? ''];
  const [sonEchoue, setSonEchoue] = useState(false);
  const audioGeste = useRef<HTMLAudioElement | null>(null);
  const finirGeste = useCallback((id: string) => {
    const a = avanceeRef.current;
    if (!a.faits.includes(id)) ecrire({ ...a, faits: [...a.faits, id] });
    try { navigator.vibrate?.([90, 60, 180]); } catch { /* iPhone */ }
    sonTour();
  }, [ecrire]);
  const sonGuide = enMarche && modeGeste === 'auto' && avecSon && !!sonGeste?.length && !sonEchoue;
  // Minuteur seul (sans son)
  useEffect(() => {
    if (!enMarche || !g || !duree || sonGuide || modeGeste !== 'auto') return;
    let avant = Date.now();
    const t = setInterval(() => {
      const maintenant = Date.now();
      const pas = (maintenant - avant) / duree;
      avant = maintenant;
      setMinuterie((m) => {
        if (m.id !== g.id || !m.enMarche) return m;
        const np = Math.min(1, m.p + pas);
        if (np >= 1) {
          // Le geste est fait : la perle du petit chapelet s'allume (on ne passe pas tout seul au suivant)
          finirGeste(g.id);
          return { id: g.id, p: 1, enMarche: false };
        }
        return { ...m, p: np };
      });
    }, 100);
    return () => clearInterval(t);
  }, [enMarche, g, duree, sonGuide, modeGeste, finirGeste]);
  // 🔊 La voix qui guide la perle : la perle se remplit au fil du son (toujours synchronisé), dorée à la fin du son
  const cleSonGeste = sonGeste?.join('|') ?? '';
  useEffect(() => {
    if (!sonGuide || !g || !cleSonGeste) return;
    const urls = cleSonGeste.split('|');
    let i = 0, fini = false;
    const durees: number[] = [];
    arreterVoix();
    const jouer = (debut = 0) => {
      const a = new Audio(urls[i]);
      audioGeste.current = a;
      a.addEventListener('loadedmetadata', () => { durees[i] = a.duration; try { if (debut) a.currentTime = debut; } catch { /* rien */ } });
      a.addEventListener('timeupdate', () => {
        if (fini || !Number.isFinite(a.duration)) return;
        // Plusieurs versets : on avance verset par verset (part égale), puis au fil du verset
        const part = (i + Math.min(1, a.currentTime / a.duration)) / urls.length;
        setMinuterie((m) => (m.id === g.id ? { ...m, p: Math.max(m.p, Math.min(0.999, part)) } : m));
      });
      a.addEventListener('ended', () => {
        if (fini) return;
        i++;
        if (i < urls.length) { jouer(); return; }
        fini = true;
        finirGeste(g.id);
        setMinuterie({ id: g.id, p: 1, enMarche: false });
      }, { once: true });
      a.addEventListener('error', () => { if (!fini) setSonEchoue(true); }, { once: true });
      void a.play().catch(() => { if (!fini) setSonEchoue(true); });
    };
    jouer();
    return () => { fini = true; try { audioGeste.current?.pause(); } catch { /* rien */ } audioGeste.current = null; };
  }, [sonGuide, g, cleSonGeste, finirGeste]);
  const arreterSonGeste = () => { try { audioGeste.current?.pause(); } catch { /* rien */ } audioGeste.current = null; };
  const choisirGeste = (i: number) => { arreterSonGeste(); setMinuterie({ id: '', p: 0, enMarche: false }); setModeGeste(null); setMenuGeste(false); setSonEchoue(false); setCourant(i); };
  // Nouveau geste (Suivant, geste fait…) : on repart sans mode choisi
  const idGeste = g?.id;
  useEffect(() => { setModeGeste(null); setMenuGeste(false); setSonEchoue(false); }, [idGeste]);
  const restant = Math.ceil(((1 - p) * duree) / 1000);
  const fait = !!g && avancee.faits.includes(g.id);
  // ▶ au milieu de la perle : en marche → pause ; sinon le menu (À mon rythme / Automatique + la voix)
  const onPlayGeste = () => {
    if (!g) return;
    if (enMarche) { arreterSonGeste(); setMinuterie((m) => ({ ...m, enMarche: false })); return; }
    if (modeGeste === 'auto' && p > 0 && p < 1) { setMinuterie((m) => ({ ...m, enMarche: true })); return; }
    setMenuGeste((o) => !o);
  };
  const choisirModeGeste = (m: 'auto' | 'rythme') => {
    if (!g) return;
    setMenuGeste(false); setModeGeste(m); setSonEchoue(false);
    if (m === 'auto') setMinuterie({ id: g.id, p: 0, enMarche: true });
    else {
      setMinuterie({ id: g.id, p: 0, enMarche: false });
      // À mon rythme + voix : on l'entend une fois, puis l'élève touche la perle quand il l'a dit
      if (avecSon && sonGeste?.length) { arreterVoix(); arreterSonGeste(); const a = new Audio(sonGeste[0]); audioGeste.current = a; void a.play().catch(() => {}); }
    }
  };
  const toucherPerle = modeGeste === 'rythme' && !fait && g ? () => { arreterSonGeste(); finirGeste(g.id); setMinuterie({ id: g.id, p: 1, enMarche: false }); } : undefined;
  const pAffiche = fait && !enMarche && p === 0 ? 1 : p;

  // La perle du geste DANS le petit chapelet (04/12) : minuteur + ▶ au milieu + décompte
  const centreMinuteur = g && dureeX1 > 0 ? (
    <>
      <div className="relative grid place-items-center">
        <PerleMinuterie p={pAffiche} className="h-14 w-14 sm:h-16 sm:w-16" onToucher={toucherPerle} />
        {!fait && (
          <span className="absolute inset-0 grid place-items-center pointer-events-none">
            <BoutonPlay enMarche={enMarche} onPlay={onPlayGeste} taille="28px"
              menu={menuGeste ? (
                <MenuPlay mode={modeGeste ?? 'auto'} nuit={nuit} onChoisir={choisirModeGeste}
                  avecSon={avecSon} onAvecSon={(v) => { setAvecSon(v); if (!v) arreterSonGeste(); }}
                  libelleSon={sonGeste?.length ? (sonEstRecitation ? "🔊 Avec la récitation (Al-'Afâsî)" : '🔊 Avec la prononciation') : null} />
              ) : null} />
          </span>
        )}
      </div>
      <span className="mt-0.5 text-xs sm:text-sm font-black tabular-nums leading-none" style={{ color: ambiance.or }}>
        {pAffiche >= 1 ? '✓' : modeGeste === 'rythme' ? '👆' : `${restant} s`}
      </span>
    </>
  ) : undefined;

  const vitesseEtSuivant = (montrerVitesse: boolean) => (
    <>
      {montrerVitesse && (
        <div className="flex gap-1" role="group" aria-label="Vitesse">
          {([0.5, 1] as const).map((v) => (
            <button key={v} type="button" onClick={() => setVitesse(v)} aria-pressed={vitesse === v}
              className={cn('rounded-full border-2 px-2 py-0.5 text-xs font-bold', vitesse === v ? 'border-amber-400 bg-amber-100 text-amber-950' : nuit ? 'border-white/30 bg-white/10 text-white' : 'border-white bg-white/80 text-slate-700')}>
              ×{v === 0.5 ? '0,5' : '1'}
            </button>
          ))}
        </div>
      )}
      {g && (
        <button type="button" onClick={() => choisirGeste(courant + 1)}
          className="rounded-full bg-gradient-to-b from-[#f9dc85] to-[#d29a2a] px-4 py-1.5 text-sm font-black text-[#3d2500] shadow active:scale-95">
          {courant + 1 < liste.length ? 'Suivant ›' : 'Fin ›'}
        </button>
      )}
    </>
  );
  const enMinuteur = !!g && dureeX1 > 0;

  return (
    <div className="space-y-3">
      {/* 04/12 (Nadia) : la petite phrase de la série, le geste et sa source SOUS le titre, sur le même fond (mi-opaque) ;
          pour un geste à minuteur, le petit chapelet passe À DROITE du texte à dire (plus bas). */}
      <div className={cn('rounded-3xl border p-3', carte, !enMinuteur && 'flex items-center gap-3')}>
        {!enMinuteur && (
          <div className="flex shrink-0 flex-col items-center gap-1.5">
            <CercleDore ids={ids} faits={avancee.faits} courant={courant} onChoisir={choisirGeste} nuit={nuit} />
            {vitesseEtSuivant(false)}
          </div>
        )}
        <div className={cn('min-w-0 flex-1', enMinuteur && 'text-center')}>
          {/* 02/12 : le titre de la série est déjà en haut de la page (avec « ‹ Retour ») : ici, seulement sa petite phrase */}
          {sousTitre && <p className="text-base sm:text-lg font-black [overflow-wrap:anywhere]">{sousTitre}</p>}
          {g ? <p className="text-sm font-bold mt-1 [overflow-wrap:anywhere]" style={{ color: ambiance.or }}>Geste {courant + 1}/{liste.length} · {g.titre}</p>
            : <p className="text-sm font-bold mt-1" style={{ color: ambiance.or }}>{avancee.finie ? '✅ Série faite aujourd\'hui, ma shâ\' Allah' : 'Tous les gestes sont faits ✨'}</p>}
          {g?.source && <p className="text-xs mt-0.5" style={{ color: ambiance.doux }}>📚 {g.source} <PastilleSource source={g.source} degre={g.degre} divergence={g.degre_divergence} compact className="ml-1" /></p>}
          {isAdmin && intro && <button type="button" onClick={() => onEditer(intro)} className="mt-1 inline-flex items-center gap-1 text-xs font-bold underline"><Pencil className="h-3 w-3" /> Titre de la série</button>}
        </div>
      </div>
      {!liste.length && <p className="text-center font-bold">🛠️ En cours de mise à jour</p>}

      {g && (
        <div key={g.id} className={cn('dhk-apparait rounded-3xl border p-4 space-y-3', carte)}>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h3 className="text-base sm:text-lg font-extrabold min-w-0 text-center [overflow-wrap:anywhere]">{g.titre}</h3>
            {isAdmin && <BadgeStatut g={g} />}
            {isAdmin && <button type="button" onClick={() => onEditer(g)} aria-label="Modifier ce geste" className="h-8 w-8 grid place-items-center rounded-full bg-white text-slate-800 border shadow-sm"><Pencil className="h-4 w-4" /></button>}
          </div>
          {avecChapelet ? (
            <>
              {g.consigne && <p className="text-sm font-semibold text-center [overflow-wrap:anywhere]">{g.consigne}</p>}
              {/* 02/12 (Nadia) : le bouton « Écouter (Al-'Afâsî) » est au-dessus de « À mon rythme », à côté du chapelet ;
                  le rappel isti'âdha + basmala reste au-dessus, sur toute la largeur */}
              {RECITATIONS[g.cle ?? ''] && <RappelIstiadha />}
              {g.arabe && <details className="rounded-2xl border border-amber-300/60 p-2"><summary className="cursor-pointer text-sm font-bold">📖 Le texte en entier</summary><TexteDhikr arabe={g.arabe} phonetique={g.phonetique} sens={g.sens} ambiance={ambiance} /></details>}
              {/* La clé du geste suit chaque étape : temps de l'automatique et « Prononciation » ; 04/12 : 3 sourates / Al-Baqara en étapes */}
              <Chapelet key={g.id} etapes={enEtapes ? enEtapes.etapes : g.compteur!.map((e) => ({ ...e, cle: g.cle }))} perles={!!enEtapes} cycle={enEtapes?.cycle}
                merite={g.merite} source={g.source} degre={g.degre} divergence={g.degre_divergence} ambiance={ambiance}
                choixDhikr={RECITATIONS[g.cle ?? ''] ? <BoutonRecitation cle={g.cle} rappel={false} /> : undefined}
                onTerminer={() => faire(g)} libelleTerminer={courant + 1 < liste.length ? 'Geste suivant ›' : 'Terminer la série ›'} />
            </>
          ) : dureeX1 > 0 ? (
            <>
              {RECITATIONS[g.cle ?? ''] && <BoutonRecitation cle={g.cle} />}
              {/* ⏱️ 04/12 (Nadia) : le texte à dire À GAUCHE, le petit chapelet des gestes À DROITE avec la perle et son décompte
                  DEDANS (▶ au milieu de la perle, même menu que les chapelets) */}
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:gap-4">
                <div className="min-w-0 space-y-2">
                  {g.consigne && <p className="text-sm font-semibold [overflow-wrap:anywhere]">{g.consigne}</p>}
                  <BoiteTexte g={g} ambiance={ambiance} compact />
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <CercleDore ids={ids} faits={avancee.faits} courant={courant} onChoisir={choisirGeste} nuit={nuit} grand centre={centreMinuteur} />
                  {vitesseEtSuivant(true)}
                  <BoutonRecitationDhikr cle={g.cle} arabe={g.arabe ?? ''} />
                  {fait && <button type="button" onClick={() => { defaire(g); arreterSonGeste(); setMinuterie({ id: '', p: 0, enMarche: false }); setModeGeste(null); }} className="rounded-full border-2 border-slate-200 bg-white/90 text-slate-700 px-3 py-1.5 text-xs font-bold">↩️ Pas encore fait</button>}
                  {!fait && !enMarche && p === 0 && modeGeste !== 'rythme' && <p className="text-[11px] font-bold leading-snug max-w-[10rem] text-center" style={{ color: ambiance.doux }}>▶ Touche le bouton au milieu de la perle pour commencer.</p>}
                  {modeGeste === 'rythme' && !fait && <p className="text-[11px] font-bold leading-snug max-w-[10rem] text-center" style={{ color: ambiance.doux }}>👆 Touche la perle quand tu l'as dit.</p>}
                </div>
              </div>
              {g.lien && <div className="flex justify-center"><button type="button" onClick={() => navigate(g.lien!)} className="rounded-full border-2 border-amber-400 bg-white text-slate-900 px-4 py-2 text-sm font-bold">📖 Ouvrir dans l'appli</button></div>}
            </>
          ) : (
            <>
              {g.consigne && <p className="text-sm font-semibold text-center [overflow-wrap:anywhere]">{g.consigne}</p>}
              <BoutonRecitation cle={g.cle} />
              <BoiteTexte g={g} ambiance={ambiance} />
              <div className="flex flex-wrap justify-center gap-2">
                <BoutonRecitationDhikr cle={g.cle} arabe={g.arabe ?? ''} />
                {g.lien && <button type="button" onClick={() => navigate(g.lien!)} className="rounded-full border-2 border-amber-400 bg-white text-slate-900 px-4 py-2 text-sm font-bold">📖 Ouvrir dans l'appli</button>}
                {fait
                  ? <button type="button" onClick={() => defaire(g)} className="rounded-full border bg-white/80 text-slate-700 px-4 py-2 text-sm font-bold">↩️ Pas encore fait</button>
                  : <button type="button" onClick={() => faire(g)} className="rounded-full bg-amber-500 hover:bg-amber-600 text-amber-950 px-5 py-2.5 font-extrabold shadow active:scale-95">✅ C'est fait</button>}
              </div>
            </>
          )}
        </div>
      )}

      {!g && liste.length > 0 && (
        <div className={cn('dhk-apparait rounded-3xl border p-4 space-y-3 text-center', carte)}>
          {final && (
            <>
              <h3 className="text-base sm:text-lg font-extrabold [overflow-wrap:anywhere]">{final.titre}
                {isAdmin && <button type="button" onClick={() => onEditer(final)} aria-label="Modifier l'invocation de la fin" className="ml-2 inline-grid h-7 w-7 place-items-center rounded-full bg-white text-slate-800 border align-middle"><Pencil className="h-3.5 w-3.5" /></button>}
              </h3>
              <TexteDhikr arabe={final.arabe} phonetique={final.phonetique} sens={final.sens} ambiance={ambiance} grand />
              {final.merite && <p className="text-sm [overflow-wrap:anywhere]" style={{ color: ambiance.doux }}>✨ {final.merite}{final.source && <b className="whitespace-nowrap"> — {final.source}</b>}{final.source && <PastilleSource source={final.source} degre={final.degre} divergence={final.degre_divergence} compact className="ml-1" />}</p>}
            </>
          )}
          {avancee.finie
            ? <p className="text-lg font-black">🤲 Qu'Allah accepte ta série ✨</p>
            : <button type="button" onClick={terminer} className="rounded-full bg-gradient-to-b from-amber-300 to-amber-500 text-amber-950 px-6 py-3 text-lg font-black shadow-lg active:scale-95">🤲 J'ai fini ma série</button>}
        </div>
      )}
    </div>
  );
}

// 03/12 (Nadia : « Réveil ne me sert à rien ») : la série du réveil (« soleil qui se lève », 3 gestes) est retirée de la carte Dhikr.
