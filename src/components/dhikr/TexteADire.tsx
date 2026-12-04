import { useState } from 'react';
import { cn } from '@/lib/utils';
import { BadgeSource } from '@/components/shared/DegreAuthenticite';

/**
 * 📜 Le texte à dire, ALLÉGÉ (Nadia, 04/12 : choix 1 de https://claude.ai/artifact/EoNRJkqWG9PXg76pCyKe4A) :
 * au départ seulement l'ARABE et la PHONÉTIQUE dessous, puis le BADGE du hadith (degré + source, ex. « ✅ Sahih · Boukhari 6306 »,
 * pour voir d'un coup d'œil la source et si c'est sahih, da'if…) ; « ▾ En savoir plus » au-dessus de l'encadré (04/12).
 * « En savoir plus » ouvre 3 onglets (choix « Trois onglets ») : « À dire » (l'arabe et la phonétique), « Sens », « Mérite ».
 * Même encadré beige partout dans la carte Dhikr (chapelets, gestes du matin et du soir).
 */
export function TexteADire({ arabe, phonetique, sens, merite, source, degre, divergence, couleurOr = '#8a5300', compact, grand }: {
  arabe?: string | null; phonetique?: string | null; sens?: string | null; merite?: string | null;
  source?: string | null; degre?: string | null; divergence?: string | null;
  couleurOr?: string;
  /** colonne étroite (à gauche d'un chapelet) : texte un peu plus petit */
  compact?: boolean;
  /** texte court : arabe plus grand */
  grand?: boolean;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [onglet, setOnglet] = useState<'dire' | 'sens' | 'merite'>('dire');
  const lignes = (t: string | null | undefined) => (t ?? '').split('\n').filter(Boolean);
  const long = (arabe ?? '').length > 90;
  const tailleAr = compact ? (long ? 'text-lg sm:text-2xl' : 'text-xl sm:text-3xl') : grand && !long ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl';
  if (!arabe && !phonetique && !sens) return null;
  const aDire = (
    <>
      {lignes(arabe).map((l, i) => (
        <p key={`a${i}`} dir="rtl" lang="ar" className={cn('font-arabic font-bold leading-[1.65] [overflow-wrap:anywhere]', tailleAr)} style={{ color: couleurOr }}>{l}</p>
      ))}
      {lignes(phonetique).map((l, i) => (
        <p key={`p${i}`} className={cn('italic font-black leading-snug [overflow-wrap:anywhere]', compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg')}>{l}</p>
      ))}
    </>
  );
  const ONGLETS = [['dire', 'À dire'], ['sens', 'Sens'], ['merite', 'Mérite']] as const;
  // 04/12 (Nadia, 2ᵉ retour) : « ▾ En savoir plus » AU-DESSUS de l'encadré ; en le touchant, les 3 onglets apparaissent JUSTE DESSOUS
  return (
    <div className="min-w-0 space-y-1.5">
      {(sens || merite) && (
        <div className="flex justify-center">
          <button type="button" aria-expanded={ouvert} onClick={() => { setOuvert((o) => !o); setOnglet('dire'); }}
            className="inline-flex items-center gap-1 rounded-full border border-[#e3cfa6] bg-[#fff8ec] px-3 py-1 text-xs font-extrabold text-[#8a5300] shadow-sm active:scale-95">
            {ouvert ? '▴ Moins' : '▾ En savoir plus'}
          </button>
        </div>
      )}
      {ouvert && (
        <div role="tablist" aria-label="Le dhikr" className="grid grid-cols-3 gap-1">
          {ONGLETS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={onglet === k} onClick={() => setOnglet(k)}
              className={cn('min-w-0 rounded-xl border px-0.5 py-1 text-[11px] sm:text-sm font-extrabold transition active:scale-95',
                onglet === k ? 'border-[#c9961f] bg-[#e3b341] text-[#2b1630]' : 'border-[#e3cfa6] bg-white text-[#2b1630]')}>
              {l}
            </button>
          ))}
        </div>
      )}
      <div className={cn('rounded-2xl border border-[#e3cfa6] bg-[#f6ecd9] shadow-sm text-center space-y-1.5 text-[#2b1630]', compact ? 'px-2 py-2' : 'px-3 py-2.5')}>
        {(!ouvert || onglet === 'dire') && aDire}
        {ouvert && onglet === 'sens' && <p className={cn('font-bold [overflow-wrap:anywhere]', compact ? 'text-xs sm:text-sm' : 'text-sm')}>{sens || '—'}</p>}
        {ouvert && onglet === 'merite' && <p className={cn('font-bold leading-snug [overflow-wrap:anywhere]', compact ? 'text-xs sm:text-sm' : 'text-sm')}>{merite ? `✨ ${merite}` : '—'}</p>}
        {source && <div className="flex justify-center"><BadgeSource source={source} degre={degre} divergence={divergence} /></div>}
      </div>
    </div>
  );
}
