import { useId } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';
import { useJournee, useMaintenant } from '@/hooks/useDhikrLocal';
import { dhikrDuMoment, type CleQuotidien } from '@/lib/dhikr';
import { cn } from '@/lib/utils';
import { DefsPerles, Perle } from './Perles';
import { dateGregorienne, dateHegire } from '@/lib/dateDuJour';

/**
 * 📿 IDÉE 5 · Petite carte « Dhikr du moment » de l'accueil (élèves).
 * 27/11 (2ᵉ demande, d'après la capture de Nadia) : cadre crème arrondi à liseré doré, étiquette « 🍂 Dhikr du jour » en haut ;
 * à gauche un petit chapelet de perles NACRÉES en cercle avec « 0 /33 » au centre et un cœur doré en haut ; à droite l'arabe
 * en grand, la phonétique dorée en italique, le sens et un gros bouton orange-doré « ▶ Commencer mon dhikr ».
 * Logique inchangée : jusqu'à midi = la série du matin ; de midi à 19 h = 3 dhikr du quotidien au choix (chacun disparaît une
 * fois fait, puis « Tous faits aujourd'hui, ma shâ' Allah ✨ ») ; après 19 h = la série du soir.
 * Tout est lu sur l'appareil (marche sans réseau). Aucun hook après un `return` (règle « l'appli doit toujours s'ouvrir »).
 * Textes courts écrits ici (pas d'import du gros fichier du contenu : la carte de l'accueil reste légère).
 */
interface Affiche { arabe: string; phonetique: string; sens: string; nombre: number }
const QUOTIDIENS_TEXTE: Record<CleQuotidien, { court: string; lien: string; affiche: Affiche }> = {
  apres_priere: {
    court: '33 · 33 · 33 + Lâ ilâha illa-llâh', lien: '/module/dhikr?onglet=tuile&t=jour',
    affiche: { arabe: 'سُبْحَانَ اللَّهِ', phonetique: 'Soubhâna-llâh · Al-hamdou lillâh · Allâhou akbar', sens: 'Le tasbih d\'après la prière', nombre: 33 },
  },
  astaghfirullah: {
    court: '100 × Astaghfirou-llâh', lien: '/module/dhikr?onglet=chapelet&dhikr=astaghfirullah',
    affiche: { arabe: 'أَسْتَغْفِرُ اللَّهَ', phonetique: 'Astaghfirou-llâh', sens: 'Je demande pardon à Allah', nombre: 100 },
  },
  subhanallah_wabihamdihi: {
    court: '100 × Soubhâna-llâhi wa bihamdihi', lien: '/module/dhikr?onglet=chapelet&dhikr=subhanallah_wabihamdihi',
    affiche: { arabe: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', phonetique: 'Soubhâna-llâhi wa bihamdihi', sens: 'Gloire et louange à Allah', nombre: 100 },
  },
};
/** Ce qu'on montre pour les séries (un dhikr de la série, compté au chapelet) */
const SERIE_TEXTE: Record<'matin' | 'soir', Affiche & { titre: string; phrase: string }> = {
  matin: { titre: '🌅 Dhikr du matin', phrase: 'Pour bien commencer la journée', arabe: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', phonetique: 'Soubhâna-llâhi wa bihamdihi', sens: 'Gloire et louange à Allah', nombre: 100 },
  soir: { titre: '🌙 Dhikr du soir · avant de dormir', phrase: 'Quelques gestes, et tu dors protégé', arabe: 'سُبْحَانَ اللَّهِ', phonetique: 'Soubhâna-llâh', sens: 'Gloire à Allah', nombre: 33 },
};

/** Le petit chapelet nacré : 11 perles en cercle, « 0 /33 » au centre, un cœur doré en haut */
function PetitChapelet({ nombre }: { nombre: number }) {
  const uid = useId().replace(/:/g, '');
  const perles = Array.from({ length: 11 }, (_, i) => {
    const a = -Math.PI / 2 + ((i + 0.5) * 2 * Math.PI) / 11;
    return { i, x: 60 + 44 * Math.cos(a), y: 62 + 44 * Math.sin(a) };
  });
  return (
    <div className="relative w-[84px] min-[400px]:w-[96px] sm:w-[120px] aspect-square shrink-0" aria-hidden>
      <svg viewBox="-4.5 -9 129 129" className="absolute inset-0 w-full h-full">
        <DefsPerles uid={uid} style="nacre" />
        <defs><filter id={`${uid}-o`} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.3" floodColor="#7a4b1e" floodOpacity=".3" /></filter></defs>
        <circle cx="60" cy="62" r="44" stroke="#d9b98a" strokeWidth="1.2" fill="none" />
        <circle cx="60" cy="62" r="31" fill="#fffdf8" stroke="#ecd6aa" strokeWidth="1" />
        {perles.map((p) => (
          <g key={p.i} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`} filter={`url(#${uid}-o)`}><Perle uid={uid} style="nacre" r={9} n={p.i} /></g>
        ))}
        {/* Le cœur doré, en haut */}
        <defs><linearGradient id={`${uid}-c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f9dc85" /><stop offset="1" stopColor="#c98f1f" /></linearGradient></defs>
        <path transform="translate(0 -9)" d="M60 24 C60 24 51 18 51 12.5 C51 9 53.6 7 56.2 7 C58 7 59.3 8.2 60 9.6 C60.7 8.2 62 7 63.8 7 C66.4 7 69 9 69 12.5 C69 18 60 24 60 24 Z"
          fill={`url(#${uid}-c)`} stroke="#fff6dc" strokeWidth="1" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center pt-[10%]">
        <p className="font-black tabular-nums leading-none text-[#2b1630]"><span className="text-2xl">0</span><span className="text-sm text-[#8a5300]"> /{nombre}</span></p>
      </div>
    </div>
  );
}

/** 📅 La date du jour (bleu ciel pastel) : sur 2 lignes sur téléphone, sur 1 ligne dès que la place le permet */
function EtiquetteDate({ maintenant }: { maintenant: Date }) {
  const hegire = dateHegire(maintenant);
  return (
    <span className="min-w-0 flex flex-col min-[460px]:flex-row min-[460px]:items-baseline min-[460px]:gap-x-2 rounded-2xl min-[460px]:rounded-full border-2 border-[#9fd0ee] bg-gradient-to-b from-[#f3fbff] to-[#d8effd] px-2.5 py-0.5 leading-tight text-[#1d4f7c] shadow-sm">
      <span className="whitespace-nowrap text-[11px] sm:text-xs font-extrabold">🕌 <span className="capitalize">{dateGregorienne(maintenant)}</span></span>
      {hegire && <span className="whitespace-nowrap text-[10px] sm:text-[11px] font-semibold text-[#3f78a8]">{hegire}</span>}
    </span>
  );
}

/**
 * 🍂 28/11 (Nadia, choix A) : en automne, la carte est tout en haut de l'accueil, posée sur la carte « Dhikr du jour » dessinée
 * dans l'image de fond de l'accueil (`components/home/FondAccueil.tsx`) ; `surFond` = hauteur minimale (en vw) pour la recouvrir.
 */
export default function DhikrDuMoment({ surFond = null }: { surFond?: number | null }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const maintenant = useMaintenant();
  const journee = useJournee(user?.id);
  const carte = dhikrDuMoment(maintenant, journee);

  const serie = carte.creneau === 'journee' ? null : SERIE_TEXTE[carte.creneau === 'soir' ? 'soir' : 'matin'];
  const premier = carte.creneau === 'journee' ? carte.restants[0] ?? null : null;
  const autres = carte.creneau === 'journee' ? carte.restants.slice(1) : [];
  const affiche: Affiche | null = serie ?? (premier ? QUOTIDIENS_TEXTE[premier].affiche : null);
  const faite = carte.creneau !== 'journee' && carte.faite;
  const ouvrir = () => {
    if (carte.creneau !== 'journee') navigate(`/module/dhikr?onglet=series&serie=${carte.creneau === 'soir' ? 'soir' : 'matin'}`);
    else if (premier) navigate(QUOTIDIENS_TEXTE[premier].lien);
  };

  const titre = serie ? serie.titre : premier ? `☀️ ${QUOTIDIENS_TEXTE[premier].court}` : '';
  const bouton = (
    <button type="button" onClick={ouvrir}
      className={cn('mt-1.5 w-full whitespace-nowrap rounded-full py-2.5 px-3 text-base font-black shadow-[0_3px_10px_rgba(205,120,20,.4)] ring-2 ring-white/80 active:scale-[0.98] transition-transform',
        faite ? 'bg-white text-[#6b4200] border border-[#e3b341]' : 'bg-gradient-to-b from-[#ffc164] via-[#f5a03a] to-[#e2861f] text-[#3d1f00]')}>
      {faite ? '🔁 Revoir' : '▶ Commencer mon dhikr'}
    </button>
  );

  const carteJsx = (
    <section aria-label="Dhikr du moment" style={surFond ? { minHeight: `${surFond + 2}vw` } : undefined}
      className={cn('relative border-2 border-[#e3b341] bg-[#fffaf1] text-[#2b1630] shadow-[0_4px_16px_rgba(150,100,30,.18)] px-3 pb-3 mt-3 animate-fade-in',
        surFond ? 'pt-4 rounded-[2rem] outline outline-1 outline-offset-[-6px] outline-[#ecd6aa] flex flex-col justify-center' : 'pt-8 min-[460px]:pt-5 rounded-3xl')}>
      {/* L'étiquette en haut, posée sur le liseré doré (au milieu sur l'image d'automne, comme la carte dessinée).
          📅 01/12 (Nadia) : la date du jour (française + hégire) juste à côté, dans une étiquette bleu ciel pastel,
          avec le même encadrement que « Dhikr du jour » (elle était dans l'ancienne carte « Prochaine prière »). */}
      {surFond ? (
        <span className="absolute left-1/2 -translate-x-1/2 rounded-full border-2 border-[#e3b341] bg-gradient-to-b from-[#fff6df] to-[#fbe7b8] font-extrabold text-[#6b4200] shadow-sm whitespace-nowrap"
          // Sur l'image : même taille que l'étiquette dessinée (≈ 30 % de la largeur), pour la recouvrir entièrement
          style={{ top: '-2.9vw', fontSize: 'clamp(12px, 2.1vw, 22px)', padding: '0.45em 2.4em' }}>
          🍂 Dhikr du jour
        </span>
      ) : (
        <div className="absolute -top-3 left-3 right-3 flex items-start gap-1.5">
          <span className="shrink-0 rounded-full border-2 border-[#e3b341] bg-gradient-to-b from-[#fff6df] to-[#fbe7b8] px-3 py-0.5 text-xs font-extrabold text-[#6b4200] shadow-sm whitespace-nowrap">
            🍂 Dhikr du jour
          </span>
          <EtiquetteDate maintenant={maintenant} />
        </div>
      )}
      {surFond && <div className="mb-1 flex justify-center"><EtiquetteDate maintenant={maintenant} /></div>}
      {affiche ? (
        <>
          {/* 📱 29/11 (Nadia : « pas structuré » sur téléphone) : sur écran étroit, le titre passe AU-DESSUS, sur toute la largeur */}
          <p className="sm:hidden mb-1 text-center font-extrabold uppercase text-[#8a5300] leading-tight" style={{ fontSize: 'clamp(10px, 2.9vw, 12px)' }}>{titre}</p>
          <div className="flex items-center gap-2 sm:gap-3">
            <PetitChapelet nombre={affiche.nombre} />
            <div className="flex-1 min-w-0 text-center space-y-0.5">
              <p className="hidden sm:block text-[11px] font-extrabold uppercase tracking-wide text-[#8a5300]">{titre}</p>
              <p dir="rtl" lang="ar" className="font-arabic text-2xl sm:text-3xl font-bold leading-[1.6] text-[#2b1630]">{affiche.arabe}</p>
              {/* Phonétique coupée seulement entre les dhikr (« · »), jamais au milieu d'un mot */}
              <p className="text-[13px] sm:text-sm italic font-bold leading-snug text-[#a86a00]">
                {affiche.phonetique.split(' · ').map((m, i, t) => (
                  <span key={i} className="whitespace-nowrap">{m}{i < t.length - 1 ? ' · ' : ''}{i < t.length - 1 && <wbr />}</span>
                ))}
              </p>
              <p className="text-xs text-[#5b3a52]">{faite ? '✅ Faite aujourd\'hui, ma shâ\' Allah ✨' : serie ? `${affiche.sens} · ${serie.phrase}` : affiche.sens}</p>
              <div className="hidden sm:block">{bouton}</div>
            </div>
          </div>
          <div className="sm:hidden">{bouton}</div>
        </>
      ) : (
        <p className="py-2 text-center text-sm font-bold">Tous faits aujourd'hui, ma shâ' Allah ✨</p>
      )}
      {autres.length > 0 && (
        <div className={cn('mt-2 grid gap-1.5 sm:flex sm:flex-wrap sm:justify-center', autres.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
          {autres.map((k) => (
            <button key={k} type="button" onClick={() => navigate(QUOTIDIENS_TEXTE[k].lien)}
              className="flex items-center justify-center rounded-2xl sm:rounded-full border-2 border-[#e3b341] bg-white px-2 sm:px-3 py-1.5 text-center text-xs sm:text-sm font-bold leading-tight text-[#4a2c1a] active:scale-95">
              {/* trait d'union insécable : « Soubhâna-llâhi » n'est jamais coupé en deux */}
              📿 {QUOTIDIENS_TEXTE[k].court.replace(/-/g, '\u2011')}
            </button>
          ))}
        </div>
      )}
    </section>
  );
  return carteJsx;
}
