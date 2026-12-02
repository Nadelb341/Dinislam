import { supabase, AUTH_STORAGE_KEY } from '@/integrations/supabase/client';

/** Nom des plantages dans app_logs (alerte « chat qui pleure », 2026-10-19) */
export const CRASH_ACTION = 'Écran « chat qui pleure »';

let alreadyLogged = false;

// ============ 02/12 (audit TAZ) : le journal ne perd plus rien ============
// Avant : une note envoyée sans réseau, ou coupée par un rechargement de la page, était perdue (journal « aveugle »).
// Maintenant : la note est d'abord GARDÉE sur l'appareil (20 au plus), puis envoyée ; elle n'est retirée qu'une fois
// bien arrivée. Ce qui reste est renvoyé au démarrage et au retour du réseau.
export type LigneJournal = { level: 'error' | 'warn' | 'info'; action: string; details: Record<string, unknown> };
type NoteGardee = LigneJournal & { id: string; user_id: string; le: string };
const CLE_JOURNAL = 'dinislam_journal_en_attente';
export const MAX_NOTES_GARDEES = 20;
const lireNotes = (): NoteGardee[] => { try { return JSON.parse(localStorage.getItem(CLE_JOURNAL) || '[]'); } catch { return []; } };
const ecrireNotes = (l: NoteGardee[]) => {
  try { if (l.length) localStorage.setItem(CLE_JOURNAL, JSON.stringify(l.slice(-MAX_NOTES_GARDEES))); else localStorage.removeItem(CLE_JOURNAL); } catch { /* stockage indisponible */ }
};
/** Ajoute une note à la liste gardée (les plus anciennes partent au-delà de 20) — logique pure, testée */
export function ajouterNote<T>(liste: T[], note: T, max = MAX_NOTES_GARDEES): T[] {
  return [...liste, note].slice(-max);
}
const nouvelId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

async function utilisateurConnecte(): Promise<string | undefined> {
  try { const { data: { session } } = await supabase.auth.getSession(); return session?.user?.id; } catch { return undefined; }
}
async function envoyerNote(n: NoteGardee): Promise<boolean> {
  try {
    const { error } = await supabase.from('app_logs').insert({ user_id: n.user_id, level: n.level, action: n.action, details: { ...n.details, note_du: n.le } as never });
    return !error;
  } catch { return false; }
}

/** Personne connectée lue TOUT DE SUITE (sans attendre) dans la session gardée sur l'appareil */
function utilisateurImmediat(): string | undefined {
  try {
    const brut = localStorage.getItem(AUTH_STORAGE_KEY);
    const s = brut ? JSON.parse(brut) : null;
    return (s?.currentSession ?? s)?.user?.id || undefined;
  } catch { return undefined; }
}

/**
 * Note une ligne dans le journal (Monitoring) : gardée sur l'appareil AVANT l'envoi — et sans attendre, pour qu'un
 * rechargement de la page juste après ne la perde pas —, retirée une fois arrivée. Rien sans personne connectée (comme avant).
 */
export function noterJournal(ligne: LigneJournal): Promise<void> {
  const garderEtEnvoyer = async (userId: string) => {
    const note: NoteGardee = { ...ligne, id: nouvelId(), user_id: userId, le: new Date().toISOString() };
    ecrireNotes(ajouterNote(lireNotes(), note)); // écrit tout de suite (avant le 1er « await »)
    if (await envoyerNote(note)) ecrireNotes(lireNotes().filter((x) => x.id !== note.id));
  };
  try {
    const immediat = utilisateurImmediat();
    if (immediat) return garderEtEnvoyer(immediat).catch(() => {});
    return utilisateurConnecte().then((u) => (u ? garderEtEnvoyer(u) : undefined)).catch(() => {});
  } catch { return Promise.resolve(); /* le journal ne doit jamais faire planter l'appli */ }
}

let envoiEnCours = false;
/** Renvoie les notes restées sur l'appareil (seulement celles de la personne connectée ; celles d'un autre compte sont oubliées) */
export async function envoyerJournalEnAttente(): Promise<void> {
  if (envoiEnCours) return;
  const notes = lireNotes();
  if (!notes.length) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  envoiEnCours = true;
  try {
    const userId = await utilisateurConnecte();
    if (!userId) return;
    const envoyees = new Set<string>();
    for (const n of notes) {
      if (n.user_id !== userId) { envoyees.add(n.id); continue; } // la base refuserait (règle du journal)
      if (await envoyerNote(n)) envoyees.add(n.id); else break; // réseau en panne : on réessaiera
    }
    ecrireNotes(lireNotes().filter((x) => !envoyees.has(x.id)));
  } finally { envoiEnCours = false; }
}

let envoiInstalle = false;
/** Au démarrage (main.tsx) : renvoie ce qui attend, puis à chaque retour du réseau */
export function installerEnvoiJournal() {
  if (envoiInstalle || typeof window === 'undefined') return;
  envoiInstalle = true;
  window.addEventListener('online', () => { void envoyerJournalEnAttente(); });
  setTimeout(() => { void envoyerJournalEnAttente(); }, 8000);
}

/**
 * Un élève tombe sur l'écran du chat qui pleure : on l'écrit dans le Monitoring (rouge, pastille).
 * L'enseignante reçoit une notification qui revient (toutes les 1 à 4 h) jusqu'à « Problème résolu »
 * — envoyée par process-scheduled-notifications. Une seule trace par ouverture de page.
 */
export async function logCrash(error: Error, componentStack?: string | null) {
  if (alreadyLogged) return;
  alreadyLogged = true;
  await noterJournal({
    level: 'error',
    action: CRASH_ACTION,
    details: {
      error: String(error?.message || error).slice(0, 500),
      stack: (error?.stack || '').slice(0, 1500),
      component: (componentStack || '').slice(0, 800),
      page: window.location.pathname + window.location.search,
      user_agent: navigator.userAgent,
    },
  });
}

let majDejaNotee = false;
/**
 * 02/12 (audit TAZ) : l'écran « Nouvelle version de l'appli… » est montré (ou l'appli se recharge / se répare toute seule).
 * Pas une alarme : une ligne « info » (ni pastille ni notification), pour savoir combien d'élèves la voient. Une fois par page.
 */
export async function logEcranMiseAJour(error: unknown, etape: string) {
  if (majDejaNotee) return;
  majDejaNotee = true;
  const e = error as Error | undefined;
  await noterJournal({
    level: 'info',
    action: 'Écran « Nouvelle version »',
    details: {
      etape,
      error: String(e?.message || error).slice(0, 500),
      page: window.location.pathname + window.location.search,
      user_agent: navigator.userAgent,
      en_ligne: navigator.onLine,
    },
  });
}

/**
 * 🎙️ Envoi d'un audio raté (2026-11-04, Yacine n'arrivait pas à envoyer sa récitation et rien n'était arrivé) :
 * la vraie raison (micro refusé, réseau, format…) est notée dans le Monitoring pour que le professeur la voie.
 */
export async function logEchecAudio(etape: 'micro' | 'envoi', error: unknown, contexte: string) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return;
    const e = error as { message?: string; name?: string; statusCode?: string } | null;
    await supabase.from('app_logs').insert({
      user_id: userId, level: 'error', action: etape === 'micro' ? '🎙️ Micro inaccessible' : '🎙️ Envoi d\'un audio raté',
      details: { error: String(e?.message || e?.name || error).slice(0, 500), code: e?.statusCode ?? null, contexte, page: window.location.pathname, user_agent: navigator.userAgent, en_ligne: navigator.onLine },
    });
  } catch { /* le journal ne doit jamais bloquer l'élève */ }
}

const blocsDejaNotes = new Set<string>();
/**
 * 🧩 2026-11-07 (audit DETTE) : un petit bloc protégé par SilentBoundary a planté et a disparu de l'écran.
 * Avant : seulement dans la console (personne ne le savait). Maintenant : une ligne « avertissement » dans le Monitoring,
 * sans l'alarme répétée du « chat qui pleure ». Une seule trace par bloc et par ouverture de page.
 */
export async function logBlocCache(nom: string, error: unknown) {
  if (blocsDejaNotes.has(nom)) return;
  blocsDejaNotes.add(nom);
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user?.id;
    if (!userId) return;
    const e = error as Error | undefined;
    await supabase.from('app_logs').insert({
      user_id: userId,
      level: 'warn',
      action: 'Bloc caché après une erreur',
      details: {
        bloc: nom,
        error: String(e?.message || error).slice(0, 500),
        stack: (e?.stack || '').slice(0, 1500),
        page: window.location.pathname + window.location.search,
        user_agent: navigator.userAgent,
      },
    });
  } catch { /* le Monitoring ne doit jamais faire planter l'appli */ }
}
