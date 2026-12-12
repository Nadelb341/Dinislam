import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ecrireOuGarder } from '@/lib/fileHorsLigne';
import { moveToTrash } from '@/lib/trash';
import ConfirmDeleteDialog from '@/components/ui/confirm-delete-dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { Tables } from '@/integrations/supabase/types';
import { memosRanges, memosAJeter } from '@/lib/memosPerso';

type Memo = Tables<'memos_perso'>;
const CLE = ['memos-perso'] as const;

/**
 * 📌 « Mémos perso » (Nadia, 12/12/2026) : moitié HAUTE du post-it de l'accueil, fond JAUNE, pour l'enseignante seule.
 * 🔒 Personne d'autre ne les voit : règle de lecture « autrice seule » (table memos_perso, même pas un autre admin).
 * Ajouter (Entrée pour valider), ✏️ modifier, cocher (confirmation ; décocher sans), 🗑️ supprimer (confirmation → corbeille).
 * Coché = barré en bas 1 mois, puis corbeille (règle du 12/11). Marche sans réseau (écritures gardées puis envoyées).
 */
export function MemosPerso() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [texte, setTexte] = useState('');
  const [edition, setEdition] = useState<{ id: string; texte: string } | null>(null);
  const [aCocher, setACocher] = useState<Memo | null>(null);
  const [aSupprimer, setASupprimer] = useState<Memo | null>(null);
  const nettoye = useRef(false);

  const { data: memos = [] } = useQuery({
    queryKey: CLE,
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from('memos_perso').select('*').order('position').order('created_at');
      if (error) throw error;
      return data || [];
    },
  });

  const poser = (f: (l: Memo[]) => Memo[]) => qc.setQueryData<Memo[]>(CLE, (l) => f(l || []));
  const ecrire = async (o: Parameters<typeof ecrireOuGarder>[0]) => {
    try {
      const r = await ecrireOuGarder(o);
      if (r === 'en_attente') toast('📡 Gardé sur ton téléphone : envoyé au retour du réseau');
      return true;
    } catch (e) {
      toast.error(`Pas enregistré : ${e instanceof Error ? e.message : 'erreur'}`);
      void qc.invalidateQueries({ queryKey: CLE });
      return false;
    }
  };

  // Cochés depuis plus d'un mois → corbeille (une fois par ouverture)
  useEffect(() => {
    if (!user || nettoye.current || !memos.length) return;
    nettoye.current = true;
    memosAJeter(memos, new Date()).forEach(async (m) => {
      if (await moveToTrash(user.id, 'memo_perso', m.id, `📌 ${m.texte.slice(0, 60)}`, m)) {
        await supabase.from('memos_perso').delete().eq('id', m.id);
        poser((l) => l.filter((x) => x.id !== m.id));
      }
    });
  }, [memos, user]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return null;

  const ajouter = async () => {
    const t = texte.trim();
    if (!t) return;
    const m: Memo = {
      id: crypto.randomUUID(), owner_id: user.id, texte: t, fait: false, fait_le: null,
      position: memos.length ? Math.max(...memos.map((x) => x.position)) + 1 : 0,
      created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
    };
    poser((l) => [...l, m]);
    setTexte('');
    await ecrire({ table: 'memos_perso', op: 'insert', rows: [{ id: m.id, owner_id: m.owner_id, texte: m.texte, position: m.position }] });
  };

  const changer = async (m: Memo, values: Partial<Memo>) => {
    poser((l) => l.map((x) => (x.id === m.id ? { ...x, ...values } : x)));
    await ecrire({ table: 'memos_perso', op: 'update', id: m.id, values: { ...values, updated_at: new Date().toISOString() } });
  };

  const finirEdition = async () => {
    if (!edition) return;
    const m = memos.find((x) => x.id === edition.id);
    const t = edition.texte.trim();
    setEdition(null);
    if (m && t && t !== m.texte) await changer(m, { texte: t });
  };

  const supprimer = async (m: Memo) => {
    if (!(await moveToTrash(user.id, 'memo_perso', m.id, `📌 ${m.texte.slice(0, 60)}`, m))) {
      toast.error('📡 Mise en corbeille impossible : le mémo reste là');
      return;
    }
    poser((l) => l.filter((x) => x.id !== m.id));
    if (await ecrire({ table: 'memos_perso', op: 'delete', id: m.id })) toast.success('Mémo mis dans la corbeille (Paramètres)');
  };

  return (
    <div className="space-y-1.5">
      <p className="text-center text-base font-extrabold">📌 Mémos perso</p>
      <p className="text-center text-[11px] font-semibold text-amber-900/75 dark:text-amber-100/75">🔒 Toi seule les vois</p>
      {memosRanges(memos).length > 0 && (
        <ul className="space-y-1">
          {memosRanges(memos).map((m) => (
            <li key={m.id} className="flex items-start gap-2 rounded-lg border border-amber-400/40 bg-white/45 px-2 py-1.5 text-sm dark:bg-black/15">
              <input type="checkbox" checked={m.fait} aria-label={m.fait ? `Décocher « ${m.texte} »` : `Cocher « ${m.texte} »`}
                onChange={() => (m.fait ? void changer(m, { fait: false, fait_le: null }) : setACocher(m))}
                className="mt-0.5 h-5 w-5 shrink-0 accent-amber-600" />
              {edition?.id === m.id ? (
                <textarea autoFocus value={edition.texte} rows={2} aria-label="Modifier le mémo"
                  onChange={(e) => setEdition({ id: m.id, texte: e.target.value })}
                  onBlur={() => void finirEdition()}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void finirEdition(); } if (e.key === 'Escape') setEdition(null); }}
                  className="min-w-0 flex-1 rounded-md border border-amber-400 bg-white px-2 py-1 text-sm text-foreground dark:bg-background" />
              ) : (
                <span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${m.fait ? 'line-through opacity-60' : ''}`}>{m.texte}</span>
              )}
              {edition?.id !== m.id && (
                <span className="flex shrink-0 gap-1">
                  <button type="button" aria-label={`Modifier « ${m.texte} »`} onClick={() => setEdition({ id: m.id, texte: m.texte })}
                    className="grid h-7 w-7 place-items-center rounded-md bg-white/70 text-sm dark:bg-black/20">✏️</button>
                  <button type="button" aria-label={`Supprimer « ${m.texte} »`} onClick={() => setASupprimer(m)}
                    className="grid h-7 w-7 place-items-center rounded-md bg-white/70 text-sm dark:bg-black/20">🗑️</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); void ajouter(); }}>
        <input value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Ajouter un mémo…" aria-label="Nouveau mémo perso"
          maxLength={2000}
          className="min-w-0 flex-1 rounded-lg border border-amber-400/70 bg-white/80 px-2.5 py-1.5 text-sm text-foreground placeholder:text-amber-900/50 dark:bg-background" />
        <button type="submit" disabled={!texte.trim()}
          className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-bold text-white disabled:opacity-50">+ Ajouter</button>
      </form>

      <AlertDialog open={!!aCocher} onOpenChange={(o) => !o && setACocher(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>C'est fait ?</AlertDialogTitle>
            <AlertDialogDescription className="[overflow-wrap:anywhere]">
              {aCocher ? `« ${aCocher.texte} » sera barré et descendra en bas. Il partira dans la corbeille dans 1 mois.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => { const m = aCocher; setACocher(null); if (m) void changer(m, { fait: true, fait_le: new Date().toISOString() }); }}>✅ C'est fait</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ConfirmDeleteDialog
        open={!!aSupprimer}
        onOpenChange={(o) => !o && setASupprimer(null)}
        onConfirm={() => { const m = aSupprimer; setASupprimer(null); if (m) void supprimer(m); }}
        title="Supprimer ce mémo ?"
        description="Il part dans la corbeille de Paramètres, d'où tu pourras le remettre."
      />
    </div>
  );
}
