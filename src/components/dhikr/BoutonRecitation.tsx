import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { arreterVoix } from '@/lib/voixFabriquees';

/**
 * 🔊 Écouter la récitation des gestes du Coran de la carte Dhikr (Nadia, 27/11 soir : « 4 : oui »).
 * Récitateur choisi par Nadia : Mishary Al-'Afâsî. Fichiers d'everyayah.com (usage non commercial), un par verset, allégés
 * (AAC mono 56 kb/s), DANS l'appli : `public/sons/voix/recitations/afasy/<sourate><verset>.m4a`. Pas dans la liste
 * « tout de suite » du service worker (trop lourd pour tout le monde) : gardés dans la mémoire `dinislam-voix` dès la
 * 1ʳᵉ écoute → ensuite hors ligne. Jamais de voix de synthèse pour le Coran.
 *
 * 01/12 (Nadia) : bouton surligné en ROUGE et un peu plus gros ; une barre de lecture (on voit l'audio défiler, on peut
 * revenir un peu en arrière, comme pour une vidéo) ; rappel « commence par l'isti'âdha et la basmala ».
 * Le bouton « Al-Ikhlâs ('Abd al-Bâsit) » est retiré partout (et ses fichiers avec).
 */
const versets = (s: number, n: number) => Array.from({ length: n }, (_, i) => `${String(s).padStart(3, '0')}${String(i + 1).padStart(3, '0')}`);
const TROIS_QOUL = [...versets(112, 4), ...versets(113, 5), ...versets(114, 6)];

/** Les gestes qui ont une récitation (clé du geste → versets) */
export const RECITATIONS: Record<string, string[]> = {
  soir_ayat_kursi: ['002255'],
  soir_baqara: ['002285', '002286'],
  soir_trois_qoul: TROIS_QOUL,
  matin_trois_qoul: TROIS_QOUL,
  // 🕌 04/12 (Nadia, idée 9 de la carte Joumou'a) : sourate Al-Jumu'a 62:9-11
  joumoua_62: versets(62, 11).slice(8),
};
const url = (v: string) => `/sons/voix/recitations/afasy/${v}.m4a`;
const mmss = (t: number) => { const s = Math.max(0, Math.floor(t)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/**
 * 📖 Avant la 1ʳᵉ sourate d'un dhikr, il faut IMPÉRATIVEMENT dire l'isti'âdha puis la basmala (texte donné par Nadia, 04/12) :
 * le titre, puis les 2 formules (arabe, phonétique, sens), sur toute la largeur, juste avant le texte.
 */
export function RappelIstiadha() {
  const bloc = (n: number, nom: string, ar: string, arabe: string, ph: string, fr: string) => (
    <div className="min-w-0 rounded-xl bg-white/70 px-2 py-1.5">
      <p className="text-xs font-extrabold text-[#8a5300]">{n}. {nom} <span dir="rtl" lang="ar" className="font-arabic">({ar})</span></p>
      <p dir="rtl" lang="ar" className="font-arabic text-lg sm:text-xl font-bold leading-[1.6] text-[#8a5300] [overflow-wrap:anywhere]">{arabe}</p>
      <p className="text-sm font-black italic [overflow-wrap:anywhere]">{ph}</p>
      <p className="text-xs font-semibold [overflow-wrap:anywhere]">« {fr} »</p>
    </div>
  );
  return (
    <div className="rounded-2xl border-2 border-[#e3b341] bg-[#fff8ec]/95 p-2 text-center text-[#2b1630] space-y-1.5">
      <p className="text-sm sm:text-base font-black">📖 Dire l'isti'âdha et la basmala</p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {bloc(1, "L'isti'âdha", 'الاستعاذة', 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ', 'A‘ûdhu billâhi mina sh-shaytâni r-rajîm.', "Je cherche refuge auprès d'Allah contre Satan le lapidé.")}
        {bloc(2, 'La basmala', 'البسملة', 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 'Bismillâhi r-Rahmâni r-Rahîm.', "Au nom d'Allah, le Tout Miséricordieux, le Très Miséricordieux.")}
      </div>
    </div>
  );
}

/** `rappel` = false : le bouton seul (le rappel est affiché ailleurs, ex. au-dessus du chapelet) */
export function BoutonRecitation({ cle, rappel = true }: { cle: string | null | undefined; rappel?: boolean }) {
  const liste = cle ? RECITATIONS[cle] : undefined;
  const [etat, setEtat] = useState<'arret' | 'lecture' | 'pause'>('arret');
  const [idx, setIdx] = useState(0);
  const [temps, setTemps] = useState(0);
  const [durees, setDurees] = useState<(number | undefined)[]>([]);
  const [erreur, setErreur] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const idxRef = useRef(0);
  const dureesDemandees = useRef(false);
  useEffect(() => () => { try { audio.current?.pause(); } catch { /* rien */ } }, []);
  if (!liste) return null;

  // La durée de chaque verset (pour la barre de lecture sur toute la récitation)
  const chargerDurees = () => {
    if (dureesDemandees.current) return;
    dureesDemandees.current = true;
    liste.forEach((v, i) => {
      const a = new Audio();
      a.preload = 'metadata';
      a.addEventListener('loadedmetadata', () => setDurees((d) => { const n = [...d]; n[i] = a.duration; return n; }), { once: true });
      a.src = url(v);
    });
  };

  const jouerA = (i: number, t = 0) => {
    let a = audio.current;
    if (!a) {
      a = new Audio();
      audio.current = a;
      const el = a;
      el.addEventListener('timeupdate', () => setTemps(el.currentTime));
      el.addEventListener('ended', () => {
        const n = idxRef.current + 1;
        if (n < liste.length) jouerA(n);
        else { idxRef.current = 0; setIdx(0); setTemps(0); setEtat('arret'); }
      });
      el.addEventListener('error', () => { setErreur(true); setEtat('arret'); });
    }
    const el = a;
    if (idxRef.current !== i || !el.src) { el.src = url(liste[i]); }
    idxRef.current = i; setIdx(i);
    const lancer = () => {
      try { if (t > 0) el.currentTime = t; } catch { /* rien */ }
      void el.play().then(() => setEtat('lecture')).catch(() => { setErreur(true); setEtat('arret'); });
    };
    if (t > 0 && el.readyState < 1) el.addEventListener('loadedmetadata', lancer, { once: true }); else lancer();
  };

  const basculer = () => {
    if (etat === 'lecture') { audio.current?.pause(); setEtat('pause'); return; }
    arreterVoix(); setErreur(false); chargerDurees();
    if (etat === 'pause' && audio.current) { void audio.current.play().then(() => setEtat('lecture')).catch(() => { setErreur(true); setEtat('arret'); }); return; }
    jouerA(0);
  };

  // Position sur toute la récitation (tous les versets à la suite)
  const connues = durees.length === liste.length && durees.every((d) => d && Number.isFinite(d));
  const debuts = liste.map((_, i) => durees.slice(0, i).reduce<number>((s, d) => s + (d ?? 0), 0));
  const total = connues ? debuts[liste.length - 1] + (durees[liste.length - 1] ?? 0) : 0;
  const position = (debuts[idx] ?? 0) + temps;
  const allerA = (p: number) => {
    const cible = Math.max(0, Math.min(total - 0.1, p));
    let i = liste.length - 1;
    while (i > 0 && debuts[i] > cible) i--;
    jouerA(i, cible - debuts[i]);
  };

  return (
    <div className="space-y-1.5">
      {rappel && <RappelIstiadha />}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={basculer} aria-pressed={etat === 'lecture'}
          className="inline-flex items-center gap-2 rounded-full border-2 border-red-500 bg-red-50 px-4 py-2 text-sm sm:text-base font-black text-red-800 shadow-[0_0_0_3px_rgba(239,68,68,.25)] active:scale-95">
          {etat === 'lecture' ? <Pause className="h-5 w-5" /> : etat === 'pause' ? <Play className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />} Écouter (Al-'Afâsî)
        </button>
        {erreur && <span className="text-xs font-bold text-red-700">📡 Nécessite Internet la 1ʳᵉ fois</span>}
      </div>
      {/* La barre de lecture : on voit l'audio avancer, on peut revenir en arrière */}
      {etat !== 'arret' && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-white/85 px-2 py-1.5 text-red-900">
          <button type="button" onClick={() => (connues ? allerA(position - 5) : jouerA(idx, Math.max(0, temps - 5)))} aria-label="Revenir 5 secondes en arrière"
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-red-300 bg-red-50 px-2 py-1 text-xs font-extrabold active:scale-95">
            <RotateCcw className="h-3.5 w-3.5" /> 5 s
          </button>
          {connues ? (
            <>
              <input type="range" min={0} max={Math.max(1, total)} step={0.5} value={Math.min(position, total)} aria-label="Avancer ou reculer dans la récitation"
                onChange={(e) => allerA(Number(e.target.value))} className="min-w-0 flex-1 accent-red-600" />
              <span className="shrink-0 text-[11px] font-bold tabular-nums">{mmss(position)} / {mmss(total)}</span>
            </>
          ) : (
            <span className="text-xs font-bold">Verset {idx + 1}/{liste.length}…</span>
          )}
        </div>
      )}
    </div>
  );
}
