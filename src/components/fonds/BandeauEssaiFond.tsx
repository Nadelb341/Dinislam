import { useNavigate, useLocation } from 'react-router';
import { arreterEssaiFond, useEssaiFond } from '@/lib/essaiFond';
import { FONDS_SAISONS } from '@/lib/fondsEcran';

/**
 * 👀 Petite barre « Essai du fond … » (Nadia, 29/11) : dans la page, sous l'en-tête (jamais posée par-dessus une carte),
 * tant qu'un essai de fond de saison est en cours sur cet appareil. « 🏠 Voir l'accueil » et « ✖ Arrêter l'essai ».
 */
export function BandeauEssaiFond() {
  const essai = useEssaiFond();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (!essai) return null;
  const minutes = Math.max(1, Math.ceil((essai.jusqua - Date.now()) / 60_000));
  return (
    <div role="status" className="mb-3 flex flex-wrap items-center justify-center gap-2 rounded-2xl border-2 border-amber-400 bg-amber-50 px-3 py-2 text-sm font-bold text-amber-950 shadow-sm">
      <span className="min-w-0 text-center">
        👀 Essai : {FONDS_SAISONS[essai.saison].nom} · {essai.moment === 'nuit' ? '🌙 nuit' : '☀️ jour'} <span className="font-normal">(sur ton appareil seulement, encore {minutes} min)</span>
      </span>
      <span className="flex gap-2">
        {pathname !== '/' && (
          <button type="button" onClick={() => navigate('/')} className="rounded-full border-2 border-amber-500 bg-white px-3 py-1 text-xs font-extrabold active:scale-95">🏠 Voir l'accueil</button>
        )}
        <button type="button" onClick={arreterEssaiFond} className="rounded-full bg-amber-600 px-3 py-1 text-xs font-extrabold text-white active:scale-95">✖ Arrêter l'essai</button>
      </span>
    </div>
  );
}
