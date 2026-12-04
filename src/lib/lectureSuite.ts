/**
 * 🔊 Lire plusieurs sons à la suite (ex. les versets d'une sourate), puis `fin()`. Renvoie de quoi tout arrêter.
 * `erreur()` si un son ne se lit pas (hors ligne et jamais écouté) : l'appelant garde alors son rythme habituel.
 */
export function jouerSuite(urls: string[], fin: () => void, erreur: () => void, garder?: (a: HTMLAudioElement | null) => void): () => void {
  let i = 0, stop = false;
  let a: HTMLAudioElement | null = null;
  const suivant = () => {
    if (stop) return;
    if (i >= urls.length) { garder?.(null); fin(); return; }
    a = new Audio(urls[i++]);
    garder?.(a);
    a.addEventListener('ended', suivant, { once: true });
    a.addEventListener('error', () => { if (!stop) { stop = true; erreur(); } }, { once: true });
    void a.play().catch(() => { if (!stop) { stop = true; erreur(); } });
  };
  suivant();
  return () => { stop = true; try { a?.pause(); } catch { /* rien */ } };
}

/** Les sons d'un dhikr : la récitation (versets, Al-'Afâsî) si c'est du Coran, sinon sa prononciation fabriquée */
export const urlVerset = (v: string) => `/sons/voix/recitations/afasy/${v}.m4a`;
export const urlVoix = (cle: string) => `/sons/voix/dhikr/${cle}.m4a`;
