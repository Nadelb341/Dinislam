import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { estEnModeFantome, lireFantome } from '@/lib/modeFantome';
import { validerEnFantome, type GenreFantome } from '@/lib/validationFantome';
import { cn } from '@/lib/utils';

/**
 * 👻 Bouton visible SEULEMENT en mode fantôme : « Valider » (avec confirmation) ou « ↩️ Invalider » (sans confirmation),
 * écrit avec la session de l'enseignante (`validerEnFantome`). `cles` = requêtes à rafraîchir après coup.
 */
export function BoutonValiderFantome({ genre, id, valide, libelle, cles = [], onFait, className }: {
  genre: GenreFantome; id: string | number; valide: boolean; libelle: string;
  cles?: string[]; onFait?: (valide: boolean) => void; className?: string;
}) {
  const queryClient = useQueryClient();
  const [confirmer, setConfirmer] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!estEnModeFantome()) return null;
  const nom = lireFantome()?.eleveNom ?? 'l\'élève';

  const agir = async (v: boolean) => {
    setBusy(true);
    try {
      await validerEnFantome(genre, id, v);
      toast.success(v ? `✅ « ${libelle} » validée pour ${nom}` : `↩️ « ${libelle} » n'est plus validée pour ${nom}`);
      for (const k of cles) void queryClient.invalidateQueries({ queryKey: [k] });
      onFait?.(v);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Action impossible');
    } finally { setBusy(false); }
  };

  return (
    <>
      <Button type="button" disabled={busy}
        onClick={() => (valide ? void agir(false) : setConfirmer(true))}
        className={cn('w-full font-bold border-2 border-violet-300', valide ? 'bg-white text-violet-800 hover:bg-violet-50' : 'bg-violet-700 hover:bg-violet-800 text-white', className)}>
        {valide ? '👻 ↩️ Invalider (mode fantôme)' : '👻 ✅ Valider à sa place (mode fantôme)'}
      </Button>
      <AlertDialog open={confirmer} onOpenChange={setConfirmer}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Valider « {libelle} » ?</AlertDialogTitle>
            <AlertDialogDescription className="[overflow-wrap:anywhere]">
              Validée pour {nom} par toi (enseignante) : verte chez lui, la suite s'ouvre et elle compte dans ses points.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => void agir(true)}>Valider</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
