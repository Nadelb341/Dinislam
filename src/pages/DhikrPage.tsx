import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Pencil } from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useTitreCarte } from '@/hooks/useTitreCarte';
import { useAccesPetits } from '@/hooks/usePetits';
import { envoyerCarnetUneFois, noterDhikr, useDhikrGestes, useDhikrItems } from '@/hooks/useDhikr';
import { ZonesContenu } from '@/components/shared/ZonesContenu';
import { FondDhikr, IMAGE_FOND_DHIKR, StylesDhikr, useAmbiance } from '@/components/dhikr/Ambiance';
import { Chapelet, type EtapeChapelet } from '@/components/dhikr/Chapelet';
import { SerieGestes } from '@/components/dhikr/Series';
import { TitreDhikr } from '@/components/dhikr/TitreDhikr';
import { Bibliotheque } from '@/components/dhikr/Bibliotheque';
import { ReglagesDhikr } from '@/components/dhikr/ReglagesDhikr';
import { DhikrPetits } from '@/components/dhikr/DhikrPetits';
import { CHAMPS_GESTE, CHAMPS_ITEM, EditeurFiche, type Champ } from '@/components/dhikr/EditeurDhikr';
import { QUOTIDIENS, type MomentCarnet } from '@/lib/dhikr';
import { TUILES_ACCUEIL_DHIKR, tuilesDuJour, type TuileDhikr } from '@/lib/tuilesDhikr';
import { Joumoua } from '@/components/dhikr/Joumoua';
import { useRetourInterne } from '@/lib/retourCarte';
import type { TrashItemType } from '@/lib/trash';
import { cn } from '@/lib/utils';
import type { DhikrGeste, DhikrItem, SerieDhikr } from '@/data/dhikrContenu';

/**
 * 📿 La carte « Dhikr » (Nadia, 2026-11-27 ; RÉORGANISÉE le 03/12 : « des élèves ne comprennent pas comment fonctionne la carte »).
 * Page d'accueil de la carte = l'image « L'invocation, c'est l'adoration » puis UNIQUEMENT des tuiles (liste : lib/tuilesDhikr.ts) :
 * Dhikr du jour (33 · 33 · 33 + 1, enchaînés), Astaghfirou-llâh ×100, Dhikr du matin, Dhikr du soir, Soubhâna-llâhi wa bihamdihi ×100,
 * Lâ hawla ×33, Lâ ilâha illa-llâh ×100 et ×10, Sayyid al-istighfâr ×1, Les deux paroles légères ×33, Pardon, Force.
 * Le chapelet n'est plus sur l'accueil de la carte : seulement à l'intérieur de chaque tuile, avec le bon décompte (0/33, 0/100, 0/10, 1 perle…).
 * Retirés le 03/12 : menu « Tous les dhikrs », Bibliothèque (élèves), Réveil ; « Après la prière » est dans la carte Prière.
 * L'enseignante garde ⚙️ Réglages (gestes des séries) et ✏️ Tous les dhikr (modifier / ajouter).
 * Liens directs : ?onglet=tuile&t=<clé> · ?onglet=series&serie=soir · ?onglet=chapelet&dhikr=astaghfirullah (anciens liens, toujours valables).
 * Hors ligne : tout marche (contenu = dernière copie, sinon la copie de secours du code ; compteur, carnet, séries gardés sur l'appareil).
 */
type Vue = 'accueil' | 'tuile' | 'reglages' | 'gestion';
type Edition = { titre: string; table: string; ligne: Record<string, unknown> | null; defaut: Record<string, unknown>; champs: Champ[]; corbeille: TrashItemType };
interface EnCours { titre: string; etapes: EtapeChapelet[]; merite: string | null; source: string | null; degre?: string | null; divergence?: string | null; cle: string | null }

const etapesDe = (it: DhikrItem): EtapeChapelet[] => [{ titre: it.titre, arabe: it.arabe ?? '', phonetique: it.phonetique ?? '', sens: it.sens ?? '', nombre: Math.max(1, it.nombre), cle: it.cle }];

/** 🕌 L'image d'en-tête de la carte (Nadia, 03/12) : « L'invocation, c'est l'adoration » (At-Tirmidhî 2969, hasan sahih) */
const IMAGE_INVOCATION = '/images/dhikr/invocation-adoration-2.jpg';

export default function DhikrPage() {
  const { user, isAdmin } = useAuth();
  const titre = useTitreCarte('/module/dhikr', 'Dhikr');
  const ambiance = useAmbiance();
  const petits = useAccesPetits(user?.id, isAdmin);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  // Ancien lien (notifications, favoris) : /module/dhikr?onglet=apres → la carte Prière
  useEffect(() => { if (params.get('onglet') === 'apres') navigate('/priere?apres=1', { replace: true }); }, [params, navigate]);

  const { items } = useDhikrItems();
  const { gestes } = useDhikrGestes();
  // 📒 Le carnet déjà sur l'appareil part aussi en base (une fois par visite) : l'enseignante le voit dans la fiche de l'élève
  useEffect(() => { envoyerCarnetUneFois(user?.id); }, [user?.id]);
  const itemsVus = useMemo(() => (isAdmin ? items : items.filter((i) => i.visible)), [items, isAdmin]);
  const [enCours, setEnCours] = useState<EnCours | null>(null);
  const [edition, setEdition] = useState<Edition | null>(null);
  // ⬅️ Un dhikr ouvert dans Pardon / Force (pas dans l'adresse) : le « Retour » fixe le ferme d'abord
  useRetourInterne(enCours !== null, () => setEnCours(null));

  // 🧭 Quelle vue ? (les anciens liens ?onglet=series&serie=… et ?onglet=chapelet&dhikr=… mènent à la bonne tuile)
  const ongletUrl = params.get('onglet');
  const cleTuile = ongletUrl === 'tuile' ? params.get('t')
    : ongletUrl === 'series' ? params.get('serie')
    : ongletUrl === 'chapelet' ? (TUILES_ACCUEIL_DHIKR.find((t) => t.type === 'item' && t.item === params.get('dhikr'))?.cle ?? null)
    : null;
  const tuile: TuileDhikr | undefined = TUILES_ACCUEIL_DHIKR.find((t) => t.cle === cleTuile);
  const vue: Vue = ongletUrl === 'reglages' && isAdmin ? 'reglages' : ongletUrl === 'gestion' && isAdmin ? 'gestion' : tuile ? 'tuile' : 'accueil';
  const ouvrir = (t: TuileDhikr) => { setEnCours(null); setParams({ onglet: 'tuile', t: t.cle }); window.scrollTo({ top: 0 }); };
  // ⬅️ 04/12 (Nadia) : en revenant d'un dhikr (« Retour »), on retombe DIRECTEMENT sur les tuiles (pas sur l'image) ;
  // en arrivant depuis l'accueil de l'appli, on voit d'abord l'image (la page s'ouvre en haut, comme toujours).
  const tuilesRef = useRef<HTMLElement | null>(null);
  const vueAvant = useRef(vue);
  useEffect(() => {
    const avant = vueAvant.current;
    vueAvant.current = vue;
    if (vue === 'accueil' && avant !== 'accueil') {
      requestAnimationFrame(() => tuilesRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' as ScrollBehavior }));
    }
  }, [vue]);

  const apres = gestes.find((g) => g.serie === 'apres_priere' && g.genre === 'geste' && g.visible && g.compteur?.length);
  const itemDe = (cle?: string) => itemsVus.find((i) => i.cle === cle);

  const faire = (it: DhikrItem) => {
    if (it.cle === 'apres_priere') { navigate('/priere?apres=1'); return; }
    setEnCours({ titre: it.titre, etapes: etapesDe(it), merite: it.merite, source: it.source, degre: it.degre, divergence: it.degre_divergence, cle: it.cle });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const fini = async (cle: string | null, moment: MomentCarnet, nombre: number) => {
    const quotidien = cle && (QUOTIDIENS as readonly string[]).includes(cle) ? `quotidien:${cle}` : undefined;
    await noterDhikr(user?.id, { moment, nombre, journee: quotidien,
      dhikr: { cle: cle ?? 'chapelet', titre: (cle && items.find((i) => i.cle === cle)?.titre) || (cle === 'apres_priere' ? 'Dhikr du jour' : 'Chapelet') } });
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

  /** Le contenu d'une tuile ouverte */
  const contenuTuile = (t: TuileDhikr) => {
    if (t.type === 'jour') {
      return apres ? (
        <Chapelet key={apres.id} etapes={apres.compteur!} merite={apres.merite} source={apres.source} degre={apres.degre} divergence={apres.degre_divergence} ambiance={ambiance}
          onFini={(n) => void fini('apres_priere', 'libre', n)} />
      ) : <p className="font-bold">🛠️ En cours de mise à jour</p>;
    }
    if (t.type === 'joumoua') return <Joumoua ambiance={ambiance} isAdmin={isAdmin} />;
    if (t.type === 'serie') return <SerieGestes key={t.serie} serie={t.serie!} gestes={gestes} userId={user?.id ?? null} isAdmin={isAdmin} ambiance={ambiance} onEditer={(g) => editerGeste(g)} />;
    if (t.type === 'moment') {
      return enCours ? (
        <div className="space-y-2">
          <button type="button" onClick={() => setEnCours(null)} className={cn('rounded-full border px-3 py-1.5 text-sm font-bold', pastille)}>‹ {t.titre}</button>
          <TitreDhikr niveau={3} arabe={enCours.etapes[0]?.arabe && enCours.etapes[0].arabe.length <= 40 ? enCours.etapes[0].arabe : null}>{enCours.titre}</TitreDhikr>
          <Chapelet key={enCours.cle ?? enCours.titre} etapes={enCours.etapes} merite={enCours.merite} source={enCours.source} degre={enCours.degre} divergence={enCours.divergence} ambiance={ambiance}
            onFini={(n) => void fini(enCours.cle, 'libre', n)} onTerminer={() => setEnCours(null)} />
        </div>
      ) : <Bibliotheque key={t.moment} momentFixe={t.moment} items={itemsVus} isAdmin={isAdmin} ambiance={ambiance} onFaire={faire} onEditer={(i) => editerItem(i)} onNouveau={(m) => editerItem(null, m)} />;
    }
    const it = itemDe(t.item);
    if (!it) return <p className="font-bold">🛠️ En cours de mise à jour</p>;
    return (
      <div className="space-y-2">
        {isAdmin && <button type="button" onClick={() => editerItem(it)} className="inline-flex items-center gap-1 text-sm font-bold underline"><Pencil className="h-3.5 w-3.5" /> Modifier ce dhikr</button>}
        <Chapelet key={it.id} etapes={etapesDe(it)} merite={it.merite} source={it.source} degre={it.degre} divergence={it.degre_divergence} ambiance={ambiance}
          onFini={(n) => void fini(it.cle, 'libre', n)} />
      </div>
    );
  };

  return (
    <AppLayout title={titre} sansFondEcran={!!IMAGE_FOND_DHIKR}>
      <StylesDhikr />
      <FondDhikr ambiance={ambiance}>
        <div className="px-3 pb-3 pt-0 sm:px-5 sm:pb-5 max-w-5xl mx-auto space-y-3">
          {/* Le bandeau */}
          {/* Avec l'image de fond, son bandeau dessiné sert de titre (Nadia, 27/11) : le titre écrit reste pour les lecteurs d'écran seulement */}
          <header className={IMAGE_FOND_DHIKR ? 'sr-only' : 'pt-1 pr-24 sm:pr-40'}>
            <p dir="rtl" lang="ar" className="font-arabic text-2xl font-bold" style={{ color: ambiance.or }}>الذِّكْر</p>
            <h1 className="text-2xl sm:text-3xl font-black [overflow-wrap:anywhere]">📿 {titre}</h1>
            <p className="text-sm font-semibold" style={{ color: ambiance.doux }}>Se souvenir d'Allah, avec le cœur et la langue.</p>
          </header>


          {vue !== 'accueil' && (
            /* 04/12 (Nadia) : titre centré, « cartouche crème » + le nom en arabe doré au-dessus (choix 1 + 8) ;
               03/12 : le « Retour » fixe commun (en haut à gauche) ramène à l'accueil de la carte */
            <TitreDhikr arabe={vue === 'tuile' ? tuile?.arabe : null}>
              {vue === 'tuile' && tuile ? `${tuile.emoji} ${tuile.titre}` : vue === 'reglages' ? '⚙️ Réglages' : '✏️ Tous les dhikr'}
            </TitreDhikr>
          )}

          {vue === 'accueil' && (
            <>
              {/* 🕌 03/12 (Nadia) : l'image au-dessus des tuiles ; 04/12 : RÉTRÉCIE (≈ 2/3 de la largeur, d'après le rectangle de Nadia),
                  au même endroit, centrée */}
              <img src={IMAGE_INVOCATION} alt="Le Prophète ﷺ a dit : « L'invocation, c'est l'adoration. » At-Tirmidhî 2969, hasan sahih."
                className="block w-[66%] max-w-md mx-auto rounded-2xl border-2 border-[#e3c48a] shadow-md" />
              {/* Les tuiles : 2 par ligne sur téléphone, 3 sur tablette / ordinateur */}
              <nav ref={tuilesRef} aria-label="Les dhikr" className="scroll-mt-20 grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-3xl mx-auto">
                {tuilesDuJour(new Date()).map((t) => (
                  <button key={t.cle} type="button" onClick={() => ouvrir(t)}
                    className={cn('min-w-0 rounded-3xl border-2 border-white/80 bg-gradient-to-br p-2.5 text-slate-900 shadow-[0_3px_12px_rgba(120,80,30,.2)] flex flex-col items-center justify-center gap-1 min-h-[112px] text-center transition active:scale-95', t.couleur,
                      // 🕌 le vendredi, la tuile « Jour du Vendredi » brille (doré)
                      t.type === 'joumoua' && new Date().getDay() === 5 && 'dhk-clignote border-[#e3b341]')}>
                    <span className="text-3xl leading-none" aria-hidden>{t.emoji}</span>
                    <span className="text-sm sm:text-base font-black leading-tight [overflow-wrap:anywhere] [hyphens:none]">{t.titre}</span>
                    {t.compte && <span className="rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-extrabold text-[#6b4200]">{t.compte}</span>}
                  </button>
                ))}
              </nav>
              {isAdmin && (
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" onClick={() => setParams({ onglet: 'gestion' })} className={cn('rounded-full border px-3 py-1.5 text-xs font-bold', pastille)}>✏️ Tous les dhikr (toi seulement)</button>
                  <button type="button" onClick={() => setParams({ onglet: 'reglages' })} className={cn('rounded-full border px-3 py-1.5 text-xs font-bold', pastille)}>⚙️ Réglages</button>
                </div>
              )}
            </>
          )}

          {vue === 'tuile' && tuile && <section>{contenuTuile(tuile)}</section>}
          {vue === 'reglages' && <ReglagesDhikr gestes={gestes} ambiance={ambiance} onEditer={(g) => editerGeste(g)} onNouveau={(s) => editerGeste(null, s)} />}
          {vue === 'gestion' && (enCours ? (
            <Chapelet key={enCours.cle ?? enCours.titre} etapes={enCours.etapes} merite={enCours.merite} source={enCours.source} degre={enCours.degre} divergence={enCours.divergence} ambiance={ambiance} onTerminer={() => setEnCours(null)} />
          ) : <Bibliotheque tuiles={['tous']} items={itemsVus} isAdmin={isAdmin} ambiance={ambiance} onFaire={faire} onEditer={(i) => editerItem(i)} onNouveau={(m) => editerItem(null, m)} />)}

          {/* ✏️ Zones de contenu libres de la carte (texte, images, vidéos, PDF, audio), comme sur les autres cartes */}
          <div className={cn('rounded-3xl', nuit ? 'text-white' : 'text-slate-900')}>
            <ZonesContenu cible="carte:dhikr" isAdmin={isAdmin} libelle="Carte Dhikr" />
          </div>
        </div>
      </FondDhikr>
      {edition && (
        <EditeurFiche ouvert titre={edition.titre} table={edition.table} ligne={edition.ligne} defaut={edition.defaut} champs={edition.champs}
          corbeille={edition.corbeille} userId={user?.id ?? null} onFermer={() => setEdition(null)}
          libelle={(l) => String(l.titre ?? l.question ?? 'Dhikr')} />
      )}
    </AppLayout>
  );
}
