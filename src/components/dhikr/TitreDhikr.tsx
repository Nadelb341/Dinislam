import type { ReactNode } from 'react';

/**
 * 🏷️ Le titre d'un dhikr (Nadia, 04/12, page https://claude.ai/artifact/5RtA4pHbW1U6TB7kdXL5h6) : choix 1 « Cartouche crème »
 * (pastille crème bordée d'or, texte prune) + le nom en ARABE DORÉ au-dessus (comme le choix 8). Toujours centré.
 * Couleurs fixes : il est posé sur le fond clair de la carte Dhikr.
 */
export function TitreDhikr({ arabe, children, niveau = 2 }: { arabe?: string | null; children: ReactNode; niveau?: 2 | 3 }) {
  const H = niveau === 2 ? 'h2' : 'h3';
  return (
    <div className="flex flex-col items-center gap-0.5 text-center">
      {arabe && (
        <p dir="rtl" lang="ar" className="font-arabic text-xl sm:text-2xl font-bold leading-[1.5] text-[#9a6408] [text-shadow:0_0_6px_#fff8ec,0_0_2px_#fff] [overflow-wrap:anywhere]">
          {arabe}
        </p>
      )}
      <H className="max-w-full rounded-full border-2 border-[#e3b341] bg-[#fff8ec] px-5 py-1.5 text-lg sm:text-xl font-black leading-tight text-[#2b1630] shadow-[0_3px_12px_rgba(138,83,0,.18),inset_0_0_0_4px_#fff8ec,inset_0_0_0_5px_#f1d79b] [overflow-wrap:anywhere]">
        {children}
      </H>
    </div>
  );
}
