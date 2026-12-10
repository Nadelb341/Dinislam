/**
 * 📿 Carte « Dhikr » (Nadia, 2026-11-27) : toute la logique SANS écran (testée dans dhikr.test.ts).
 * - le compteur du chapelet (plusieurs étapes qui s'enchaînent, tours) et le petit mot d'encouragement ;
 * - le carnet de la semaine (remis à zéro le dimanche soir à minuit, heure de l'appareil ; on garde SEULEMENT la semaine passée) ;
 * - la petite carte « Dhikr du moment » de l'accueil (selon l'heure et ce qui est déjà fait) ;
 * - tout ce qui est gardé sur l'appareil (marche sans réseau).
 */

// ─── Le chapelet ───────────────────────────────────────────────────────────────
export interface EtapeCompte { nombre: number }
export interface EtatCompteur { etape: number; compte: number; tour: number; fini: boolean }
export type Evenement = 'perle' | 'etape' | 'fini' | 'rien';

export const compteurDepart = (): EtatCompteur => ({ etape: 0, compte: 0, tour: 1, fini: false });

/**
 * Une perle de plus. Une étape pleine passe à la suivante toute seule (« etape ») ; la dernière pleine = « fini ».
 * Après « fini », une perle de plus recommence un nouveau tour (Tour : 2…).
 */
export function avancer(e: EtatCompteur, etapes: EtapeCompte[]): { etat: EtatCompteur; evt: Evenement } {
  if (!etapes.length) return { etat: e, evt: 'rien' };
  if (e.fini) return { etat: { etape: 0, compte: 1, tour: e.tour + 1, fini: etapes.length === 1 && etapes[0].nombre <= 1 }, evt: 'perle' };
  const max = Math.max(1, etapes[e.etape]?.nombre ?? 1);
  const compte = e.compte + 1;
  if (compte < max) return { etat: { ...e, compte }, evt: 'perle' };
  if (e.etape < etapes.length - 1) return { etat: { ...e, etape: e.etape + 1, compte: 0 }, evt: 'etape' };
  return { etat: { ...e, compte, fini: true }, evt: 'fini' };
}

/** Une perle en arrière (en cas d'erreur de doigt) */
export function reculer(e: EtatCompteur, etapes: EtapeCompte[]): EtatCompteur {
  if (e.fini) return { ...e, fini: false, compte: Math.max(0, e.compte - 1) };
  if (e.compte > 0) return { ...e, compte: e.compte - 1 };
  if (e.etape > 0) return { ...e, etape: e.etape - 1, compte: Math.max(0, (etapes[e.etape - 1]?.nombre ?? 1) - 1) };
  return e;
}

/** Nombre total de perles déjà comptées (toutes étapes) */
export const totalCompte = (e: EtatCompteur, etapes: EtapeCompte[]) =>
  etapes.slice(0, e.etape).reduce((s, x) => s + x.nombre, 0) + e.compte;

/**
 * 📿 Le chapelet en CERCLE : la perle à compter en doré.
 * 01/12 (Nadia) : 33 perles (avant : 11) ; la 11ᵉ, la 22ᵉ et la 33ᵉ sont des perles DORÉES (repères, `estPerleRepere`).
 * 33 = 1 tour ; 100 = 4 tours (le dernier n'a qu'1 perle) ; 34 = 2 tours ; moins de 33 = autant de perles que de fois.
 */
export const PERLES_PAR_TOUR = 33;
/** Les perles repères (dorées) : toutes les 11 perles, seulement sur le grand chapelet de 33 */
export const REPERE_TOUTES_LES = 11;
/**
 * 04/12 (Nadia) : la perle EN HAUT (« midi » sur une montre) est la 33ᵉ, et la 1ʳᵉ est juste après elle (sens des aiguilles).
 * La perle n° k est donc à la place k % parTour (place 0 = en haut). Repères dorés : places 0, 11, 22 = la 33ᵉ, la 11ᵉ, la 22ᵉ
 * (avant, la 1ʳᵉ était en haut et Nadia voyait dorées « la 10ᵉ, la 21ᵉ et la 32ᵉ » en comptant depuis midi).
 */
export const placePerle = (numero: number, parTour: number) => ((numero % parTour) + parTour) % parTour;
export const estPerleRepere = (place: number, parTour: number) => parTour === PERLES_PAR_TOUR && place % REPERE_TOUTES_LES === 0;

/**
 * 10/12 (Nadia) : place de la perle ALLUMÉE = celle du dernier dhikr dit (« 11/33 » → la 1ʳᵉ perle dorée, « 33/33 » → celle
 * d'en haut). Avant, c'était la perle SUIVANTE : Nadia voyait « 10/33 » sur la perle dorée. À 0 : la perle d'en haut (départ).
 */
export function perleAllumee(compte: number, nombre: number) {
  return placePerle(Math.min(compte, Math.max(1, nombre)), etatCercle(compte, nombre).parTour);
}

/** Où en est le cercle : nombre de perles du cercle, tour en cours, perle à compter, perles utiles dans ce tour */
export function etatCercle(compte: number, nombre: number) {
  const n = Math.max(1, nombre);
  const parTour = Math.min(PERLES_PAR_TOUR, n);
  const tours = Math.ceil(n / parTour);
  const fini = compte >= n;
  const tour = fini ? tours : Math.floor(compte / parTour) + 1;
  const position = fini ? parTour : compte % parTour;
  const utiles = tour === tours ? n - (tours - 1) * parTour : parTour;
  return { parTour, tours, tour, position, utiles, fini };
}

/** Les chapelets au choix (n° de la page de choix de Nadia ; « Cristal » et « Floral » non retenus) */
export const CHAPELETS = [
  { cle: 'traditionnel', titre: 'Traditionnel' },
  { cle: 'nacre', titre: 'Nacré' },
  { cle: 'emeraude', titre: 'Émeraude' },
  { cle: 'dore', titre: 'Doré' },
  { cle: 'turquoise', titre: 'Turquoise' },
  { cle: 'bois', titre: 'Bois' },
  { cle: 'minimaliste', titre: 'Minimaliste' },
  { cle: 'celeste', titre: 'Céleste' },
] as const;
export type CleChapelet = (typeof CHAPELETS)[number]['cle'];
export const CHAPELET_PAR_DEFAUT: CleChapelet = 'nacre';

/** Mode automatique : temps entre 2 perles à la vitesse ×1 (×0,5 = un peu plus lent : × 1,5, Nadia 28/11) */
export const INTERVALLE_AUTO_DEFAUT = 1600;
/**
 * Dhikr qui ont leur propre temps en automatique, selon la longueur de la phrase (Nadia, 28/11, à ×1) :
 * « Lâ ilâha illa-llâhou wahdahou lâ charîka lah… » (100 et 10 fois) = 12 s ; « Soubhâna-llâhi wa bihamdihi »,
 * « Lâ hawla wa lâ qouwwata illâ billâh » et « Hasbouna-llâhou wa ni'ma-l-wakîl » = 3 s ; tous les autres = 1,6 s.
 */
export const INTERVALLES_AUTO_PAR_DHIKR: Record<string, number> = {
  tahlil_100: 12000, tahlil_10: 12000,
  subhanallah_wabihamdihi: 3000, hawqala: 3000, hasbunallah: 3000,
  // 04/12 : les 3 sourates des séries ont chacune leur perle et le temps de leur récitation (lib/gestesSeries.ts › gesteEnEtapes)
};
export const RALENTI_X05 = 1.5;
export const intervalleAuto = (vitesse: 0.5 | 1, cle?: string | null) => {
  const base = (cle && INTERVALLES_AUTO_PAR_DHIKR[cle]) || INTERVALLE_AUTO_DEFAUT;
  return vitesse === 1 ? base : Math.round(base * RALENTI_X05);
};

// ─── Le temps (heure de l'appareil) ─────────────────────────────────────────────
export const cleJour = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const depuisCle = (k: string) => { const [a, m, j] = k.split('-').map(Number); return new Date(a, m - 1, j); };

/** Lundi 00:00 de la semaine de d (la semaine se termine le dimanche soir à minuit) */
export function lundiDe(d: Date): Date {
  const l = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const ecart = (l.getDay() + 6) % 7; // lundi = 0 … dimanche = 6
  l.setDate(l.getDate() - ecart);
  return l;
}
export const cleSemaine = (d: Date) => cleJour(lundiDe(d));
const semaineSuivante = (k: string) => { const d = depuisCle(k); d.setDate(d.getDate() + 7); return cleJour(d); };

// ─── G · Le carnet ──────────────────────────────────────────────────────────────
export type MomentCarnet = 'matin' | 'soir' | 'reveil' | 'apres_priere' | 'libre' | 'defi';
/** parDhikr (27/11, carnet visible de l'enseignante) : clé du dhikr → { titre, nombre } ; absent sur les anciens jours */
export interface JourCarnet { total: number; moments: MomentCarnet[]; parDhikr?: Record<string, { titre: string; nombre: number }> }
export interface SemaineCarnet { semaine: string; jours: Record<string, JourCarnet> }
export interface Carnet { courante: SemaineCarnet; precedente: SemaineCarnet | null }

export const carnetVide = (maintenant: Date): Carnet => ({ courante: { semaine: cleSemaine(maintenant), jours: {} }, precedente: null });

/** Remet le carnet à l'heure : nouvelle semaine → l'ancienne devient « la semaine passée » (seulement si elle est juste avant) */
export function carnetALHeure(c: Carnet | null | undefined, maintenant: Date): Carnet {
  if (!c?.courante?.semaine) return carnetVide(maintenant);
  const s = cleSemaine(maintenant);
  if (c.courante.semaine === s) return c;
  if (c.courante.semaine > s) return carnetVide(maintenant); // horloge de l'appareil revenue en arrière
  if (semaineSuivante(c.courante.semaine) === s) return { courante: { semaine: s, jours: {} }, precedente: c.courante };
  // Plus d'une semaine sans dhikr : la semaine passée était vide
  return { courante: { semaine: s, jours: {} }, precedente: { semaine: cleSemaine(new Date(lundiDe(maintenant).getTime() - 3 * 86400000)), jours: {} } };
}

export function ajouterAuCarnet(
  c: Carnet | null | undefined, maintenant: Date, moment: MomentCarnet, nombre: number,
  dhikr?: { cle: string; titre: string } | null,
): Carnet {
  const a = carnetALHeure(c, maintenant);
  const k = cleJour(maintenant);
  const j = a.courante.jours[k] ?? { total: 0, moments: [] };
  const n = Math.max(0, Math.round(nombre));
  const moments = j.moments.includes(moment) ? j.moments : [...j.moments, moment];
  const jour: JourCarnet = { ...j, total: j.total + n, moments };
  if (dhikr?.cle && n > 0) {
    const avant = j.parDhikr?.[dhikr.cle];
    jour.parDhikr = { ...(j.parDhikr ?? {}), [dhikr.cle]: { titre: dhikr.titre || avant?.titre || dhikr.cle, nombre: (avant?.nombre ?? 0) + n } };
  }
  return { ...a, courante: { ...a.courante, jours: { ...a.courante.jours, [k]: jour } } };
}

/**
 * 📒 Résumé d'UNE semaine du carnet, tel qu'il est envoyé en base (table dhikr_carnet_semaines, une ligne par élève et
 * par semaine) pour que l'enseignante le voie. Séries = nombre de JOURS où la série du matin / du soir / du réveil a été faite.
 */
export interface ResumeSemaine {
  semaine: string; total: number;
  par_dhikr: Record<string, { titre: string; nombre: number }>;
  par_jour: Record<string, number>;
  series_matin: number; series_soir: number; series_reveil: number;
  moments: MomentCarnet[];
}
export function resumeSemaine(s: SemaineCarnet): ResumeSemaine {
  const par_dhikr: ResumeSemaine['par_dhikr'] = {};
  const par_jour: Record<string, number> = {};
  const moments = new Set<MomentCarnet>();
  let total = 0, series_matin = 0, series_soir = 0, series_reveil = 0;
  for (const [jour, j] of Object.entries(s.jours).sort(([a], [b]) => a.localeCompare(b))) {
    const t = Math.max(0, Math.round(j.total || 0));
    total += t;
    if (t > 0) par_jour[jour] = t;
    for (const m of j.moments ?? []) moments.add(m);
    if (j.moments?.includes('matin')) series_matin++;
    if (j.moments?.includes('soir')) series_soir++;
    if (j.moments?.includes('reveil')) series_reveil++;
    for (const [cle, d] of Object.entries(j.parDhikr ?? {})) {
      const avant = par_dhikr[cle];
      par_dhikr[cle] = { titre: d.titre || avant?.titre || cle, nombre: (avant?.nombre ?? 0) + Math.max(0, Math.round(d.nombre || 0)) };
    }
  }
  return { semaine: s.semaine, total, par_dhikr, par_jour, series_matin, series_soir, series_reveil, moments: [...moments] };
}
/** Une semaine sans aucun dhikr n'est pas envoyée (pas de ligne vide en base) */
export const semaineVide = (s: SemaineCarnet | null | undefined) => !s || totalSemaine(s) === 0;

/** Les dhikr d'une semaine, du plus fait au moins fait (vue de l'enseignante) */
export const dhikrTries = (par: Record<string, { titre: string; nombre: number }> | null | undefined) =>
  Object.entries(par ?? {}).map(([cle, d]) => ({ cle, titre: d.titre, nombre: d.nombre })).filter((d) => d.nombre > 0)
    .sort((a, b) => b.nombre - a.nombre || a.titre.localeCompare(b.titre));

/** La semaine (lundi) d'avant celle de d — pour « la semaine passée » de l'enseignante */
export const semainePasseeDe = (d: Date) => cleSemaine(new Date(lundiDe(d).getTime() - 3 * 86400000));

export const totalSemaine = (s: SemaineCarnet | null) => (s ? Object.values(s.jours).reduce((t, j) => t + j.total, 0) : 0);

/** Jours d'affilée avec au moins un dhikr (jusqu'à aujourd'hui, ou hier si rien encore aujourd'hui) — dans les 2 semaines gardées */
export function serieDeJours(c: Carnet, maintenant: Date): number {
  const jours = { ...(c.precedente?.jours ?? {}), ...c.courante.jours };
  const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
  if (!(jours[cleJour(d)]?.total > 0)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (jours[cleJour(d)]?.total > 0) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Les 7 jours de la semaine courante (lundi → dimanche), pour les petites barres */
export function joursDeLaSemaine(c: Carnet): { cle: string; total: number; moments: MomentCarnet[] }[] {
  const l = depuisCle(c.courante.semaine);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(l); d.setDate(l.getDate() + i);
    const k = cleJour(d);
    return { cle: k, total: c.courante.jours[k]?.total ?? 0, moments: c.courante.jours[k]?.moments ?? [] };
  });
}

// ─── IDÉE 5 · La petite carte « Dhikr du moment » de l'accueil ─────────────────
/** Les 3 dhikr du quotidien proposés de midi à 19 h (clés de la bibliothèque) */
export const QUOTIDIENS = ['apres_priere', 'astaghfirullah', 'subhanallah_wabihamdihi'] as const;
export type CleQuotidien = (typeof QUOTIDIENS)[number];

/** Ce qui est fait AUJOURD'HUI sur cet appareil : clé → heure (ms) */
export interface JourneeDhikr { jour: string; faits: Record<string, number> }

export type Creneau = 'matin' | 'journee' | 'soir';
export const creneauDe = (d: Date): Creneau => (d.getHours() < 12 ? 'matin' : d.getHours() < 19 ? 'journee' : 'soir');

export type CarteDuMoment =
  | { creneau: 'matin' | 'soir'; serie: 'matin' | 'soir'; faite: boolean }
  | { creneau: 'journee'; restants: CleQuotidien[] };

export function dhikrDuMoment(maintenant: Date, journee: JourneeDhikr | null | undefined): CarteDuMoment {
  const j = journee && journee.jour === cleJour(maintenant) ? journee.faits : {};
  const c = creneauDe(maintenant);
  if (c === 'matin') return { creneau: 'matin', serie: 'matin', faite: !!j['serie:matin'] };
  if (c === 'soir') return { creneau: 'soir', serie: 'soir', faite: !!j['serie:soir'] };
  // Un dhikr fait ENTRE midi et 19 h disparaît de la liste
  const midi = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate(), 12).getTime();
  const restants = QUOTIDIENS.filter((k) => { const t = j[`quotidien:${k}`]; return !(t && t >= midi); });
  return { creneau: 'journee', restants };
}

export function marquerJournee(j: JourneeDhikr | null | undefined, maintenant: Date, cle: string): JourneeDhikr {
  const jour = cleJour(maintenant);
  const faits = j && j.jour === jour ? j.faits : {};
  return { jour, faits: { ...faits, [cle]: maintenant.getTime() } };
}

/** Le moment du jour mis en avant dans la bibliothèque (« Matin » brille le matin) */
export function momentEnAvant(d: Date): 'reveil' | 'matin' | 'apres_priere' | 'soir' {
  const h = d.getHours();
  if (h >= 4 && h < 7) return 'reveil';
  if (h >= 7 && h < 12) return 'matin';
  if (h >= 12 && h < 19) return 'apres_priere';
  return 'soir';
}

// ─── C · Où en est la série du jour (gardé sur l'appareil jusqu'à la fin de la journée) ───
export interface AvanceeSerie { jour: string; faits: string[]; finie: boolean }
export function avanceeDuJour(a: AvanceeSerie | null | undefined, maintenant: Date): AvanceeSerie {
  return a && a.jour === cleJour(maintenant) ? a : { jour: cleJour(maintenant), faits: [], finie: false };
}
/** Le 1er geste pas encore fait (dans l'ordre), ou -1 si tous sont faits */
export const prochainGeste = (ids: string[], faits: string[]) => ids.findIndex((id) => !faits.includes(id));

// ─── Gardé sur l'appareil (try/catch : stockage parfois bloqué) ─────────────────
export function lireLocal<T>(cle: string): T | null {
  try { const v = localStorage.getItem(cle); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
}
export const EVT_DHIKR = 'dinislam:dhikr-local';
export function ecrireLocal(cle: string, v: unknown) {
  try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* stockage indisponible */ }
  try { window.dispatchEvent(new CustomEvent(EVT_DHIKR, { detail: cle })); } catch { /* hors navigateur */ }
}
export const cleCarnet = (uid: string) => `dinislam_dhikr_carnet_${uid}`;
export const cleJournee = (uid: string) => `dinislam_dhikr_journee_${uid}`;
export const cleAvancee = (uid: string, serie: string) => `dinislam_dhikr_serie_${serie}_${uid}`;
export const CLE_REGLAGES = 'dinislam_dhikr_reglages';
/** `son` (28/11) : petit son doux à chaque perle, un autre à chaque tour de 11 ; coupé avec le 🔊 du chapelet */
export interface ReglagesChapelet { chapelet: CleChapelet; mode: 'rythme' | 'auto'; vitesse: 0.5 | 1; son: boolean }
export const REGLAGES_DEFAUT: ReglagesChapelet = { chapelet: CHAPELET_PAR_DEFAUT, mode: 'rythme', vitesse: 1, son: true };
export function lireReglages(): ReglagesChapelet {
  const r = lireLocal<Partial<ReglagesChapelet>>(CLE_REGLAGES) ?? {};
  return {
    chapelet: CHAPELETS.some((c) => c.cle === r.chapelet) ? (r.chapelet as CleChapelet) : REGLAGES_DEFAUT.chapelet,
    mode: r.mode === 'auto' ? 'auto' : 'rythme',
    vitesse: r.vitesse === 0.5 ? 0.5 : 1,
    son: r.son !== false,
  };
}
