import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { untypedDb } from '@/lib/untypedDb';
import { ecrireOuGarder } from '@/lib/fileHorsLigne';
import { collectChildren, trashThenDelete } from '@/lib/trash';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

/**
 * 🤲 Onglets de la carte Invocations (Nadia, 10/12/2026) : Quotidien (ouvert par défaut) · Prophètes · Ramadan · Prière,
 * + onglets ajoutés par l'enseignante. Ordre en base (`invocation_onglets.ordre`) = le même pour tous les élèves.
 * Supprimer un onglet → corbeille (avec ses zones de contenu) ; seulement s'il est vide (ses invocations ne sont jamais perdues).
 */
export interface OngletInvocation { id: string; cle: string | null; titre: string; ordre: number }

export const CLE_ONGLET_DEFAUT = 'quotidien';
export const cibleZonesOnglet = (id: string) => `invocations-onglet:${id}`;

/** Ordre affiché : par `ordre`, puis par titre (deux onglets au même rang restent toujours dans le même ordre) */
export function trierOnglets<T extends { ordre: number; titre: string }>(l: T[]): T[] {
  return [...l].sort((a, b) => a.ordre - b.ordre || a.titre.localeCompare(b.titre, 'fr'));
}

/** Onglet d'une invocation : le sien s'il existe encore, sinon Quotidien (onglet supprimé → l'invocation reste visible) */
export function ongletDeLInvocation(ongletId: string | null | undefined, onglets: OngletInvocation[]): string | null {
  if (ongletId && onglets.some((o) => o.id === ongletId)) return ongletId;
  return onglets.find((o) => o.cle === CLE_ONGLET_DEFAUT)?.id ?? onglets[0]?.id ?? null;
}

export function useOngletsInvocations() {
  return useQuery({
    queryKey: ['invocation-onglets'],
    queryFn: async () => {
      const { data, error } = await untypedDb.from('invocation_onglets').select('id, cle, titre, ordre');
      if (error) throw error;
      return trierOnglets((data || []) as OngletInvocation[]);
    },
  });
}

export function BarreOngletsInvocations({ onglets, actif, onChoisir, compte }: {
  onglets: OngletInvocation[]; actif: string | null; onChoisir: (id: string) => void; compte: (id: string) => number;
}) {
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [gerer, setGerer] = useState(false);
  const [edition, setEdition] = useState<{ id: string | null; titre: string } | null>(null);
  const [aSupprimer, setASupprimer] = useState<OngletInvocation | null>(null);
  const rafraichir = () => void queryClient.invalidateQueries({ queryKey: ['invocation-onglets'] });

  const enregistrer = async () => {
    const titre = edition?.titre.trim();
    if (!edition || !titre) return;
    const r = edition.id
      ? await ecrireOuGarder({ table: 'invocation_onglets', op: 'update', id: edition.id, values: { titre } })
      : await ecrireOuGarder({ table: 'invocation_onglets', op: 'insert', rows: [{ titre, ordre: (onglets.at(-1)?.ordre ?? 0) + 1 }] });
    toast.success(r === 'ok' ? (edition.id ? '✏️ Onglet renommé' : '➕ Onglet ajouté') : '📡 Gardé sur cet appareil : envoyé au retour du réseau');
    setEdition(null);
    rafraichir();
  };

  const deplacer = async (i: number, sens: -1 | 1) => {
    const j = i + sens;
    if (j < 0 || j >= onglets.length) return;
    // On renumérote tout (0, 1, 2…) : deux onglets ne partagent jamais le même rang
    const liste = [...onglets];
    [liste[i], liste[j]] = [liste[j], liste[i]];
    queryClient.setQueryData(['invocation-onglets'], liste.map((o, k) => ({ ...o, ordre: k })));
    await Promise.all(liste.map((o, k) => o.ordre === k ? null
      : ecrireOuGarder({ table: 'invocation_onglets', op: 'update', id: o.id, values: { ordre: k } })));
    rafraichir();
  };

  const supprimer = async (o: OngletInvocation) => {
    if (!user) return;
    try {
      const zones = await collectChildren('zones_contenu', 'cible', [cibleZonesOnglet(o.id)]);
      await trashThenDelete({
        userId: user.id, type: 'invocation_onglet', id: o.id, label: `Onglet « ${o.titre} » (Invocations)`, data: o,
        children: [zones], remove: () => untypedDb.from('invocation_onglets').delete().eq('id', o.id),
      });
      toast.success('🗑️ Onglet mis dans la corbeille (Paramètres)');
      if (actif === o.id) onChoisir(onglets.find((x) => x.cle === CLE_ONGLET_DEFAUT)?.id ?? '');
      rafraichir();
    } catch (e) {
      toast.error(navigator.onLine ? (e instanceof Error ? e.message : 'Suppression impossible') : '📡 Nécessite Internet');
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-center gap-2" role="tablist">
        {onglets.map((o, i) => (
          <div key={o.id} className="flex items-center gap-0.5">
            {gerer && (
              <button type="button" aria-label={`Avancer « ${o.titre} »`} disabled={i === 0} onClick={() => void deplacer(i, -1)}
                className="h-8 w-7 grid place-items-center rounded-full bg-card border border-border disabled:opacity-30">
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            <button type="button" role="tab" aria-selected={actif === o.id} onClick={() => onChoisir(o.id)}
              className={cn('rounded-full px-4 py-2 text-sm font-bold border-2 transition-colors [overflow-wrap:anywhere] shadow-sm',
                actif === o.id ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:border-primary/50')}>
              {o.titre}
              <span className="ml-1.5 text-xs opacity-75">({compte(o.id)})</span>
            </button>
            {gerer && (
              <>
                <button type="button" aria-label={`Reculer « ${o.titre} »`} disabled={i === onglets.length - 1} onClick={() => void deplacer(i, 1)}
                  className="h-8 w-7 grid place-items-center rounded-full bg-card border border-border disabled:opacity-30">
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button type="button" aria-label={`Renommer « ${o.titre} »`} onClick={() => setEdition({ id: o.id, titre: o.titre })}
                  className="h-8 w-8 grid place-items-center rounded-full bg-card border border-border">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {o.cle !== CLE_ONGLET_DEFAUT && (
                  <button type="button" aria-label={`Supprimer « ${o.titre} »`} onClick={() => setASupprimer(o)}
                    className="h-8 w-8 grid place-items-center rounded-full bg-card border border-destructive/40 text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        ))}
      </div>
      {isAdmin && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setGerer((g) => !g)}>
            {gerer ? '✅ J\'ai fini' : '✏️ Gérer les onglets'}
          </Button>
          {gerer && (
            <Button size="sm" onClick={() => setEdition({ id: null, titre: '' })}><Plus className="h-4 w-4 mr-1" /> Nouvel onglet</Button>
          )}
        </div>
      )}

      <Dialog open={!!edition} onOpenChange={(o) => { if (!o) setEdition(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{edition?.id ? 'Renommer l\'onglet' : 'Nouvel onglet'}</DialogTitle></DialogHeader>
          <Input autoFocus placeholder="Titre de l'onglet" value={edition?.titre ?? ''}
            onChange={(e) => setEdition((x) => x && { ...x, titre: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void enregistrer(); } }} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEdition(null)}>Annuler</Button>
            <Button disabled={!edition?.titre.trim()} onClick={() => void enregistrer()}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!aSupprimer} onOpenChange={(o) => { if (!o) setASupprimer(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer l'onglet « {aSupprimer?.titre} » ?</AlertDialogTitle>
            <AlertDialogDescription className="[overflow-wrap:anywhere]">
              {aSupprimer && compte(aSupprimer.id) > 0
                ? `Il contient encore ${compte(aSupprimer.id)} invocation(s). Range-les d'abord dans un autre onglet (✏️ sur l'invocation › Onglet), puis supprime l'onglet.`
                : 'Il part dans la corbeille de Paramètres avec ses images, vidéos et textes : tu pourras le remettre.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            {aSupprimer && compte(aSupprimer.id) === 0 && (
              <AlertDialogAction onClick={() => void supprimer(aSupprimer)}>Supprimer</AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
