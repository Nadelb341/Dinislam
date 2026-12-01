import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useAccesPetits, useReglage } from '@/hooks/usePetits';
import { useVillePriere } from '@/hooks/useVillePriere';
import { getSavedMethod, usePrayerTimesCity } from '@/hooks/usePrayerTimesCity';
import { calques, EVT_MODE_FOND, fondDuJour, FONDS_SAISONS, lireModeFond, REGLAGE_FONDS_DEFAUT, svgFond, nuitClaire, voileFond, type Fond, type ReglageFonds } from '@/lib/fondsEcran';
import { saisonDuJour } from '@/lib/saisons';
import { useEssaiFond } from '@/lib/essaiFond';

/** Voile du couchant (pêche → rose → violet) et de l'aube (rose → crème) */
export const VOILE_COUCHANT = 'linear-gradient(180deg, #ffb38a 0%, #f7a8a8 45%, #9b7fd6 100%)';
export const VOILE_AUBE = 'linear-gradient(180deg, #f5c3b4 0%, #fff0d6 100%)';

/** Les calques d'un fond (jour, nuit, voile) : sert au vrai fond ET aux aperçus de l'enseignante */
export function CalquesFond({ jour, nuit, opNuit, voile, aube, uid, vendredi }: {
  jour: Fond | null; nuit: Fond | null; opNuit: number; voile: number; aube: boolean; uid: string; vendredi: boolean;
}) {
  const svgJour = useMemo(() => (jour ? svgFond(jour, `${uid}j`, vendredi) : ''), [jour, uid, vendredi]);
  const svgNuit = useMemo(() => (nuit ? svgFond(nuit, `${uid}n`) : ''), [nuit, uid]);
  const base = jour ?? nuit;
  return (
    <>
      {base && <div className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: jour ? svgJour : svgNuit }} />}
      {jour && nuit && opNuit > 0 && <div className="absolute inset-0 [&>svg]:h-full [&>svg]:w-full transition-opacity duration-1000" style={{ opacity: opNuit }} dangerouslySetInnerHTML={{ __html: svgNuit }} />}
      {voile > 0 && <div className="absolute inset-0 transition-opacity duration-1000" style={{ background: aube ? VOILE_AUBE : VOILE_COUCHANT, opacity: voile, mixBlendMode: 'soft-light' }} />}
    </>
  );
}

/**
 * Les 2 images d'une saison (jour / nuit) ; la nuit se pose en fondu par-dessus le jour.
 * 01/12 (Nadia : « TOUTE l'image de haut en bas », puis « UN SEUL décor, en un seul exemplaire ») : UNE seule image, entière
 * du bas de l'en-tête jusqu'au-dessus du menu du bas.
 *  - Téléphone / écran en hauteur : 01/12 soir (proposition 3 choisie par Nadia, images carrées) : l'image EN ENTIER sur toute
 *    la largeur, en haut ; en dessous, la couleur du bas de l'image (`basJour` / `basNuit`), avec un fondu. Fond FIGÉ (fixed).
 *  - Écran large (ordinateur, tablette en largeur) : l'image au centre, en entier ; les côtés prennent les couleurs de ses
 *    bords (`bordsJour` / `bordsNuit`), avec un fondu doux. ⛔ Jamais d'image répétée (refusé : plusieurs lunes, plusieurs
 *    mosquées), ni de côtés flous, ni d'image coupée en bas.
 */
export function ImagesSaison({ jour, nuit, basJour, basNuit, bordsJour, bordsNuit, opNuit, voile }: {
  jour: string; nuit: string; basJour: string; basNuit: string; bordsJour: string[]; bordsNuit: string[]; opNuit: number; voile?: number;
}) {
  const [zone, setZone] = useState({ haut: 0, large: false });
  useEffect(() => {
    const entete = document.querySelector('header');
    const maj = () => {
      const haut = entete ? entete.offsetHeight : 0;
      const menu = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--menu-bas')) || 0;
      const large = window.innerWidth / Math.max(1, window.innerHeight - haut - menu) > 0.75;
      setZone((z) => (z.haut === haut && z.large === large ? z : { haut, large }));
    };
    maj();
    const ro = entete && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(maj) : null;
    if (entete) ro?.observe(entete);
    window.addEventListener('resize', maj);
    const t = window.setTimeout(maj, 800);
    return () => { ro?.disconnect(); window.removeEventListener('resize', maj); window.clearTimeout(t); };
  }, []);
  const fondu = (sens: '90deg' | '180deg') => {
    const m = sens === '90deg' ? 'linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent)' : 'linear-gradient(180deg, #000 86%, transparent)';
    return { maskImage: m, WebkitMaskImage: m };
  };
  const couche = (url: string, bas: string, bords: string[]) => (
    <div className="absolute left-0 right-0" style={{ top: zone.haut, bottom: 'var(--menu-bas, 0px)', backgroundColor: bas, backgroundImage: zone.large ? `linear-gradient(180deg, ${bords.join(', ')})` : undefined }}>
      {zone.large ? (
        <img src={url} alt="" draggable={false} className="absolute inset-y-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 select-none" style={fondu('90deg')} />
      ) : (
        <img src={url} alt="" draggable={false} className="absolute left-0 top-0 h-auto w-full select-none" style={fondu('180deg')} />
      )}
    </div>
  );
  return (
    <>
      {couche(jour, basJour, bordsJour)}
      <div className="absolute inset-0 transition-opacity duration-1000" style={{ opacity: opNuit }}>{couche(nuit, basNuit, bordsNuit)}</div>
      <div className="absolute inset-0" style={{ backgroundImage: voileFond(voile, opNuit >= 0.5) }} />
    </>
  );
}

/**
 * 🖼️ Le fond d'écran derrière toute l'appli (Nadia, 22/11) : tout-petits ou grands, jour → couchant → nuit → aube selon
 * les heures de prière de SA ville ; un fond différent chaque jour parmi ceux que l'enseignante garde actifs.
 * Chaque appareil peut choisir « animé / fixe / sans fond » (Paramètres). Mode sombre du téléphone : toujours la nuit.
 */
export function FondEcran() {
  const { user, isAdmin } = useAuth();
  const acces = useAccesPetits(user?.id, isAdmin);
  const { valeur: r } = useReglage<ReglageFonds>('fonds_ecran', REGLAGE_FONDS_DEFAUT);
  const [mode, setMode] = useState(lireModeFond());
  // 👀 Essai d'un fond de saison par l'enseignante (sur son appareil seulement, 15 min)
  const essai = useEssaiFond();
  const { ville } = useVillePriere();
  const { prayerTimes } = usePrayerTimesCity(ville, getSavedMethod());
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [sombre, setSombre] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60_000); return () => clearInterval(t); }, []);
  useEffect(() => { const f = () => setMode(lireModeFond()); window.addEventListener(EVT_MODE_FOND, f); return () => window.removeEventListener(EVT_MODE_FOND, f); }, []);
  useEffect(() => {
    const o = new MutationObserver(() => setSombre(document.documentElement.classList.contains('dark')));
    o.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => o.disconnect();
  }, []);

  const petits = acces.aAccueil;
  const jourDate = new Date(maintenant);
  const jour = fondDuJour(petits ? 'jp' : 'jg', r.actifs, jourDate);
  const nuit = fondDuJour(petits ? 'np' : 'ng', r.actifs, jourDate);
  // 🍂 Fonds des saisons (Nadia, 28/11) : allumés sauf si l'enseignante les coupe ; la saison suit la date, toute seule
  const saison = essai ? FONDS_SAISONS[essai.saison]
    : r.saison !== false ? FONDS_SAISONS[saisonDuJour(jourDate) as keyof typeof FONDS_SAISONS] : null;
  const actif = !!user && (!!essai || (r.actif && mode !== 'aucun' && !!(saison || jour || nuit)));

  const minuit = new Date(jourDate); minuit.setHours(0, 0, 0, 0);
  const fajr = prayerTimes?.fajrDate.getTime() ?? minuit.getTime() + 6 * 3600_000;
  const maghrib = prayerTimes?.maghribDate.getTime() ?? minuit.getTime() + 18 * 3600_000;
  const c = sombre ? { nuit: 1, voile: 0, moment: 'nuit' as const } : calques(maintenant, fajr, maghrib);
  const opNuit = essai ? (essai.moment === 'nuit' ? 1 : 0) : saison ? (c.nuit >= 0.5 ? 1 : 0) : jour ? c.nuit : 1;
  const voile = !saison && jour && nuit ? c.voile : 0;
  // 🌙 Fond de nuit avec l'appli en clair : les textes posés directement sur le fond passent en clair (sinon « Retour »,
  // titres et phrases grises deviennent invisibles, Nadia 24/11). Les cartes gardent leurs couleurs (index.css).
  // 01/12 : nuit des saisons éclaircie par le voile (≥ 55 %) → fond clair → textes foncés comme le jour
  const nuitVisible = actif && opNuit >= 0.5 && !(saison && nuitClaire(r.voile));

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle('fond-actif', actif);
    html.classList.toggle('fond-anime', actif && mode === 'anime');
    html.classList.toggle('fond-nuit', nuitVisible);
    return () => { html.classList.remove('fond-actif', 'fond-anime', 'fond-nuit'); };
  }, [actif, mode, nuitVisible]);
  if (!actif) return null;

  return (
    <div aria-hidden className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
      {saison ? <ImagesSaison jour={saison.jour} nuit={saison.nuit} basJour={saison.basJour} basNuit={saison.basNuit} bordsJour={saison.bordsJour} bordsNuit={saison.bordsNuit} opNuit={opNuit} voile={r.voile} />
        : <CalquesFond jour={jour} nuit={nuit} opNuit={opNuit} voile={voile} aube={c.moment === 'aube'} uid="fe" vendredi={jourDate.getDay() === 5} />}
    </div>
  );
}
