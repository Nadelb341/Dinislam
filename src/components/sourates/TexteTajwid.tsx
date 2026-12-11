import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { REGLES_TAJWID, lignesLegende, type VersetTajwid } from '@/lib/tajwid';
import { cn } from '@/lib/utils';

/**
 * 🎨 Un verset en couleurs du tajwid (10/12, Nadia). Fond crème TOUJOURS clair (même en mode nuit) :
 * les couleurs du tajwid (bleu foncé, rouge…) restent lisibles sur tous les thèmes.
 * 11/12 (Nadia, idée « 1 ») : `bulle` = verset dans une bulle de parole (coin bas-gauche pointu, bord doré).
 */
export function TexteTajwid({ verset, className, numero, bulle }: { verset: VersetTajwid; className?: string; numero?: number; bulle?: boolean }) {
  return (
    <p dir="rtl" lang="ar"
      className={cn('bg-[#fffdf7] px-3 py-2 text-right text-[#1f1a14] text-[26px] sm:text-[30px] leading-[2.1] [overflow-wrap:anywhere]',
        bulle ? 'rounded-[20px_20px_20px_4px] border-2 border-[#f2d9a8] shadow-sm' : 'rounded-xl border border-[#efe2c4]', className)}
      style={{ fontFamily: "'Amiri Quran', 'Noto Naskh Arabic', serif" }}>
      {verset.map((m, i) => (typeof m === 'string'
        ? <span key={i}>{m}</span>
        : <span key={i} style={{ color: REGLES_TAJWID[m[0]]?.couleur }}>{m[1]}</span>))}
      {numero != null && <span className="text-[#a8803a]"> {'\u06DD'}{numero.toLocaleString('ar-EG', { useGrouping: false })}</span>}
    </p>
  );
}

/** Légende des couleurs (repliée au départ), seulement les règles présentes dans la sourate */
export function LegendeTajwid({ codes }: { codes: string[] }) {
  const [ouvert, setOuvert] = useState(false);
  if (!codes.length) return null;
  return (
    <div className="rounded-xl border-2 border-[#e3c48a] bg-[#fffaf1] text-[#3d2a12]">
      <button type="button" onClick={() => setOuvert((o) => !o)} aria-expanded={ouvert}
        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-extrabold">
        🎨 Les couleurs du tajwid
        <ChevronDown className={cn('h-4 w-4 transition-transform', ouvert && 'rotate-180')} />
      </button>
      {ouvert && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 px-3 pb-3 text-xs">
          {lignesLegende(codes).map((r) => (
            <li key={r.nom} className="flex items-start gap-2 min-w-0">
              <span className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border border-black/10" style={{ background: r.couleur }} />
              <span className="min-w-0 [overflow-wrap:anywhere]"><b>{r.nom}</b> : {r.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
