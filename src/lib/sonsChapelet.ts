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

/**
 * 🔓 04/12 (Nadia : « pourquoi je n'ai pas de son lorsque les perles défilent ? ») : sur iPhone, le son du navigateur reste
 * bloqué tant qu'il n'a pas démarré PENDANT un toucher ; en automatique, les perles avancent toutes seules (sans toucher) →
 * silence. On le débloque à chaque toucher sur ▶ / le menu / une perle, et on demande à l'iPhone de jouer même en mode
 * silencieux quand c'est possible (iOS 17 : audioSession « playback »).
 */
export function debloquerSonsChapelet() {
  try { const a = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (a && a.type !== 'playback') a.type = 'playback'; } catch { /* rien */ }
  const c = contexte(); if (!c) return;
  try {
    const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource();
    src.buffer = b; src.connect(c.destination); src.start(0);
  } catch { /* rien */ }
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
  note(c, 1320, c.currentTime, 0.09, 0.09);
}

/** Fin d'un tour de 11 perles : 2 notes douces qui montent */
export function sonTour() {
  const c = contexte(); if (!c) return;
  const t = c.currentTime;
  note(c, 784, t, 0.35, 0.11);
  note(c, 1175, t + 0.13, 0.5, 0.1);
}
