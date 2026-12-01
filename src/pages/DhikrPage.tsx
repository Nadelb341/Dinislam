import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import AppLayout from '@/components/layout/AppLayout';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTitreCarte } from '@/hooks/useTitreCarte';
import { useAccesPetits } from '@/hooks/usePetits';
import { envoyerCarnetUneFois, noterDhikr, useCarnet, useDhikrGestes, useDhikrItems } from '@/hooks/useDhikr';
import { ZonesContenu } from '@/components/shared/ZonesContenu';
import { FondDhikr, IMAGE_FOND_DHIKR, StylesDhikr, useAmbiance } from '@/components/dhikr/Ambiance';
import { Chapelet, type EtapeChapelet } from '@/components/dhikr/Chapelet';
import { PastilleSource } from '@/components/shared/DegreAuthenticite';
import { ReveilTroisGestes, SerieGestes, TexteDhikr } from '@/components/dhikr/Series';
import { Bibliotheque, COULEUR_TUILE } from '@/components/dhikr/Bibliotheque';
import { ReglagesDhikr } from '@/components/dhikr/ReglagesDhikr';
import { DhikrPetits } from '@/components/dhikr/DhikrPetits';
import { MessageApresPriere, messageApresAMontrer } from '@/components/dhikr/MessageApresPriere';
import { CHAMPS_GESTE, CHAMPS_ITEM, EditeurFiche, type Champ } from '@/components/dhikr/EditeurDhikr';
import { QUOTIDIENS, type MomentCarnet } from '@/lib/dhikr';
import type { TrashItemType } from '@/lib/trash';
import { cn } from '@/lib/utils';
import type { DhikrGeste, DhikrItem, SerieDhikr } from '@/data/dhikrContenu';

/**
 * 📿 La carte « Dhikr » (Nadia, 2026-11-27) — remplace l'ancien contenu (vide) de /module/dhikr.
 * Onglets : Chapelet (tout en haut, avant les onglets) · Séries (Matin, Soir, Réveil) · Après la prière · Bibliothèque (+ ⚙️ enseignante).
 * 28/11 : « Mon carnet », « Défi du groupe » et « Quiz » retirés du menu (Nadia).
 * Liens directs : ?onglet=series&serie=soir · ?onglet=chapelet&dhikr=astaghfirullah · ?onglet=apres
 * Hors ligne : tout marche (contenu = dernière copie, sinon la copie de secours du code ; compteur, carnet, séries gardés sur l'appareil),
 * sauf le compteur EN DIRECT du défi et l'envoi de fichiers (📡 Nécessite Internet).
 */
type Onglet = 'chapelet' | 'series' | 'apres' | 'biblio' | 'reglages';
const ONGLETS: { cle: Onglet; titre: string; emoji: string; admin?: boolean; cache?: boolean }[] = [
  // 29/11 (Nadia) : « Séries » n'est plus un onglet : on l'ouvre depuis le menu « Tous les dhikrs » (en tête, en doré)
  { cle: 'chapelet', titre: 'Chapelet', emoji: '📿' }, { cle: 'series', titre: 'Séries', emoji: '🌅', cache: true }, { cle: 'apres', titre: 'Après la prière', emoji: '🕌' },
  { cle: 'biblio', titre: 'Bibliothèque', emoji: '📚' }, { cle: 'reglages', titre: 'Réglages', emoji: '⚙️', admin: true },
  // 28/11 (Nadia : « ça prend de la place pour rien ») : onglets « Mon carnet », « Défi du groupe » et « Quiz » retirés du menu.
  // Le carnet continue de compter (ligne « 📿 Dhikr » de la fiche élève) ; Défi et Quiz : en attente de sa décision (garder ou corbeille).
];
type SousSerie = 'matin' | 'soir' | 'reveil' | 'apres_priere' | 'pardon' | 'force';
/** 🧩 Les tuiles de « Séries » (29/11) : les séries guidées (matin, soir, réveil) + 3 tuiles venues de la Bibliothèque */
const TUILES_SERIES: { cle: SousSerie; titre: string; emoji: string }[] = [
  // 01/12 (Nadia) : « Matin » → « Dhikr du matin », « Soir / Avant de dormir » → « Dhikr du soir »
  { cle: 'matin', titre: 'Dhikr du matin', emoji: '☀️' }, { cle: 'soir', titre: 'Dhikr du soir', emoji: '🌙' }, { cle: 'reveil', titre: 'Réveil', emoji: '🌅' },
  { cle: 'apres_priere', titre: 'Après la prière', emoji: '🕌' }, { cle: 'pardon', titre: 'Pardon', emoji: '🤲' }, { cle: 'force', titre: 'Force', emoji: '💪' },
];
/** Les dhikr retirés du menu « Tous les dhikrs » (Nadia, 29/11) : ils restent dans leurs séries / la Bibliothèque */
const HORS_MENU = new Set(['apres_priere', 'istighfar_apres_priere', 'reveil', 'bismika', 'bismillah_repas', 'hamdulillah_repas']);
const serieParDefaut = (): SousSerie => { const h = new Date().getHours(); return h >= 4 && h < 7 ? 'reveil' : h < 16 ? 'matin' : 'soir'; };

interface EnCours { titre: string; etapes: EtapeChapelet[]; merite: string | null; source: string | null; degre?: string | null; divergence?: string | null; moment: MomentCarnet; cle: string | null }
type Edition = { titre: string; table: string; ligne: Record<string, unknown> | null; defaut: Record<string, unknown>; champs: Champ[]; corbeille: TrashItemType };

/** Dans le choix du chapelet : les dhikr qu'on répète le plus d'abord, puis les autres dans l'ordre de la bibliothèque */
const PREMIERS = ['subhanallah', 'alhamdulillah', 'allahuakbar', 'astaghfirullah', 'subhanallah_wabihamdihi', 'deux_paroles', 'hawqala', 'tahlil_100', 'tahlil_10'];
const ordreChapelet = (i: DhikrItem) => { const k = PREMIERS.indexOf(i.cle ?? ''); return k === -1 ? 100 + i.position / 1000 : k; };

const etapesDe =(it: DhikrItem): EtapeChapelet[] => [{ titre: it.titre, arabe: it.arabe ?? '', phonetique: it.phonetique ?? '', sens: it.sens ?? '', nombre: Math.max(1, it.nombre), cle: it.cle }];

/** 🧩 Petite mosaïque (losanges imbriqués, façon zellige) de part et d'autre du titre « Dhikr chaque jour » (Nadia, 01/12) */
function Mosaique() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden>
      <path d="M12 1 L23 12 L12 23 L1 12 Z" fill="#d4a017" stroke="#8a5300" strokeWidth="1" />
      <path d="M12 5.5 L18.5 12 L12 18.5 L5.5 12 Z" fill="#2a9d8f" />
      <path d="M12 9 L15 12 L12 15 L9 12 Z" fill="#fff6dc" />
      <circle cx="12" cy="3.6" r="0.9" fill="#fff6dc" /><circle cx="20.4" cy="12" r="0.9" fill="#fff6dc" />
      <circle cx="12" cy="20.4" r="0.9" fill="#fff6dc" /><circle cx="3.6" cy="12" r="0.9" fill="#fff6dc" />
    </svg>
  );
}

export default function DhikrPage() {
  const { user, isAdmin } = useAuth();
  const titre = useTitreCarte('/module/dhikr', 'Dhikr');
  const ambiance = useAmbiance();
  const petits = useAccesPetits(user?.id, isAdmin);
  const [params, setParams] = useSearchParams();
  const onglet = (ONGLETS.find((o) => o.cle === params.get('onglet') && (!o.admin || isAdmin))?.cle ?? 'chapelet') as Onglet;
  const serie = (TUILES_SERIES.some((t) => t.cle === params.get('serie')) ? params.get('serie') : serieParDefaut()) as SousSerie;
  const aller = (o: Onglet, extra: Record<string, string> = {}) => setParams({ onglet: o, ...extra }, { replace: true });

  const { items } = useDhikrItems();
  const { gestes } = useDhikrGestes();
  const carnet = useCarnet(user?.id);
  // 📒 Le carnet déjà sur l'appareil part aussi en base (une fois par visite) : l'enseignante le voit dans la fiche de l'élève
  useEffect(() => { envoyerCarnetUneFois(user?.id); }, [user?.id]);
  const itemsVus = useMemo(() => (isAdmin ? items : items.filter((i) => i.visible)), [items, isAdmin]);
  const [enCours, setEnCours] = useState<EnCours | null>(null);
  const [edition, setEdition] = useState<Edition | null>(null);
  const [seriesOuvertes, setSeriesOuvertes] = useState(false);
  // 🕌 Message éphémère « Après la prière » : les 2 premières fois sur l'appareil, puis plus jamais
  const [messageApres, setMessageApres] = useState(false);
  const messageApresVu = useRef(false);
  useEffect(() => {
    if (onglet !== 'apres' || enCours || messageApresVu.current) return;
    messageApresVu.current = true;
    if (messageApresAMontrer()) setMessageApres(true);
  }, [onglet, enCours]);
  const fermerMessageApres = useCallback(() => setMessageApres(false), []);

  const cleChapelet = params.get('dhikr') ?? 'subhanallah';
  const itemChapelet = itemsVus.find((i) => i.cle === cleChapelet) ?? itemsVus.find((i) => i.cle === 'subhanallah') ?? itemsVus[0];
  const apres = gestes.find((g) => g.serie === 'apres_priere' && g.genre === 'geste' && g.visible && g.compteur?.length);
  const apresIntro = gestes.find((g) => g.serie === 'apres_priere' && g.genre === 'intro');

  const faire = (it: DhikrItem) => {
    if (it.cle === 'apres_priere') { setEnCours(null); aller('apres'); return; }
    setEnCours({ titre: it.titre, etapes: etapesDe(it), merite: it.merite, source: it.source, degre: it.degre, divergence: it.degre_divergence, moment: 'libre', cle: it.cle });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const fini = async (e: { moment: MomentCarnet; cle: string | null }, nombre: number) => {
    const quotidien = e.cle && (QUOTIDIENS as readonly string[]).includes(e.cle) ? `quotidien:${e.cle}` : undefined;
    await noterDhikr(user?.id, { moment: e.moment, nombre, journee: quotidien,
      dhikr: { cle: e.cle ?? 'chapelet', titre: (e.cle && items.find((i) => i.cle === e.cle)?.titre) || (e.cle === 'apres_priere' ? 'Après la prière' : 'Chapelet') } });
  };

  // ✏️ Fenêtres de modification (enseignante)
  const editerItem = (it: DhikrItem | null, moment?: string | null) => setEdition({
    titre: it ? 'Modifier le dhikr' : 'Nouveau dhikr', table: 'dhikr_items', ligne: it as unknown as Record<string, unknown> | null,
    defaut: { titre: '', arabe: '', phonetique: '', sens: '', nombre: 33, nombre_texte: '', merite: '', source: '', moments: moment ? [moment] : [], statut: 'a_verifier', visible: false, position: (items.length + 1) * 10 },
    champs: CHAMPS_ITEM, corbeille: 'dhikr_item',
  });
  const editerGeste = (g: DhikrGeste | null, s?: SerieDhikr) => setEdition({
    titre: g ? 'Modifier le geste' : 'Nouveau geste', table: 'dhikr_gestes', ligne: g as unknown as Record<string, unknown> | null,
    defaut: { serie: s ?? 'matin', genre: 'geste', titre: '', consigne: '', arabe: '', phonetique: '', sens: '', compteur: null, merite: '', source: '', lien: '', statut: 'a_verifier', visible: false, position: (gestes.filter((x) => x.serie === s).length + 1) * 10 },
    champs: g ? CHAMPS_GESTE : [{ cle: 'serie', label: 'Série', type: 'serie' }, ...CHAMPS_GESTE], corbeille: 'dhikr_geste',
  });

  const nuit = ambiance.nom === 'nuit';
  const pastille = nuit ? 'bg-white/10 border-white/25 text-white' : 'bg-[#fff8ec]/90 border-[#ecd6aa] text-[#4a2c1a]';

  // 🧸 Les tout-petits : le gros bouton, 10 fois
  if (!isAdmin && petits.aAccueil) {
    return (
      <AppLayout title={titre} sansFondEcran={!!IMAGE_FOND_DHIKR}>
        <StylesDhikr />
        <FondDhikr ambiance={ambiance} className="min-h-[70dvh] p-4"><DhikrPetits /></FondDhikr>
      </AppLayout>
    );
  }

  return (
    <AppLayout title={titre} sansFondEcran={!!IMAGE_FOND_DHIKR}>
      <StylesDhikr />
      <FondDhikr ambiance={ambiance}>
        <div className="px-3 pb-3 pt-0 sm:px-5 sm:pb-5 max-w-5xl mx-auto space-y-2">
          {/* Le bandeau */}
          {/* Avec l'image de fond, son bandeau dessiné sert de titre (Nadia, 27/11) : le titre écrit reste pour les lecteurs d'écran seulement */}
          <header className={IMAGE_FOND_DHIKR ? 'sr-only' : 'pt-1 pr-24 sm:pr-40'}>
            <p dir="rtl" lang="ar" className="font-arabic text-2xl font-bold" style={{ color: ambiance.or }}>الذِّكْر</p>
            <h1 className="text-2xl sm:text-3xl font-black [overflow-wrap:anywhere]">📿 {titre}</h1>
            <p className="text-sm font-semibold" style={{ color: ambiance.doux }}>Se souvenir d'Allah, avec le cœur et la langue.</p>
          </header>

          {/* 📿 28/11 (Nadia) : le chapelet tout en haut, AVANT les onglets, sans cadre, pour s'en servir dès l'entrée sans défiler */}
          {onglet === 'chapelet' && !enCours && itemChapelet && (
            <div>
              <Chapelet key={itemChapelet.id} etapes={etapesDe(itemChapelet)} merite={itemChapelet.merite} source={itemChapelet.source} degre={itemChapelet.degre} divergence={itemChapelet.degre_divergence} ambiance={ambiance}
                onFini={(n) => void fini({ moment: 'libre', cle: itemChapelet.cle }, n)}
                choixDhikr={
                  // 28/11 (Nadia) : un bouton « Tous les dhikrs » qui ouvre un menu déroulant (plus la grande liste de pastilles)
                  <DropdownMenu onOpenChange={(o) => { if (!o) setSeriesOuvertes(false); }}>
                    <DropdownMenuTrigger asChild>
                      <button type="button" className="mx-auto flex w-full max-w-sm items-center justify-center gap-1 rounded-full border-2 border-[#d8b46a] bg-[#fffaf1] px-2 py-2 text-sm sm:text-lg font-black text-[#4a2c1a] shadow-sm whitespace-nowrap active:scale-[0.98]">
                        <span>📿 Tous les dhikrs</span>
                        <ChevronDown className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" aria-hidden />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="max-h-[60vh] w-[min(92vw,24rem)] overflow-y-auto rounded-2xl border-[#ecd6aa] bg-[#fffaf1] p-1">
                      {/* 🧩 29/11 (Nadia) : « Séries » en tête, souligné en doré, puis « Dhikr chaque jour ».
                          01/12 (Nadia : « ce n'est pas clair ») : « Séries » centré ; le toucher DÉROULE la carte en doré avec les
                          titres des séries ; toucher un titre ouvre cette série avec son contenu. */}
                      <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setSeriesOuvertes((o) => !o); }} aria-expanded={seriesOuvertes}
                        className={cn('mb-1 flex items-center justify-center gap-2 border-[#d4a017] bg-gradient-to-b from-[#fde9a8] to-[#f6cf63] px-3 py-2.5 text-base font-black text-[#4a2c1a]',
                          seriesOuvertes ? 'rounded-t-xl border-b-0' : 'rounded-xl border-b-4')}>
                        <span>🌅 Séries</span>
                        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform', seriesOuvertes && 'rotate-180')} aria-hidden />
                      </DropdownMenuItem>
                      {seriesOuvertes && (
                        <div className="-mt-1 mb-1 space-y-1 rounded-b-xl border-b-4 border-[#d4a017] bg-gradient-to-b from-[#f6cf63] to-[#eab83c] p-1.5">
                          {TUILES_SERIES.map((t) => (
                            <DropdownMenuItem key={t.cle} onSelect={() => { setSeriesOuvertes(false); aller('series', { serie: t.cle }); }}
                              className="flex items-center justify-center gap-2 rounded-lg bg-[#fff6dc]/90 px-3 py-2 text-sm font-extrabold text-[#4a2c1a] focus:bg-white">
                              <span aria-hidden>{t.emoji}</span> {t.titre}
                            </DropdownMenuItem>
                          ))}
                        </div>
                      )}
                      <DropdownMenuLabel className="flex items-center justify-center gap-2 px-3 pt-3 pb-1.5 text-sm sm:text-base font-black uppercase tracking-wide text-[#8a5300]">
                        <Mosaique /> Dhikr chaque jour <Mosaique />
                      </DropdownMenuLabel>
                      {itemsVus.filter((i) => !HORS_MENU.has(i.cle ?? '') && i.visible)
                        .sort((a, b) => ordreChapelet(a) - ordreChapelet(b)).map((i) => (
                        <DropdownMenuItem key={i.id} onSelect={() => aller('chapelet', { dhikr: i.cle ?? '' })}
                          className={cn('flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-bold text-[#4a2c1a] [overflow-wrap:anywhere]', i.id === itemChapelet.id && 'bg-amber-300 text-amber-950')}>
                          <span className="min-w-0">{i.titre}</span>
                          <span className="shrink-0 text-xs opacity-80">· {i.nombre}</span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                } />
            </div>
          )}

          {/* Les onglets (27/11) : TOUS visibles, 4 par ligne, pilules crème, l'onglet choisi en doré, jamais coupés ; 27/11 soir : plus petits et moins larges (Nadia) */}
          <nav className={cn('grid gap-1.5 mx-auto', isAdmin ? 'grid-cols-4 max-w-xl' : 'grid-cols-3 max-w-md')} aria-label="Les parties de la carte Dhikr">
            {ONGLETS.filter((o) => (!o.admin || isAdmin) && !o.cache).map((o) => {
              const choisi = onglet === o.cle && !enCours;
              return (
                <button key={o.cle} type="button" onClick={() => { setEnCours(null); aller(o.cle); }} aria-current={choisi ? 'page' : undefined}
                  className={cn('min-w-0 rounded-2xl border px-1 py-1 flex flex-col items-center justify-center gap-0 min-h-[42px] transition active:scale-95',
                    choisi
                      ? 'bg-gradient-to-b from-[#f7d77e] to-[#dfa83a] border-[#b9831f] text-[#3d2500] shadow-[0_3px_10px_rgba(185,131,31,.45)]'
                      : 'bg-[#fff8ec]/95 border-[#ecd6aa] text-[#4a2c1a] shadow-[0_1px_4px_rgba(120,80,30,.15)]')}>
                  <span className="text-sm leading-none" aria-hidden>{o.emoji}</span>
                  <span className="text-[10px] sm:text-[11px] font-extrabold leading-tight text-center">{o.titre}</span>
                </button>
              );
            })}
          </nav>

          {enCours ? (
            <section className={cn('rounded-3xl border p-3 sm:p-4 space-y-2', nuit ? 'bg-white/5 border-white/15' : 'bg-white/45 border-white')}>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setEnCours(null)} className={cn('rounded-full border px-3 py-1.5 text-sm font-bold', pastille)}>‹ Retour</button>
                <h2 className="flex-1 min-w-0 text-lg font-black [overflow-wrap:anywhere]">{enCours.titre}</h2>
              </div>
              <Chapelet key={enCours.cle ?? enCours.titre} etapes={enCours.etapes} merite={enCours.merite} source={enCours.source} degre={enCours.degre} divergence={enCours.divergence} ambiance={ambiance}
                onFini={(n) => void fini(enCours, n)} onTerminer={() => setEnCours(null)} />
            </section>
          ) : (
            <section>
              {onglet === 'series' && (
                <div className="space-y-3">
                  {/* 🧩 Séries en tuiles (Nadia, 29/11), même présentation que la Bibliothèque */}
                  <div className="grid grid-cols-3 gap-1.5 max-w-xl mx-auto" role="tablist" aria-label="Les séries">
                    {TUILES_SERIES.map((t) => (
                      <button key={t.cle} type="button" role="tab" aria-selected={serie === t.cle} onClick={() => aller('series', { serie: t.cle })}
                        className={cn('relative rounded-2xl bg-gradient-to-br p-1.5 text-slate-900 flex flex-col items-center justify-center gap-0.5 min-h-[64px] border-2 transition active:scale-95',
                          COULEUR_TUILE[t.cle], serie === t.cle ? 'border-amber-500 ring-2 ring-amber-300 shadow-lg' : 'border-white/70')}>
                        <span className="text-2xl leading-none">{t.emoji}</span>
                        <span className="text-[10px] sm:text-xs font-extrabold leading-tight text-center">{t.titre}</span>
                      </button>
                    ))}
                  </div>
                  {serie === 'reveil'
                    ? <ReveilTroisGestes gestes={gestes} userId={user?.id ?? null} isAdmin={isAdmin} ambiance={ambiance} onEditer={(g) => editerGeste(g)} />
                    : serie === 'matin' || serie === 'soir'
                      ? <SerieGestes key={serie} serie={serie} gestes={gestes} userId={user?.id ?? null} isAdmin={isAdmin} ambiance={ambiance} onEditer={(g) => editerGeste(g)} />
                      : <Bibliotheque key={serie} momentFixe={serie} items={itemsVus} isAdmin={isAdmin} ambiance={ambiance} onFaire={faire} onEditer={(i) => editerItem(i)} onNouveau={(m) => editerItem(null, m)} />}
                </div>
              )}

              {onglet === 'apres' && (
                <div className={cn('rounded-3xl border p-3 sm:p-4 space-y-2', nuit ? 'bg-white/5 border-white/15' : 'bg-white/45 border-white')}>
                  <h2 className="text-lg sm:text-xl font-black">{apresIntro?.titre ?? 'Après la prière'}{apresIntro?.consigne && <span className="font-semibold"> · {apresIntro.consigne}</span>}</h2>
                  {apres ? (
                    <Chapelet key={apres.id} etapes={apres.compteur!} merite={apres.merite} source={apres.source} degre={apres.degre} divergence={apres.degre_divergence} ambiance={ambiance}
                      onFini={(n) => void fini({ moment: 'apres_priere', cle: 'apres_priere' }, n)} />
                  ) : <p className="font-bold">🛠️ En cours de mise à jour</p>}
                  {isAdmin && apres && <button type="button" onClick={() => editerGeste(apres)} className="text-sm font-bold underline">✏️ Modifier les étapes</button>}
                  {(() => { const it = items.find((i) => i.cle === 'istighfar_apres_priere' && i.visible); return it ? (
                    <details className={cn('rounded-2xl border p-2', pastille)}><summary className="cursor-pointer text-sm font-bold">🤲 Juste après le salâm</summary>
                      <TexteDhikr arabe={it.arabe} phonetique={it.phonetique} sens={it.sens} ambiance={nuit ? ambiance : { ...ambiance, texte: '#13254a' }} />
                      <p className="text-xs text-center mt-1">{it.merite} — <b>{it.source}</b> <PastilleSource source={it.source} degre={it.degre} divergence={it.degre_divergence} compact /></p></details>) : null; })()}
                </div>
              )}

              {onglet === 'biblio' && <Bibliotheque tuiles={['reveil', 'repas', 'tous']} items={itemsVus} isAdmin={isAdmin} ambiance={ambiance} onFaire={faire} onEditer={(i) => editerItem(i)} onNouveau={(m) => editerItem(null, m)} />}
              {onglet === 'reglages' && isAdmin && <ReglagesDhikr gestes={gestes} ambiance={ambiance} onEditer={(g) => editerGeste(g)} onNouveau={(s) => editerGeste(null, s)} />}
            </section>
          )}

          {/* ✏️ Zones de contenu libres de la carte (texte, images, vidéos, PDF, audio), comme sur les autres cartes */}
          <div className={cn('rounded-3xl', nuit ? 'text-white' : 'text-slate-900')}>
            <ZonesContenu cible="carte:dhikr" isAdmin={isAdmin} libelle="Carte Dhikr" />
          </div>
        </div>
      </FondDhikr>
      {messageApres && <MessageApresPriere onFermer={fermerMessageApres} />}
      {edition && (
        <EditeurFiche ouvert titre={edition.titre} table={edition.table} ligne={edition.ligne} defaut={edition.defaut} champs={edition.champs}
          corbeille={edition.corbeille} userId={user?.id ?? null} onFermer={() => setEdition(null)}
          libelle={(l) => String(l.titre ?? l.question ?? 'Dhikr')} />
      )}
    </AppLayout>
  );
}
