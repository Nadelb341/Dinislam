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
import { TextareaDictee } from '@/components/shared/TextareaDictee';
import VocalEleve from '@/components/evaluations/VocalEleve';
import RecapEleves from '@/components/evaluations/RecapEleves';
import { moveToTrash } from '@/lib/trash';
import { CRITERES_DEFAUT, aideCritere, criteresEleve, formatNote, jjmm, lireNombre, noteFinale, type Critere, type Evaluation, type NoteEleve, type Points } from '@/lib/evaluations';
import { cn, errorMessage } from '@/lib/utils';

/**
 * 🏅 Tableau de bord › « Note pour évaluation » (Nadia, 16/12), juste sous « 📊 Bilan trimestriel ».
 * Présentation de la proposition 1 (matière, date, groupe, puis une ligne par élève : nom + note, mot en dessous),
 * critères de la proposition 3 (ajouter / modifier / supprimer ; un critère sans note ne s'affiche pas chez l'élève),
 * mot du professeur de la proposition 4. Brouillon tant que « Publier » n'est pas touché (les élèves ne voient rien).
 * 17/12 (Nadia) : un ou plusieurs élèves choisis (un groupe entier d'un toucher, ou élève par élève) ; critères choisis
 * pour CHAQUE élève ; champs bien opaques (lisibles sur les fonds d'écran) ; message vocal par élève ; « En savoir + » modifiable.
 * Saisie gardée sur l'appareil en cas d'interruption ; enregistrement possible sans réseau (envoyé au retour).
 */
type Ligne = { id: string; absent: boolean; points: Record<string, string>; note: string; commentaire: string; actifs: string[] | null; audio: string };
type Form = { matiere: string; date_eval: string; group_id: string | null; eleves: string[]; criteres: Critere[]; lignes: Record<string, Ligne> };
type Groupe = { id: string; name: string; membres: { id: string; nom: string }[] };
/** Fond plein (17/12 : « elles sont transparentes et je ne vois pas trop ») */
const PLEIN = 'bg-white dark:bg-slate-900 shadow-sm';
const auj = () => new Date().toLocaleDateString('sv-SE');
const cleBrouillon = (id: string) => `dinislam_evaluation_brouillon_${id}`;
const nouvelId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const ligneVide = (): Ligne => ({ id: nouvelId(), absent: false, points: {}, note: '', commentaire: '', actifs: null, audio: '' });
const pointsDe = (l: Ligne): Points => Object.fromEntries(Object.entries(l.points).map(([k, v]) => [k, lireNombre(v)]).filter(([, v]) => v !== null));
const remplie = (l: Ligne) => l.absent || l.commentaire.trim() !== '' || !!l.audio || lireNombre(l.note) !== null || Object.keys(pointsDe(l)).length > 0;
/** Les points des seuls critères choisis pour cet élève */
const pointsChoisis = (l: Ligne, criteres: Critere[]): Points => {
  const ids = criteresEleve(criteres, l.actifs).map((c) => c.id);
  return Object.fromEntries(Object.entries(pointsDe(l)).filter(([k]) => ids.includes(k)));
};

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
  const { data: annuaire = { groupes: [] as Groupe[], tous: [] as { id: string; nom: string }[] } } = useQuery({
    queryKey: ['evaluations-admin', 'groupes'],
    queryFn: async () => {
      const [{ data: g }, { data: m }, { data: p }, { data: roles }] = await Promise.all([
        supabase.from('student_groups').select('id, name').order('position', { ascending: true, nullsFirst: false }).order('name'),
        supabase.from('student_group_members').select('group_id, user_id'),
        supabase.from('profiles').select('user_id, full_name, is_approved'),
        supabase.from('user_roles').select('user_id').eq('role', 'student'),
      ]);
      const nom = new Map((p || []).map((x) => [x.user_id, x.full_name || 'Élève']));
      const eleves = new Set((roles || []).map((x) => x.user_id));
      const groupes: Groupe[] = (g || []).map((x) => ({
        id: x.id, name: x.name,
        membres: (m || []).filter((y) => y.group_id === x.id).map((y) => ({ id: y.user_id, nom: nom.get(y.user_id) || 'Élève' })).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
      }));
      // Tous les élèves validés (même sans groupe), pour pouvoir en choisir un ou plusieurs
      const tous = (p || []).filter((x) => x.is_approved && eleves.has(x.user_id)).map((x) => ({ id: x.user_id, nom: x.full_name || 'Élève' }))
        .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
      return { groupes, tous };
    },
  });
  useRealtimeRefresh(['evaluations', 'evaluation_notes'], () => { void queryClient.invalidateQueries({ queryKey: ['evaluations-admin'] }); });
  const noms = useMemo(() => new Map(annuaire.tous.map((e) => [e.id, e.nom])), [annuaire.tous]);
  /** Les prénoms des élèves d'une évaluation (17/12 nuit : savoir à qui on a donné la note) */
  const prenomsDe = (ev: Evaluation) => (ev.eleves ?? []).map((id) => (noms.get(id) ?? 'Élève').split(' ')[0]);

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
    return <EditeurEvaluation key={ouverte} evaluation={ev} groupes={annuaire.groupes} tous={annuaire.tous} onFermer={() => setOuverte(null)} />;
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-1" /> Retour</Button>
      <h2 className="text-xl font-extrabold">🏅 Note pour évaluation</h2>
      <p className={cn('rounded-xl p-2.5 text-sm', PLEIN)}>Une note sur 20 et un mot pour chaque élève. Les élèves ne voient rien tant que tu n'as pas touché « 📣 Publier ».</p>
      <Button onClick={() => setOuverte('nouvelle')} className="w-full"><Plus className="h-4 w-4 mr-1" /> Nouvelle évaluation</Button>
      {evaluations.length === 0 && <p className="rounded-xl bg-muted p-3 text-sm">Aucune évaluation pour l'instant.</p>}
      <ul className="space-y-2">
        {evaluations.map((ev) => {
          const m = matiereOf(ev.matiere);
          const prenoms = prenomsDe(ev);
          const g = annuaire.groupes.find((x) => x.id === ev.group_id);
          return (
            <li key={ev.id} className={cn('flex items-center gap-2 rounded-xl border-2 p-2', PLEIN)}>
              <button type="button" onClick={() => setOuverte(ev.id)} className="min-w-0 flex-1 text-left">
                <span className="block font-bold">{jjmm(ev.date_eval)} · {m.emoji} {m.label}</span>
                <span className="block text-xs text-muted-foreground">{prenoms.length ? (prenoms.length > 4 ? `${prenoms.slice(0, 4).join(', ')} +${prenoms.length - 4}` : prenoms.join(', ')) : (g?.name ?? 'Élèves ?')} · {ev.publie ? '✅ Publiée' : '📝 Brouillon (pas encore visible)'}</span>
              </button>
              <Button size="icon" variant="ghost" aria-label="Modifier" onClick={() => setOuverte(ev.id)}><Pencil className="h-4 w-4" /></Button>
              <Button size="icon" variant="ghost" aria-label="Mettre à la corbeille" onClick={() => setASupprimer(ev)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
            </li>
          );
        })}
      </ul>
      <RecapEleves evaluations={evaluations} noms={noms} onOuvrir={(id) => setOuverte(id)} />
      <ConfirmDeleteDialog open={!!aSupprimer} onOpenChange={(o) => { if (!o) setASupprimer(null); }}
        title="Mettre cette évaluation à la corbeille ?"
        description="Elle part avec toutes ses notes ; les élèves ne la verront plus. Tu pourras la restaurer depuis la corbeille."
        onConfirm={() => { if (aSupprimer) void supprimer(aSupprimer); setASupprimer(null); }} />
    </div>
  );
}

function EditeurEvaluation({ evaluation, groupes, tous, onFermer }: {
  evaluation: Evaluation | null;
  groupes: Groupe[];
  tous: { id: string; nom: string }[];
  onFermer: () => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [evalId] = useState(() => evaluation?.id ?? nouvelId());
  const [form, setForm] = useState<Form>(() => ({
    matiere: evaluation?.matiere ?? 'sourate', date_eval: evaluation?.date_eval ?? auj(),
    group_id: evaluation?.group_id ?? null, eleves: evaluation?.eleves ?? [], criteres: evaluation?.criteres ?? CRITERES_DEFAUT, lignes: {},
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
            actifs: n.criteres_actifs ?? null, audio: n.audio_url ?? '',
            points: Object.fromEntries(Object.entries(n.points || {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, formatNote(v as number)])) };
        }
      }
      let f: Partial<Form> = {};
      try { const b = localStorage.getItem(cleBrouillon(evalId)); if (b) { f = JSON.parse(b); toast.info('📝 Ta saisie en cours a été reprise'); } } catch { /* rien */ }
      if (annule) return;
      setForm((x) => {
        const n = { ...x, ...f, lignes: { ...lignes, ...(f.lignes || {}) } };
        // Anciennes évaluations (avant le choix des élèves) : le groupe + les élèves déjà notés
        if (!n.eleves?.length) n.eleves = [...new Set([...(groupes.find((g) => g.id === n.group_id)?.membres.map((m) => m.id) ?? []), ...Object.keys(lignes)])];
        return n;
      });
      setPret(true);
    })();
    return () => { annule = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois à l'ouverture (les groupes sont déjà chargés)
  }, [evaluation, evalId]);

  const maj = (f: (x: Form) => Form) => setForm((x) => {
    const n = f(x);
    try { localStorage.setItem(cleBrouillon(evalId), JSON.stringify(n)); } catch { /* stockage indisponible */ }
    return n;
  });
  // Les élèves choisis, dans l'ordre alphabétique
  const membres = useMemo(() => tous.filter((e) => form.eleves.includes(e.id)), [tous, form.eleves]);
  const basculerEleves = (ids: string[], groupeId: string | null) => maj((x) => {
    const tousDedans = ids.length > 0 && ids.every((id) => x.eleves.includes(id));
    return { ...x, group_id: groupeId ?? x.group_id, eleves: tousDedans ? x.eleves.filter((id) => !ids.includes(id)) : [...new Set([...x.eleves, ...ids])] };
  });
  const vocalALaCorbeille = async (eleve: { id: string; nom: string }, ancien: string) => {
    const l = form.lignes[eleve.id];
    if (!user || !l) return;
    await moveToTrash(user.id, 'evaluation_vocal', l.id, `🎙️ Message vocal · ${eleve.nom} · évaluation du ${jjmm(form.date_eval)}`, { note_id: l.id, audio_url: ancien });
  };
  const ligne = (id: string) => form.lignes[id] ?? ligneVide();
  const changerLigne = (id: string, f: (l: Ligne) => Ligne) => maj((x) => ({ ...x, lignes: { ...x.lignes, [id]: f(x.lignes[id] ?? ligneVide()) } }));

  const enregistrer = async (publier: boolean) => {
    if (!form.eleves.length) { toast.error('Choisis au moins un élève'); return; }
    const criteres = form.criteres.map((c) => ({ ...c, nom: c.nom.trim() || 'Critère' }));
    const ids = membres.map((m) => m.id).filter((id) => form.lignes[id] && remplie(form.lignes[id]));
    if (publier && !ids.length) { toast.error('Aucune note à publier'); return; }
    setEnvoi(true);
    try {
      const dejaPubliee = evaluation?.publie ?? false;
      const r1 = await ecrireOuGarder({ table: 'evaluations', op: 'upsert', rows: [{
        id: evalId, matiere: form.matiere, date_eval: form.date_eval, group_id: form.group_id, eleves: form.eleves, criteres,
        publie: publier || dejaPubliee, publie_le: publier && !dejaPubliee ? new Date().toISOString() : evaluation?.publie_le ?? null, updated_at: new Date().toISOString(),
      }] });
      const rows = ids.map((id) => {
        const l = form.lignes[id];
        return { id: l.id, evaluation_id: evalId, eleve_id: id, absent: l.absent, points: l.absent ? {} : pointsChoisis(l, form.criteres),
          criteres_actifs: l.actifs, audio_url: l.audio || null,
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

      <label className={cn('flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2', PLEIN)}><span>Matière</span>
        <select value={form.matiere} onChange={(e) => maj((x) => ({ ...x, matiere: e.target.value }))} className="bg-transparent font-bold text-right">
          {MATIERES.map((x) => <option key={x.type} value={x.type}>{x.emoji} {x.label}</option>)}
        </select></label>
      <label className={cn('flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2', PLEIN)}><span>Date</span>
        <input type="date" value={form.date_eval} onChange={(e) => maj((x) => ({ ...x, date_eval: e.target.value || auj() }))} className="bg-transparent font-bold text-right" /></label>
      {/* 👥 Élèves (17/12) : un groupe entier d'un toucher, ou un ou plusieurs élèves */}
      <div data-choix-eleves className={cn('rounded-xl border-2 p-3 space-y-2', PLEIN)}>
        <p className="font-extrabold">Élèves <span className="text-sm font-normal text-muted-foreground">({form.eleves.length} choisi{form.eleves.length > 1 ? 's' : ''})</span></p>
        <p className="text-xs text-muted-foreground">Touche un groupe pour ajouter (ou retirer) tous ses élèves, puis ajuste élève par élève.</p>
        <div className="flex flex-wrap gap-1.5">
          {groupes.map((g) => {
            const dedans = g.membres.length > 0 && g.membres.every((m) => form.eleves.includes(m.id));
            return (
              <button key={g.id} type="button" aria-pressed={dedans} onClick={() => basculerEleves(g.membres.map((m) => m.id), g.id)}
                className={cn('rounded-full border-2 px-3 py-1 text-xs font-bold', dedans ? 'border-violet-600 bg-violet-600 text-white' : 'border-violet-300 bg-violet-50 text-violet-900 dark:bg-violet-950/50 dark:text-violet-100')}>
                👥 {g.name}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-1.5 border-t pt-2">
          {tous.map((e) => {
            const choisi = form.eleves.includes(e.id);
            return (
              <button key={e.id} type="button" aria-pressed={choisi} onClick={() => basculerEleves([e.id], null)}
                className={cn('rounded-full border px-2.5 py-1 text-xs font-bold', choisi ? 'border-emerald-600 bg-emerald-600 text-white' : 'bg-background')}>
                {choisi ? '✓ ' : ''}{e.nom}
              </button>
            );
          })}
        </div>
      </div>

      {/* Critères (proposition 3) */}
      <div className={cn('rounded-xl border-2 p-3 space-y-2', PLEIN)}>
        <p className="font-extrabold">Critères <span className="text-xs font-normal text-muted-foreground">(un critère sans note ne s'affiche pas chez l'élève ; « En savoir + » = ce que l'élève lira)</span></p>
        {form.criteres.map((c, i) => (
          <div key={c.id} className="space-y-1 rounded-lg border p-2">
          <div className="flex items-center gap-2">
            <input aria-label={`Nom du critère ${i + 1}`} placeholder="Nom du critère" value={c.nom} onChange={(e) => maj((x) => ({ ...x, criteres: x.criteres.map((y) => y.id === c.id ? { ...y, nom: e.target.value } : y) }))}
              className="min-w-0 flex-1 rounded-lg border-2 px-2 py-1.5 bg-background" />
            <span className="text-sm">sur</span>
            <input aria-label={`Points du critère ${c.nom}`} inputMode="numeric" value={c.max} onChange={(e) => maj((x) => ({ ...x, criteres: x.criteres.map((y) => y.id === c.id ? { ...y, max: Math.max(1, Math.min(100, Number(e.target.value.replace(/\D/g, '')) || 1)) } : y) }))}
              className="w-14 rounded-lg border-2 px-2 py-1.5 text-center bg-background" />
            <Button size="icon" variant="ghost" aria-label={`Supprimer le critère ${c.nom}`} onClick={() => setCritASupprimer(c)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
          </div>
            <textarea aria-label={`En savoir + du critère ${c.nom}`} rows={3} placeholder="En savoir + : explique ce critère avec des mots d'enfant"
              value={c.aide ?? aideCritere(c)} onChange={(e) => maj((x) => ({ ...x, criteres: x.criteres.map((y) => y.id === c.id ? { ...y, aide: e.target.value } : y) }))}
              className="w-full rounded-lg border px-2 py-1 text-xs bg-background" />
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => maj((x) => ({ ...x, criteres: [...x.criteres, { id: nouvelId().slice(0, 8), nom: '', max: 5 }] }))}><Plus className="h-4 w-4 mr-1" /> Ajouter un critère</Button>
      </div>

      {/* Une ligne par élève (proposition 1) */}
      <div className="space-y-1">
        {membres.length === 0 && <p className={cn('rounded-xl p-3 text-sm', PLEIN)}>Choisis un ou plusieurs élèves au-dessus.</p>}
        {membres.map((el) => {
          const l = ligne(el.id);
          const choisis = criteresEleve(form.criteres, l.actifs);
          const auto = noteFinale(choisis, pointsChoisis(l, form.criteres), null);
          const prenom = el.nom.split(' ')[0];
          return (
            <div key={el.id} data-ligne-eleve className={cn('rounded-xl border-2 p-2.5 space-y-1.5', PLEIN)}>
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 font-bold">{el.nom}</span>
                <button type="button" onClick={() => changerLigne(el.id, (x) => ({ ...x, absent: !x.absent }))}
                  className={cn('rounded-lg border-2 px-2 py-1 text-xs font-bold', l.absent && 'border-orange-500 bg-orange-100 text-orange-900')}>Abs.</button>
                {auto !== null && !l.absent
                  ? <span className="w-16 rounded-lg border-2 border-primary py-1 text-center font-extrabold" aria-label={`Note de ${el.nom}`}>{formatNote(auto)}</span>
                  : <input aria-label={`Note sur 20 de ${el.nom}`} inputMode="decimal" disabled={l.absent} placeholder="/20" value={l.absent ? '' : l.note}
                      onChange={(e) => changerLigne(el.id, (x) => ({ ...x, note: e.target.value }))} className="w-16 rounded-lg border-2 py-1 text-center font-extrabold bg-background" />}
              </div>
              {/* 17/12 : les critères de CET élève (touche pour mettre ou enlever) */}
              {!l.absent && form.criteres.length > 0 && (
                <div data-criteres-eleve className="flex flex-wrap gap-1">
                  {form.criteres.map((c) => {
                    const actif = choisis.some((x) => x.id === c.id);
                    return (
                      <button key={c.id} type="button" aria-pressed={actif}
                        onClick={() => changerLigne(el.id, (x) => {
                          const ids = criteresEleve(form.criteres, x.actifs).map((y) => y.id);
                          const n = actif ? ids.filter((id) => id !== c.id) : [...ids, c.id];
                          return { ...x, actifs: n.length === form.criteres.length ? null : form.criteres.map((y) => y.id).filter((id) => n.includes(id)) };
                        })}
                        className={cn('rounded-full border px-2 py-0.5 text-[11px] font-bold', actif ? 'border-sky-600 bg-sky-600 text-white' : 'bg-background text-muted-foreground line-through')}>
                        {c.nom || 'Critère'}
                      </button>
                    );
                  })}
                </div>
              )}
              {!l.absent && choisis.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-1.5">
                  {choisis.map((c) => (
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
              <TextareaDictee aria-label={`Mot pour ${el.nom}`} rows={2} placeholder={`Ton mot pour ${prenom}…`} value={l.commentaire}
                onChange={(e) => changerLigne(el.id, (x) => ({ ...x, commentaire: e.target.value }))}
                className="w-full rounded-lg border border-dashed px-2 py-1 text-sm bg-background" />
              <VocalEleve eleveId={el.id} evalId={evalId} prenom={prenom} url={l.audio}
                onChange={(u) => changerLigne(el.id, (x) => ({ ...x, audio: u }))} onRetirer={(ancien) => vocalALaCorbeille(el, ancien)} />
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 pb-6">
        <Button variant="outline" disabled={envoi} onClick={() => void enregistrer(false)}>💾 Enregistrer</Button>
        <Button disabled={envoi} onClick={() => void enregistrer(true)}>{evaluation?.publie ? '💾 Enregistrer' : '📣 Publier'}</Button>
      </div>
      <p className={cn('text-xs rounded-lg p-2 -mt-4 mb-6', PLEIN)}>{m.emoji} {m.label} · « 📣 Publier » envoie une notification à chaque élève noté et à ses parents.</p>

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
