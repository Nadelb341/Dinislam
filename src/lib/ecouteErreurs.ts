import { estErreurMiseAJour } from '@/lib/miseAJour';
import { noterJournal } from '@/lib/crashLog';

/**
 * 🩺 02/12 (audit TAZ) : avant, seules les erreurs attrapées par l'écran « chat qui pleure » arrivaient dans le Monitoring.
 * Une erreur ailleurs (bouton, minuterie, promesse oubliée) ne laissait AUCUNE trace : on ne savait pas que l'appli
 * « buggait » chez un élève. Maintenant ces erreurs sont notées dans le même journal (`app_logs`, niveau « error »),
 * avec un plafond pour ne pas inonder la base : 5 par session au plus, et jamais deux fois le même message.
 * Ne sont PAS notées : les erreurs de mise en ligne (déjà gérées par miseAJour.ts : rechargement / réparation),
 * les coupures de réseau (normales hors ligne) et les messages sans contenu (« Script error. » d'un autre site).
 */
export const MAX_PAR_SESSION = 5;
const CLE_SESSION = 'dinislam_erreurs_notees';

export type EtatPlafond = { n: number; messages: string[] };

/** Logique pure (testée) : peut-on noter ce message ? Rend aussi le nouvel état du plafond */
export function passerPlafond(etat: EtatPlafond, message: string, max = MAX_PAR_SESSION): { ok: boolean; etat: EtatPlafond } {
  const cle = message.slice(0, 200);
  if (etat.n >= max || etat.messages.includes(cle)) return { ok: false, etat };
  return { ok: true, etat: { n: etat.n + 1, messages: [...etat.messages, cle] } };
}

/** Erreurs « bénignes » : jamais notées par l'écoute globale */
export function estBenigne(message: string, err?: unknown): boolean {
  if (!message || /^script error\.?$/i.test(message.trim())) return true;
  if (estErreurMiseAJour(err ?? message) || estErreurMiseAJour(message)) return true;
  if (/ResizeObserver loop/i.test(message)) return true;
  // Réseau coupé ou requête abandonnée : normal hors ligne, déjà géré par l'appli
  if (/Failed to fetch|NetworkError|Load failed|network error|AbortError|The operation was aborted|Hors connexion/i.test(message)) return true;
  return false;
}

// L'état est gardé pour la SESSION (sessionStorage : survit à un rechargement, donc une boucle de rechargements n'inonde pas la base)
let etatMemoire: EtatPlafond = { n: 0, messages: [] };
function lireEtat(): EtatPlafond {
  try { const v = sessionStorage.getItem(CLE_SESSION); if (v) return JSON.parse(v); } catch { /* stockage indisponible */ }
  return etatMemoire;
}
function ecrireEtat(e: EtatPlafond) {
  etatMemoire = e;
  try { sessionStorage.setItem(CLE_SESSION, JSON.stringify(e)); } catch { /* stockage indisponible */ }
}

function noter(type: 'erreur' | 'promesse', err: unknown, message: string) {
  try {
    if (estBenigne(message, err)) return;
    const r = passerPlafond(lireEtat(), message);
    if (!r.ok) return;
    ecrireEtat(r.etat);
    const e = err instanceof Error ? err : undefined;
    void noterJournal({
      level: 'error',
      action: type === 'erreur' ? 'Erreur dans la page' : 'Erreur non traitée (promesse)',
      details: {
        error: message.slice(0, 500),
        stack: (e?.stack || '').slice(0, 1500),
        page: window.location.pathname + window.location.search,
        user_agent: navigator.userAgent,
        en_ligne: navigator.onLine,
      },
    });
  } catch { /* l'écoute des erreurs ne doit jamais en créer une */ }
}

let installe = false;
/** À appeler UNE fois au démarrage (main.tsx) */
export function installerEcouteErreurs() {
  if (installe || typeof window === 'undefined') return;
  installe = true;
  window.addEventListener('error', (ev: ErrorEvent) => {
    noter('erreur', ev.error, String(ev.error?.message || ev.message || ''));
  });
  window.addEventListener('unhandledrejection', (ev: PromiseRejectionEvent) => {
    const r = ev.reason as { message?: string; name?: string } | undefined;
    const message = r instanceof Error ? `${r.name === 'Error' ? '' : `${r.name}: `}${r.message}` : String(r?.message ?? r ?? '');
    noter('promesse', ev.reason, message);
  });
}
