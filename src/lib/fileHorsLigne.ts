import { toast } from 'sonner';
import { supabase, SESSION_RENOUVELEE_EVENT } from '@/integrations/supabase/client';
import { sendPushNotification } from '@/lib/pushHelper';

/**
 * 📡 File d'écritures faites SANS RÉSEAU (règle « applis libres », 2026-11-11, d'abord pour les Convocations) :
 * l'écriture est gardée sur l'appareil puis rejouée au retour du réseau (même ordre). Une notification peut suivre.
 * Pour une table simple (insert / upsert / update / delete par id).
 */
type Op =
  | { table: string; op: 'insert'; rows: Record<string, unknown>[]; push?: Parameters<typeof sendPushNotification>[0][] }
  | { table: string; op: 'upsert'; rows: Record<string, unknown>[]; push?: Parameters<typeof sendPushNotification>[0][];
      /** Facultatif : une écriture en attente avec la même table + clé est REMPLACÉE (ex. le carnet de dhikr d'une semaine : seule la dernière photo compte) */
      cle?: string }
  | { table: string; op: 'update'; id: string; values: Record<string, unknown>; col?: string; push?: Parameters<typeof sendPushNotification>[0][] }
  | { table: string; op: 'delete'; id: string; col?: string };
/** 02/12 (audit TAZ) : la personne connectée au moment de l'écriture (une écriture n'est rejouée que pour elle) */
type OpGardee = Op & { _uid?: string };

const CLE = 'dinislam_file_hors_ligne';
export const EVT_FILE = 'dinislam:file-hors-ligne';
const lire = (): OpGardee[] => { try { return JSON.parse(localStorage.getItem(CLE) || '[]'); } catch { return []; } };
const ecrire = (l: OpGardee[]) => {
  try { if (l.length) localStorage.setItem(CLE, JSON.stringify(l)); else localStorage.removeItem(CLE); } catch { /* stockage indisponible */ }
  try { window.dispatchEvent(new Event(EVT_FILE)); } catch { /* hors navigateur */ }
};
export const nbEnFile = (table?: string) => lire().filter((o) => !table || o.table === table).length;
const horsLigne = (msg: string) => (typeof navigator !== 'undefined' && navigator.onLine === false) || /fetch|network|load failed|hors connexion|timeout|aborted/i.test(msg);
/** 02/12 (audit TAZ) : jeton de connexion expiré = problème passager (on renouvelle et on réessaie), pas un refus de la base */
export const jetonExpire = (msg: string) => /jwt expired|jwt.*expir|token (is )?expired|PGRST30[13]/i.test(msg);
/** Erreur passagère : l'écriture est gardée et réessayée plus tard */
export const estTemporaire = (msg: string) => horsLigne(msg) || jetonExpire(msg);
const messageDe = (e: unknown) => (e instanceof Error ? e.message : String(e ?? '')) || '';

/** 02/12 (audit TAZ) : une modification ou une suppression qui ne touche AUCUNE ligne (élément introuvable ou accès refusé) */
export const AUCUNE_LIGNE = 'Rien n\'a été enregistré (élément introuvable ou accès refusé)';

type Reponse = { data?: unknown[] | null; error: { message: string } | null };
async function jouer(o: Op) {
  // Table choisie à l'exécution : on passe par une vue sans typage strict (tables vérifiées par la base et ses règles RLS)
  const t = supabase.from(o.table as never) as unknown as {
    insert: (r: unknown) => Promise<Reponse>;
    upsert: (r: unknown) => Promise<Reponse>;
    update: (v: unknown) => { eq: (c: string, v: string) => { select: (c: string) => Promise<Reponse> } };
    delete: () => { eq: (c: string, v: string) => { select: (c: string) => Promise<Reponse> } };
    select: (c: string) => { eq: (c: string, v: string) => { limit: (n: number) => Promise<Reponse> } };
  };
  const col = o.op === 'update' || o.op === 'delete' ? (o.col ?? 'id') : 'id';
  let r: Reponse;
  if (o.op === 'insert') r = await t.insert(o.rows);
  else if (o.op === 'upsert') r = await t.upsert(o.rows);
  // 02/12 (audit TAZ) : « .select » pour savoir combien de lignes ont vraiment été écrites (avant : 0 ligne passait pour un succès)
  else if (o.op === 'update') r = await t.update(o.values).eq(col, o.id).select(col);
  else r = await t.delete().eq(col, o.id).select(col);
  if (r.error) throw new Error(r.error.message);
  if (o.op === 'update' && !r.data?.length) throw new Error(AUCUNE_LIGNE);
  if (o.op === 'delete' && !r.data?.length) {
    // Rien d'effacé : si la ligne n'existe déjà plus (effacée ailleurs), le but est atteint ; si elle est toujours là, c'est un refus
    const v = await t.select(col).eq(col, o.id).limit(1);
    if (v.error) throw new Error(v.error.message);
    if (v.data?.length) throw new Error(AUCUNE_LIGNE);
  }
  if ((o.op === 'insert' || o.op === 'upsert' || o.op === 'update') && o.push) o.push.forEach((p) => sendPushNotification(p));
}

/** Jeton expiré : on demande un nouveau jeton à Supabase (renouvellement normal de la session) */
async function renouvelerSession(): Promise<boolean> {
  try { const { data, error } = await supabase.auth.refreshSession(); return !error && !!data?.session; } catch { return false; }
}
async function utilisateurActuel(): Promise<string | undefined> {
  try { const { data } = await supabase.auth.getSession(); return data?.session?.user?.id ?? undefined; } catch { return undefined; }
}

/** Écrit tout de suite si possible, sinon garde l'écriture : 'ok' | 'en_attente' ; lève une erreur si la base refuse */
export async function ecrireOuGarder(o: Op): Promise<'ok' | 'en_attente'> {
  try { await jouer(o); return 'ok'; } catch (e) {
    let err = e;
    // 02/12 (audit TAZ) : jeton expiré → on le renouvelle et on réessaie une fois tout de suite
    if (jetonExpire(messageDe(err)) && await renouvelerSession()) {
      try { await jouer(o); return 'ok'; } catch (e2) { err = e2; }
    }
    if (!estTemporaire(messageDe(err))) throw err;
    const cle = o.op === 'upsert' ? o.cle : undefined;
    const uid = await utilisateurActuel();
    ecrire([...lire().filter((x) => !(cle && x.op === 'upsert' && x.table === o.table && x.cle === cle)), uid ? { ...o, _uid: uid } : o]);
    return 'en_attente';
  }
}

// ============ 02/12 (audit TAZ) : écritures REFUSÉES par la base au moment du rejeu ============
// Avant : jetées avec un simple message dans la console (l'élève croyait sa modification enregistrée).
// Maintenant : gardées sur l'appareil (les 50 dernières) et l'utilisateur est prévenu UNE fois par rejeu.
const CLE_REFUSEES = 'dinislam_file_refusees';
const MAX_REFUSEES = 50;
export type Refusee = { op: Op; erreur: string; le: string };
export const lireRefusees = (): Refusee[] => { try { return JSON.parse(localStorage.getItem(CLE_REFUSEES) || '[]'); } catch { return []; } };
export function garderRefusees(nouvelles: Refusee[]) {
  if (!nouvelles.length) return;
  try { localStorage.setItem(CLE_REFUSEES, JSON.stringify([...lireRefusees(), ...nouvelles].slice(-MAX_REFUSEES))); } catch { /* stockage indisponible */ }
}
/** Raison en mots simples pour le petit message */
export function raisonSimple(msg: string): string {
  if (msg === AUCUNE_LIGNE) return 'l\'élément n\'existe plus ou tu n\'as pas le droit de le modifier';
  if (/row-level security|permission denied|not allowed|42501/i.test(msg)) return 'accès refusé';
  if (/duplicate key|23505/i.test(msg)) return 'cet élément existe déjà';
  if (/foreign key|23503/i.test(msg)) return 'l\'élément lié n\'existe plus';
  return msg.slice(0, 120) || 'erreur inconnue';
}
export function texteAlerteRefus(refusees: Refusee[]): string {
  const raison = raisonSimple(refusees[0]?.erreur ?? '');
  return refusees.length > 1
    ? `⚠️ ${refusees.length} modifications faites sans Internet n'ont pas pu être enregistrées : ${raison}`
    : `⚠️ Une modification faite sans Internet n'a pas pu être enregistrée : ${raison}`;
}

let enCours = false;
export async function rejouerFile(): Promise<number> {
  if (enCours) return 0;
  const l = lire();
  if (!l.length) return 0;
  enCours = true;
  let n = 0;
  const garde = new Set<number>(); // positions des écritures qui restent dans la file
  const refusees: Refusee[] = [];
  try {
    // 02/12 (audit TAZ) : sans personne connectée, la base refuserait tout → on attend (rien n'est perdu)
    const uid = await utilisateurActuel();
    if (!uid) { l.forEach((_, i) => garde.add(i)); return 0; }
    let arret = false;
    let renouvele = false;
    for (const [i, o] of l.entries()) {
      // Écriture faite par une autre personne sur cet appareil : gardée pour elle, jamais rejouée avec un autre compte
      if (o._uid && o._uid !== uid) { garde.add(i); continue; }
      if (arret) { garde.add(i); continue; } // garder l'ordre : on s'arrête au premier échec réseau
      try { await jouer(o); n++; } catch (e) {
        let msg = messageDe(e);
        if (jetonExpire(msg) && !renouvele) {
          renouvele = true;
          if (await renouvelerSession()) {
            try { await jouer(o); n++; continue; } catch (e2) { msg = messageDe(e2); }
          }
        }
        if (estTemporaire(msg)) { garde.add(i); arret = true; }
        else {
          console.error('[Hors ligne] écriture refusée', o.table, msg);
          const { _uid: _ignore, ...op } = o;
          void _ignore;
          refusees.push({ op, erreur: msg, le: new Date().toISOString() });
        }
      }
    }
  } finally {
    // 02/12 (audit TAZ) : les écritures ajoutées PENDANT le rejeu ne doivent pas être écrasées
    const connues = new Set(l.map((o) => JSON.stringify(o)));
    const nouvelles = lire().filter((o) => !connues.has(JSON.stringify(o)));
    ecrire([...l.filter((_, i) => garde.has(i)), ...nouvelles]);
    if (refusees.length) {
      garderRefusees(refusees);
      try { toast.error(texteAlerteRefus(refusees), { duration: 12000 }); } catch { /* hors navigateur */ }
    }
    enCours = false;
  }
  return n;
}

/**
 * 📡 02/12 (audit TAZ) : avant, la file n'était rejouée que lorsque la fenêtre Convocations était ouverte :
 * une écriture faite sans réseau ailleurs (dhikr, Nourania, fiches…) restait sur l'appareil.
 * Installé une seule fois au démarrage (main.tsx) : au retour du réseau, après un renouvellement de session,
 * à l'ouverture, et toutes les 30 s tant qu'il reste quelque chose en attente.
 */
let rejeuInstalle = false;
export function installerRejeuAuto() {
  if (rejeuInstalle || typeof window === 'undefined') return;
  rejeuInstalle = true;
  const tenter = () => { if (nbEnFile()) void rejouerFile().catch(() => {}); };
  window.addEventListener('online', tenter);
  window.addEventListener(SESSION_RENOUVELEE_EVENT, tenter);
  setTimeout(tenter, 5000);
  setInterval(tenter, 30000);
}
