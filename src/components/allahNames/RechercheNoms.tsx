import { Search, X } from 'lucide-react';
import { C99 } from '@/lib/couleurs99Noms';

/**
 * 🔍 Barre de recherche des 99 noms (demande de Nadia, 27/11) : français, phonétique (avec ou sans accents, tirets, « Al- »),
 * arabe (avec ou sans voyelles), numéro, ou sens. Les résultats s'affichent en direct dans la grille.
 */
export function RechercheNoms({ valeur, onChange, nbResultats }: {
  valeur: string; onChange: (v: string) => void; nbResultats: number | null;
}) {
  return (
    <div className="mx-auto w-full max-w-xl">
      <label htmlFor="recherche-noms" className="sr-only">Chercher un nom d'Allah</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2" style={{ color: C99.emeraude }} aria-hidden="true" />
        <input
          id="recherche-noms"
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
          placeholder="Nom, arabe, numéro, sens…"
          className="w-full rounded-2xl border py-3 pl-11 pr-12 text-base placeholder:text-[#6b6347] focus:outline-none focus:ring-2 focus:ring-[#159b6c] [&::-webkit-search-cancel-button]:hidden"
          style={{ background: C99.tuile, color: C99.texte, borderColor: C99.bordure, boxShadow: C99.ombre }}
        />
        {valeur && (
          <button type="button" onClick={() => onChange('')} aria-label="Effacer la recherche"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[#EF4444] text-white shadow-md hover:bg-[#DC2626]">
            <X className="h-5 w-5" strokeWidth={2.75} />
          </button>
        )}
      </div>
      {nbResultats !== null && (
        <p className="mt-2 text-center text-sm font-semibold" role="status" aria-live="polite" style={{ color: nbResultats ? C99.emeraude : C99.rougeTexte }}>
          {nbResultats === 0
            ? '🔍 Aucun nom ne correspond. Essaie autrement : en français, en phonétique (Rahmân), en arabe (الرحمن) ou avec son numéro.'
            : nbResultats === 1 ? '1 nom trouvé' : `${nbResultats} noms trouvés`}
        </p>
      )}
    </div>
  );
}
