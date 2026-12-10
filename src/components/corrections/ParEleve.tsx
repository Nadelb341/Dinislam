import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * ✅ Corrections : UNE carte par élève (Nadia, 10/12/2026 : « je veux une carte avec écrit "Liam" en gros et centré, et
 * lorsque je veux voir ce qu'il m'a envoyé, je dois déplier la carte qui lui est dédiée »). Tous ses envois (aujourd'hui,
 * dans 2 jours…) sont réunis dedans, dans l'ordre de la liste. Fermée par défaut.
 */
export function grouperParEleve<T>(items: T[], cle: (x: T) => string): { cle: string; items: T[] }[] {
  const ordre: string[] = [];
  const groupes = new Map<string, T[]>();
  for (const x of items) {
    const k = cle(x);
    if (!groupes.has(k)) { groupes.set(k, []); ordre.push(k); }
    groupes.get(k)!.push(x);
  }
  return ordre.map((k) => ({ cle: k, items: groupes.get(k)! }));
}

export function ParEleve<T>({ items, cle, nom, rendu, libelle = 'envoi' }: {
  items: T[]; cle: (x: T) => string; nom: (x: T) => string; rendu: (x: T) => ReactNode; libelle?: string;
}) {
  const [ouverts, setOuverts] = useState<Set<string>>(new Set());
  const basculer = (k: string) => setOuverts((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  return (
    <div className="space-y-3">
      {grouperParEleve(items, cle).map((g) => {
        const ouvert = ouverts.has(g.cle);
        return (
          <section key={g.cle} className="rounded-2xl border-2 border-primary/25 bg-card shadow-sm overflow-hidden">
            <button type="button" onClick={() => basculer(g.cle)} aria-expanded={ouvert}
              className="w-full flex flex-col items-center gap-1 px-4 py-3 hover:bg-muted/40 transition-colors">
              <span className="text-2xl font-extrabold text-foreground text-center [overflow-wrap:anywhere]">{nom(g.items[0])}</span>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                <span className="rounded-full bg-primary text-primary-foreground px-2.5 py-0.5 text-xs font-bold">{g.items.length}</span>
                {libelle}{g.items.length > 1 ? 's' : ''}
                <ChevronDown className={cn('h-4 w-4 transition-transform', ouvert && 'rotate-180')} />
              </span>
            </button>
            {ouvert && <div className="space-y-3 border-t bg-muted/20 p-3">{g.items.map((x) => rendu(x))}</div>}
          </section>
        );
      })}
    </div>
  );
}
