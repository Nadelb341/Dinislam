import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import ConfirmDeleteDialog from '@/components/ui/confirm-delete-dialog';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { untypedDb } from '@/lib/untypedDb';
import { useRealtimeRefresh } from '@/hooks/useRealtimeRefresh';
import { ecrireOuGarder } from '@/lib/fileHorsLigne';
import { sendPushNotification } from '@/lib/pushHelper';
import { collectChildren, trashThenDelete } from '@/lib/trash';
import { MATIERES, matiereOf } from '@/lib/devoirMatieres';
import { CRITERES_DEFAUT, formatNote, jjmm, lireNombre, noteFinale, type Critere, type Evaluation, type NoteEleve, type Points } from '@/lib/evaluations';
import { cn, errorMessage } from '@/lib/utils';

/**
 * 🏅 Tableau de bord › « Note pour évaluation » (Nadia, 16/12), juste sous « 📊 Bilan trimestriel ».
 * Présentation de la proposition 1 (matière, date, groupe, puis une ligne par élève : nom + note, mot en dessous),
 * critères de la proposition 3 (ajouter / modifier / supprimer ; un critère sans note ne s'affiche pas chez l'élève),
 * mot de la maîtresse de la proposition 4. Brouillon tant que « Publier » n'est pas touché (les élèves ne voient rien).
 * Saisie gardée sur l'appareil en cas d'interruption ; enregistrement possible sans réseau (envoyé au retour).
 */
type Ligne = { id: string; absent: boolean; points: Record<string, string>; note: string; commentaire: string };
type Form = { matiere: string; date_eval: string; group_id: string | null; criteres: Critere[]; lignes: Record<string, Ligne> };
const auj = () => new Date().toLocaleDateString('sv-SE');
const cleBrouillon = (id: string) => `dinislam_evaluation_brouillon_${id}`;
const nouvelId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const ligneVide = (): Ligne => ({ id: nouvelId(), absent: false, points: {}, note: '', commentaire: '' });
const pointsDe = (l: Ligne): Points => Object.fromEntries(Object.entries(l.points).map(([k, v]) => [k, lireNombre(v)]).filter(([, v]) => v !== null));
const remplie = (l: Ligne) => l.absent || l.commentaire.trim() !== '' || lireNombre(l.note) !== null || Object.keys(pointsDe(l)).length > 0;

export default function NoteEvaluationAdmin({ onBack }: { onBack: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [ouverte, setOuverte] = useState<string | 'nouvelle' | null>(null);
  const [aSupprimer, setASupprimer] = useState<Evaluation | null>(null);

  const { data: evaluations = [] } = useQuery({
    queryKey: ['evaluations-admin'],
    queryFn: async () => {
      const { data, error } = await untypedDb.from('evaluations').select('*').order('date_eval', { ascending: false }).order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as Evaluation[];
    },
  });
  const { data: groupes = [] } = useQuery({
    queryKey: ['evaluations-admin', 'groupes'],
    queryFn: async () => {
      const [{ data: g }, { data: m }, { data: p }] = await Promise.all([
        supabase.from('student_groups').select('id, name').order('position', { ascending: true, nullsFirst: false }).order('name'),
        supabase.from('student_group_members').select('group_id, user_id'),
        supabase.from('profiles').select('user_id, full_name'),
      ]);
      const nom = new Map((p || []).map((x) => [x.user_id, x.full_name || 'Élève']));
      return (g || []).map((x) => ({
        id: x.id, name: x.name,
        membres: (m || []).filter((y) => y.group_id === x.id).map((y) => ({ id: y.user_id, nom: nom.get(y.user_id) || 'Élève' })).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
      }));
    },
  });
  useRealtimeRefresh(['evaluations', 'evaluation_notes'], () => { void queryClient.invalidateQueries({ queryKey: ['evaluations-admin'] }); });

  const supprimer = async (ev: Evaluation) => {
    try {
      const notes = await collectChildren('evaluation_notes', 'evaluation_id', [ev.id]);
      await trashThenDelete({
        userId: user!.id, type: 'evaluation', id: ev.id, data: ev, children: [notes],
        label: `Évaluation du ${jjmm(ev.date_eval)} · ${matiereOf(ev.matiere).label}`,
        remove: () => untypedDb.from('evaluations').delete().eq('id', ev.id),
      });
      toast.success('Évaluation mise à la corbeille (avec ses notes)');
      void queryClient.invalidateQueries({ queryKey: ['evaluations-admin'] });
      void queryClient.invalidateQueries({ queryKey: ['evaluation-derniere'] });
    } catch (e) { toast.error(errorMessage(e)); }
  };

  if (ouverte) {
    const ev = ouverte === 'nouvelle' ? null : evaluations.find((e) => e.id === ouverte) ?? null;
    return <EditeurEvaluation key={ouverte} evaluation={ev} groupes={groupes} onFermer={() => setOuverte(null)} />;
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-1" /> Retour</Button>
      <h2 className="text-xl font-extrabold">🏅 Note pour évaluation</h2>
      <p className="text-sm text-muted-foreground">Une note sur 20 et un mot pour chaque élève. Les élèves ne voient rien tant que tu n'as pas touché « 📣 Publier ».</p>
      <Button onClick={() => setOuverte('nouvelle')} className="w-full"><Plus className="h-4 w-4 mr-1" /> Nouvelle évaluation</Button>
      {evaluations.length === 0 && <p className="rounded-xl bg-muted p-3 text-sm">Aucune évaluation pour l'instant.</p>}
      <ul className="space-y-2">
        {evaluations.map((ev) => {
          const m = matiereOf(ev.matiere);
          const g = groupes.find((x) => x.id === ev.group_id);
          return (
            <li key={ev.id} className="flex items-center gap-2 rounded-xl border-2 p-2">
              <button type="button" onClick={() => setOuverte(ev.id)} className="min-w-0 flex-1 text-left">
                <span className="block font-bold">{jjmm(ev.date_eval)} · {m.emoji} {m.label}</span>
                <span className="block text-xs text-muted-foreground">{g?.name ?? 'Groupe ?'} · {ev.publie ? '✅ Publiée' : '📝 Brouillon (pas encore visible)'}</span>
              </button>
              <Button size="icon" variant="ghost" aria-label="Modifier" onClick={() => setOuverte(ev.id)}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="Mettre à la corbeille" onClick={() => setASupprimer(ev)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </li>
          );
        })}
      </ul>
      <ConfirmDeleteDialog open={!!aSupprimer} onOpenChange={(o) => { if (!o) setASupprimer(null); }}
        title="Mettre cette évaluation à la corbeille ?"
        description="Elle part avec toutes ses notes ; les élèves ne la verront plus. Tu pourras la restaurer depuis la corbeille."
        onConfirm={() => { if (aSupprimer) void supprimer(aSupprimer); setASupprimer(null); }} />
    </div>
  );
}

function EditeurEvaluation({ evaluation, groupes, onFermer }: {
  evaluation: Evaluation | null;
  groupes: { id: string; name: string; membres: { id: string; nom: string }[] }[];
  onFermer: () => void;
}) {
  const queryClient = useQueryClient();
  const [evalId] = useState(() => evaluation?.id ?? nouvelId());
  const [form, setForm] = useState<Form>(() => ({
    matiere: evaluation?.matiere ?? 'sourate', date_eval: evaluation?.date_eval ?? auj(),
    group_id: evaluation?.group_id ?? null, criteres: evaluation?.criteres ?? CRITERES_DEFAUT, lignes: {},
  }));
  const [pret, setPret] = useState(!evaluation);
  const [critASupprimer, setCritASupprimer] = useState<Critere | null>(null);
  const [envoi, setEnvoi] = useState(false);

  // Notes déjà enregistrées, puis brouillon de l'appareil (s'il y en a un, il est plus récent)
  useEffect(() => {
    let annule = false;
    (async () => {
      const lignes: Record<string, Ligne> = {};
      if (evaluation) {
        const { data } = await untypedDb.from('evaluation_notes').select('*').eq('evaluation_id', evaluation.id);
        for (const n of (data || []) as NoteEleve[]) {
          lignes[n.eleve_id] = { id: n.id, absent: n.absent, commentaire: n.commentaire ?? '', note: n.note === null ? '' : formatNote(Number(n.note)),
            points: Object.fromEntries(Object.entries(n.points || {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, formatNote(v as number)])) };
        }
      }
      let f: Partial<Form> = {};
      try { const b = localStorage.getItem(cleBrouillon(evalId)); if (b) { f = JSON.parse(b); toast.info('📝 Ta saisie en cours a été reprise'); } } catch { /* rien */ }
      if (annule) return;
      setForm((x) => ({ ...x, ...f, lignes: { ...lignes, ...(f.lignes || {}) } }));
      setPret(true);
    })();
    return () => { annule = true; };
  }, [evaluation, evalId]);

  const maj = (f: (x: Form) => Form) => setForm((x) => {
    const n = f(x);
    try { localStorage.setItem(cleBrouillon(evalId), JSON.stringify(n)); } catch { /* stockage indisponible */ }
    return n;
  });
  const membres = useMemo(() => groupes.find((g) => g.id === form.group_id)?.membres ?? [], [groupes, form.group_id]);
  useEffect(() => { if (!form.group_id && groupes.length) setForm((x) => ({ ...x, group_id: groupes[0].id })); }, [groupes, form.group_id]);
  const ligne = (id: string) => form.lignes[id] ?? ligneVide();
  const changerLigne = (id: string, f: (l: Ligne) => Ligne) => maj((x) => ({ ...x, lignes: { ...x.lignes, [id]: f(x.lignes[id] ?? ligneVide()) } }));

  const enregistrer = async (publier: boolean) => {
    if (!form.group_id) { toast.error('Choisis un groupe'); return; }
    const criteres = form.criteres.map((c) => ({ ...c, nom: c.nom.trim() || 'Critère' }));
    const ids = membres.map((m) => m.id).filter((id) => form.lignes[id] && remplie(form.lignes[id]));
    if (publier && !ids.length) { toast.error('Aucune note à publier'); return; }
    setEnvoi(true);
    try {
      const dejaPubliee = evaluation?.publie ?? false;
      const r1 = await ecrireOuGarder({ table: 'evaluations', op: 'upsert', rows: [{
        id: evalId, matiere: form.matiere, date_eval: form.date_eval, group_id: form.group_id, criteres,
        publie: publier || dejaPubliee, publie_le: publier && !dejaPubliee ? new Date().toISOString() : evaluation?.publie_le ?? null, updated_at: new Date().toISOString(),
      }] });
      const rows = ids.map((id) => {
        const l = form.lignes[id];
        return { id: l.id, evaluation_id: evalId, eleve_id: id, absent: l.absent, points: l.absent ? {} : pointsDe(l),
          note: l.absent ? null : lireNombre(l.note), commentaire: l.commentaire.trim() || null, updated_at: new Date().toISOString() };
      });
      const r2 = rows.length ? await ecrireOuGarder({ table: 'evaluation_notes', op: 'upsert', rows }) : 'ok';
      try { localStorage.removeItem(cleBrouillon(evalId)); } catch { /* rien */ }
      if (publier && !dejaPubliee) await prevenir(ids, form);
      toast.success(r1 === 'en_attente' || r2 === 'en_attente' ? '📡 Gardé sur ton téléphone : envoyé au retour du réseau'
        : publier ? '📣 Publiée : les élèves et leurs parents voient leur note' : '💾 Enregistrée (brouillon, pas encore visible)');
      void queryClient.invalidateQueries({ queryKey: ['evaluations-admin'] });
      void queryClient.invalidateQueries({ queryKey: ['evaluation-derniere'] });
      onFermer();
    } catch (e) { toast.error(errorMessage(e)); } finally { setEnvoi(false); }
  };

  if (!pret) return <p className="p-4 text-sm">Chargement…</p>;
  const m = matiereOf(form.matiere);
  return (
    <div className="space-y-3">
      <Button variant="ghost" onClick={onFermer}><ArrowLeft className="h-4 w-4 mr-1" /> Toutes les évaluations</Button>
      <h2 className="text-xl font-extrabold">🏅 {evaluation ? 'Modifier l’évaluation' : 'Nouvelle évaluation'}</h2>
      {evaluation?.publie && <p className="rounded-xl bg-green-50 p-2 text-sm font-bold text-green-900 dark:bg-green-950/40 dark:text-green-100">✅ Déjà publiée : tes changements seront visibles tout de suite.</p>}

      <label className="flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2"><span>Matière</span>
        <select value={form.matiere} onChange={(e) => maj((x) => ({ ...x, matiere: e.target.value }))} className="bg-transparent font-bold text-right">
          {MATIERES.map((x) => <option key={x.type} value={x.type}>{x.emoji} {x.label}</option>)}
        </select></label>
      <label className="flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2"><span>Date</span>
        <input type="date" value={form.date_eval} onChange={(e) => maj((x) => ({ ...x, date_eval: e.target.value || auj() }))} className="bg-transparent font-bold text-right" /></label>
      <label className="flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2"><span>Groupe</span>
        <select value={form.group_id ?? ''} onChange={(e) => maj((x) => ({ ...x, group_id: e.target.value || null }))} className="min-w-0 bg-transparent font-bold text-right">
          {groupes.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select></label>

      {/* Critères (proposition 3) */}
      <div className="rounded-xl border-2 p-3 space-y-2">
        <p className="font-extrabold">Critères <span className="text-xs font-normal text-muted-foreground">(un critère sans note ne s'affiche pas chez l'élève)</span></p>
        {form.criteres.map((c, i) => (
          <div key={c.id} className="flex items-center gap-2">
            <input aria-label={`Nom du critère ${i + 1}`} placeholder="Nom du critère" value={c.nom} onChange={(e) => maj((x) => ({ ...x, criteres: x.criteres.map((y) => y.id === c.id ? { ...y, nom: e.target.value } : y) }))}
              className="min-w-0 flex-1 rounded-lg border-2 px-2 py-1.5 bg-background" />
            <span className="text-sm">sur</span>
            <input aria-label={`Points du critère ${c.nom}`} inputMode="numeric" value={c.max} onChange={(e) => maj((x) => ({ ...x, criteres: x.criteres.map((y) => y.id === c.id ? { ...y, max: Math.max(1, Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 1)) } : y) }))}
              className="w-14 rounded-lg border-2 px-2 py-1.5 text-center bg-background" />
            <Button size="icon" variant="ghost" aria-label={`Supprimer le critère ${c.nom}`} onClick={() => setCritASupprimer(c)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => maj((x) => ({ ...x, criteres: [...x.criteres, { id: nouvelId().slice(0, 8), nom: '', max: 5 }] }))}><Plus className="h-4 w-4 mr-1" /> Ajouter un critère</Button>
      </div>

      {/* Une ligne par élève (proposition 1) */}
      <div className="space-y-1">
        {membres.length === 0 && <p className="rounded-xl bg-muted p-3 text-sm">Aucun élève dans ce groupe.</p>}
        {membres.map((el) => {
          const l = ligne(el.id);
          const pts = pointsDe(l);
          const auto = noteFinale(form.criteres, pts, null);
          return (
            <div key={el.id} data-ligne-eleve className="border-t py-2 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 font-bold">{el.nom}</span>
                <button type="button" onClick={() => changerLigne(el.id, (x) => ({ ...x, absent: !x.absent }))}
                  className={cn('rounded-lg border-2 px-2 py-1 text-xs font-bold', l.absent && 'border-orange-500 bg-orange-100 text-orange-900')}>Abs.</button>
                {auto !== null && !l.absent
                  ? <span className="w-16 rounded-lg border-2 border-primary py-1 text-center font-extrabold" aria-label={`Note de ${el.nom}`}>{formatNote(auto)}</span>
                  : <input aria-label={`Note sur 20 de ${el.nom}`} inputMode="decimal" disabled={l.absent} placeholder="/20" value={l.absent ? '' : l.note}
                      onChange={(e) => changerLigne(el.id, (x) => ({ ...x, note: e.target.value }))} className="w-16 rounded-lg border-2 py-1 text-center font-extrabold bg-background" />}
              </div>
              {!l.absent && form.criteres.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-1.5">
                  {form.criteres.map((c) => (
                    <label key={c.id} className="flex items-center justify-between gap-1 rounded-lg border px-2 py-1 text-xs">
                      <span className="min-w-0 truncate">{c.nom || 'Critère'}</span>
                      <span className="flex items-center gap-0.5 shrink-0">
                        <input aria-label={`${c.nom} de ${el.nom}`} inputMode="decimal" value={l.points[c.id] ?? ''}
                          onChange={(e) => changerLigne(el.id, (x) => ({ ...x, points: { ...x.points, [c.id]: e.target.value } }))}
                          className="w-10 rounded border px-1 text-center bg-background" />/{c.max}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              <textarea aria-label={`Mot pour ${el.nom}`} rows={1} placeholder={`Ton mot pour ${el.nom.split(' ')[0]}…`} value={l.commentaire}
                onChange={(e) => changerLigne(el.id, (x) => ({ ...x, commentaire: e.target.value }))}
                className="w-full rounded-lg border border-dashed px-2 py-1 text-sm bg-background" />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 pb-6">
        <Button variant="outline" disabled={envoi} onClick={() => void enregistrer(false)}>💾 Enregistrer</Button>
        <Button disabled={envoi} onClick={() => void enregistrer(true)}>{evaluation?.publie ? '💾 Enregistrer' : '📣 Publier'}</Button>
      </div>
      <p className="text-xs text-muted-foreground -mt-4 pb-6">{m.emoji} {m.label} · « 📣 Publier » envoie une notification à chaque élève noté et à ses parents.</p>

      <ConfirmDeleteDialog open={!!critASupprimer} onOpenChange={(o) => { if (!o) setCritASupprimer(null); }}
        title={`Supprimer le critère « ${critASupprimer?.nom || 'Critère'} » ?`}
        description="Les points déjà mis pour ce critère ne compteront plus dans la note."
        onConfirm={() => { const c = critASupprimer; if (c) maj((x) => ({ ...x, criteres: x.criteres.filter((y) => y.id !== c.id) })); setCritASupprimer(null); }} />
    </div>
  );
}

/** 🔔 À la publication : l'élève (« eval ») et ses parents reliés (« par_eval »), chacun avec son interrupteur */
async function prevenir(ids: string[], form: Form) {
  const m = matiereOf(form.matiere);
  sendPushNotification({ userIds: ids, category: 'eval', title: '🏅 Ton résultat est arrivé !', body: `Évaluation du ${jjmm(form.date_eval)} · ${m.emoji} ${m.label}`, data: { url: '/' } });
  try {
    const { data } = await supabase.from('parent_links').select('parent_id, child_id').in('child_id', ids);
    const parents = [...new Set((data || []).map((x) => x.parent_id))].filter((p) => !ids.includes(p));
    if (parents.length) sendPushNotification({ userIds: parents, category: 'par_eval', title: '🏅 Résultat d’évaluation de ton enfant', body: `Évaluation du ${jjmm(form.date_eval)} · ${m.emoji} ${m.label}`, data: { url: '/?espace=parents' } });
  } catch (e) { console.error('Notification des parents :', e); }
}
