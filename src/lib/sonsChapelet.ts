/**
 * 🔔 Sons du chapelet (Nadia, 28/11) : un petit son doux et discret à chaque perle, et un son différent (2 notes) à chaque
 * tour de 11 perles (11ᵉ, 22ᵉ, 33ᵉ…). Fabriqués par le navigateur (Web Audio) : aucun fichier, rien de payant, marche sans réseau.
 * Coupés avec le bouton 🔊 du chapelet (réglage `son`, gardé sur l'appareil).
 */
let ctx: AudioContext | null = null;
function contexte(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function note(c: AudioContext, freq: number, debut: number, duree: number, volume: number) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq, debut);
  g.gain.setValueAtTime(0.0001, debut);
  g.gain.exponentialRampToValueAtTime(volume, debut + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
  o.connect(g).connect(c.destination);
  o.start(debut);
  o.stop(debut + duree + 0.02);
}

/** Petit « tic » doux, comme une perle qui glisse */
export function sonPerle() {
  const c = contexte(); if (!c) return;
  note(c, 1320, c.currentTime, 0.09, 0.05);
}

/** Fin d'un tour de 11 perles : 2 notes douces qui montent */
export function sonTour() {
  const c = contexte(); if (!c) return;
  const t = c.currentTime;
  note(c, 784, t, 0.35, 0.07);
  note(c, 1175, t + 0.13, 0.5, 0.06);
}
