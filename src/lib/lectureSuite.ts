/**
 * 🔊 Lire plusieurs sons à la suite (ex. les versets d'une sourate), puis `fin()`. Renvoie de quoi tout arrêter.
 * `erreur()` si un son ne se lit pas (hors ligne et jamais écouté) : l'appelant garde alors son rythme habituel.
 */
/**
 * 🔓 04/12 : sur iPhone, un son qui démarre sans toucher (automatique) est refusé. On garde UN lecteur, « débloqué » pendant un
 * toucher (▶, menu, perle) : ensuite il peut changer de son et jouer tout seul.
 */
let partage: HTMLAudioElement | null = null;
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
export function debloquerLecteur() {
  try {
    if (!partage) partage = new Audio();
    if (!partage.src || partage.paused) { partage.src = SILENCE; void partage.play().then(() => partage?.pause()).catch(() => {}); }
  } catch { /* rien */ }
}

export function jouerSuite(urls: string[], fin: () => void, erreur: () => void, garder?: (a: HTMLAudioElement | null) => void): () => void {
  let i = 0, stop = false;
  let a: HTMLAudioElement | null = null;
  // Le lecteur est partagé : en arrêtant, on retire nos écouteurs (sinon une ancienne suite réagirait au son suivant)
  const ac = new AbortController();
  const suivant = () => {
    if (stop) return;
    if (i >= urls.length) { garder?.(null); fin(); return; }
    a = partage ?? new Audio();
    a.src = urls[i++];
    garder?.(a);
    a.addEventListener('ended', suivant, { once: true, signal: ac.signal });
    a.addEventListener('error', () => { if (!stop) { stop = true; erreur(); } }, { once: true, signal: ac.signal });
    void a.play().catch(() => { if (!stop) { stop = true; erreur(); } });
  };
  suivant();
  return () => {
    stop = true;
    ac.abort();
    try { a?.pause(); } catch { /* rien */ }
  };
}

/** Les sons d'un dhikr : la récitation (versets, Al-'Afâsî) si c'est du Coran, sinon sa prononciation fabriquée */
export const urlVerset = (v: string) => `/sons/voix/recitations/afasy/${v}.m4a`;
export const urlVoix = (cle: string) => `/sons/voix/dhikr/${cle}.m4a`;
