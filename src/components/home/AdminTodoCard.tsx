import { useEffect, useMemo, useRef, useState } from 'react';
import { DraftDot } from '@/components/shared/DraftDot';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useQuestionsAlphabet } from '@/hooks/useQuestionsAlphabet';
import { rectSortingStrategy } from '@dnd-kit/sortable';
import { toast } from 'sonner';
import { SortableCardList, type DragItemProps } from '@/components/shared/SortableCardList';
import { errorMessage } from '@/lib/utils';
import { useLocation, useNavigate } from 'react-router';
import { supabase } from '@/integrations/supabase/client';
import { ChevronDown } from 'lucide-react';
import { DRAFT_RESUME_EVENT, takeDraftResume } from '@/lib/pendingDrafts';
import { DropoutAlerts } from './DropoutAlerts';
import { AdminTodoGroupDialog } from './AdminTodoGroupDialog';
import { useGroupesCahier, useTachesCahier } from '@/hooks/useCahierTaches';
import { draftKeyOf, isLate, sortTasks, type TodoGroup, type TodoStudent } from '@/lib/adminTasks';

const COLLAPSE_KEY = 'dinislam_todo_collapsed';
const GENERAL: Omit<TodoGroup, 'memberIds'> = { id: null, name: 'Général', color: 'bg-slate-400' };

/**
 * Accueil, enseignante seulement : carte « À FAIRE » (demande de Nadia 2026-10-07, proposition B).
 * Un post-it par groupe d'élèves (les mêmes que dans bouclier › Élèves, un nouveau groupe apparaît tout seul)
 * + « Général ». Chaque post-it montre jusqu'à 4 lignes ; au-delà, on touche le post-it pour tout voir.
 */
export function AdminTodoCard() {
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
  });
  const [openId, setOpenId] = useState<string | null | undefined>(undefined); // undefined = aucun, null = Général
  // 🔴🟠 Pastille touchée (Nadia, 2026-11-21) : le groupe s'ouvre à l'endroit exact (mémo ou devoirs à valider)
  const [aller, setAller] = useState<'memo' | 'valider' | null>(null);
  const ouvrir = (id: string | null, ou: 'memo' | 'valider' | null = null) => { setAller(ou); setOpenId(id); };
  const resumeChecked = useRef(false);
  const location = useLocation();
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);

  // Notification « 📝 À FAIRE » touchée (?open=todo) : la carte s'ouvre et on la montre ;
  // « &cahier=1 » (raccourci du bouclier, devoir à valider, brouillon de devoir) : ouvre aussi le cahier de texte (groupe Général)
  const [openCahier, setOpenCahier] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get('open') !== 'todo') return;
    setCollapsed(false);
    if (q.get('cahier') === '1') { setOpenCahier(true); setOpenId(null); }
    // 📌 Post-it « Mémo » de l'accueil (11/12) : ouvre le mémo du groupe touché
    const gq = q.get('groupe');
    if (gq) { setAller(q.get('aller') === 'memo' ? 'memo' : null); setOpenId(gq === 'general' ? null : gq); }
    // 🤖 « Les devoirs de la semaine sont prêts » (mardi soir) : « ✨ Donner au groupe » s'ouvre dans le 1er groupe touché
    if (q.get('donnerGroupe') === '1') { try { sessionStorage.setItem('dinislam_ouvrir_donner_groupe', '1'); } catch { /* stockage indisponible */ } }
    setTimeout(() => sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    // Adresse nettoyée PAR LE ROUTEUR (2026-10-30) : avant, window.history.replaceState laissait le routeur croire que
    // « ?open=todo&cahier=1 » était toujours là → au 2e clic du bouclier, rien ne s'ouvrait
    navigate(location.pathname, { replace: true });
  }, [location.search, location.pathname, navigate]);

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try { localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1'); } catch { /* stockage indisponible */ }
      return !c;
    });
  };

  // Mêmes requêtes que le post-it « Mémo » de l'accueil (hooks/useCahierTaches.ts, 11/12)
  const { data: groups = [] } = useGroupesCahier();
  const { data: tasks = [] } = useTachesCahier();

  const { data: students = [] } = useQuery({
    queryKey: ['admin-todo-students'],
    queryFn: async () => {
      const [{ data: profiles }, { data: admins }] = await Promise.all([
        supabase.from('profiles').select('user_id, full_name').eq('is_approved', true).order('full_name'),
        supabase.from('user_roles').select('user_id').eq('role', 'admin'),
      ]);
      const adminIds = new Set((admins || []).map((a) => a.user_id));
      return (profiles || []).filter((p) => !adminIds.has(p.user_id)) as TodoStudent[];
    },
  });

  // 🟠 Devoirs envoyés par les élèves et pas encore validés (idée C, 2026-10-27) : pastille par post-it
  const { data: aValider = [] } = useQuery({
    queryKey: ['admin-devoirs-rendus', 'todo-a-valider'],
    queryFn: async () => {
      const { data, error } = await supabase.from('devoirs_rendus').select('student_id').eq('statut', 'rendu');
      if (error) throw error;
      return (data || []).map((r) => r.student_id);
    },
  });
  // « Général » = toute la classe ; un groupe = ses élèves
  const aValiderDe = (g: TodoGroup) => (g.id === null ? aValider.length : aValider.filter((id) => g.memberIds.includes(id)).length);

  const queryClient = useQueryClient();
  // ✋ Nouvel ordre des groupes : enregistré dans student_groups.position (le registre, les listes… suivent)
  const rangerGroupes = async (n: (TodoGroup & { id: string })[]) => {
    queryClient.setQueryData(['admin-todo-groups'], n);
    const res = await Promise.all(n.map((g, i) => supabase.from('student_groups').update({ position: (i + 1) * 10 }).eq('id', g.id)));
    const err = res.find((x) => x.error)?.error;
    if (err) toast.error(errorMessage(err)); else toast.success('✋ Ordre des groupes enregistré (registre et listes aussi)');
    for (const k of ['admin-todo-groups', 'student-groups', 'admin-student-groups', 'attendance-groups-overview', 'weekly-program-admin', 'admin-devoirs'])
      void queryClient.invalidateQueries({ queryKey: [k] });
  };
  const allGroups: TodoGroup[] = useMemo(() => [...groups, { ...GENERAL, memberIds: [] }], [groups]);
  // Une tâche dont le groupe a été supprimé retombe dans « Général »
  const groupIds = useMemo(() => new Set(groups.map((g) => g.id)), [groups]);
  const tasksOf = (id: string | null) => tasks.filter((t) => (id === null ? !t.group_id || !groupIds.has(t.group_id) : t.group_id === id));

  // 💬 Questions d'élèves sans réponse (Lettres particulières de l'Alphabet) : pastille 🔴 qui mène à la leçon
  const { data: questions = [] } = useQuestionsAlphabet(true);
  const openCount = tasks.filter((t) => !t.done).length;
  const lateCount = tasks.filter(isLate).length;

  // « Continuer » depuis le message d'ouverture de l'appli : on rouvre le bon post-it
  useEffect(() => {
    if (groups.length === 0) return;
    const tryResume = () => {
      for (const g of [...groups.map((x) => x.id), null]) {
        if (takeDraftResume(draftKeyOf(g))) { setCollapsed(false); setOpenId(g); break; }
      }
    };
    if (!resumeChecked.current) { resumeChecked.current = true; tryResume(); }
    // « Continuer » depuis « Mes brouillons » du bouclier alors que l'accueil est déjà affiché
    window.addEventListener(DRAFT_RESUME_EVENT, tryResume);
    return () => window.removeEventListener(DRAFT_RESUME_EVENT, tryResume);
  }, [groups]);

  const openGroup = openId === undefined ? null : allGroups.find((g) => g.id === openId) ?? null;

  // 🗂️ Une carte de groupe (rendue dans la liste réordonnable, ou seule pour « Général »)
  const carteGroupe = (g: TodoGroup, dragProps?: DragItemProps) => {
            const { ref: dragRef, style: dragStyle, isDragging, ...dragAttrs } = dragProps ?? ({} as Partial<DragItemProps>);
            const { open } = sortTasks(tasksOf(g.id));
            const late = open.some(isLate);
            // 🧩 11/12 (Nadia : « présente les groupes sous forme de tuiles ») : nom centré + pastilles + petit résumé ;
            // le détail des lignes est dans le mémo du groupe (et le post-it « Mémo des groupes » de l'accueil)
            const nCours = open.filter((t) => t.next_course && !t.to_bring).length;
            const nPrep = open.filter((t) => t.to_prepare).length;
            const nApp = open.filter((t) => t.to_bring).length;
            const nMemo = open.filter((t) => !t.next_course && !t.to_prepare).length;
            const resume = [nCours && `🎒 ${nCours}`, nPrep && `📚 ${nPrep}`, nApp && `🧳 ${nApp}`, nMemo && `🗒️ ${nMemo}`].filter(Boolean).join('  ');
            return (
              <button
                key={g.id ?? 'general'}
                type="button"
                onClick={() => ouvrir(g.id)}
                ref={dragRef}
                style={dragStyle}
                {...dragAttrs}
                className={`relative overflow-hidden rounded-2xl bg-card text-center shadow-sm transition-transform active:scale-[0.97] min-w-0 min-h-[84px] touch-manipulation ${isDragging ? 'opacity-40 ring-2 ring-sky-400' : ''}`}
              >
                <span className={`absolute inset-0 opacity-[0.18] ${g.color}`} aria-hidden />
                <span className={`absolute inset-x-0 top-0 h-1.5 ${g.color}`} aria-hidden />
                <span className="relative flex h-full flex-col items-center justify-center gap-1 px-1.5 pb-2 pt-3">
                  <span className="text-[13px] font-extrabold leading-tight text-foreground [overflow-wrap:anywhere]">{g.name}</span>
                  <span className="flex flex-wrap items-center justify-center gap-1">
                    <DraftDot draftKey={draftKeyOf(g.id)} />
                    {/* Pastilles touchables : on va directement à l'endroit concerné */}
                    {aValiderDe(g) > 0 && (
                      <span role="button" tabIndex={0} aria-label={`${aValiderDe(g)} devoir(s) à valider : ouvrir le tableau`}
                        onClick={(e) => { e.stopPropagation(); ouvrir(g.id, 'valider'); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); ouvrir(g.id, 'valider'); } }}
                        className="shrink-0 h-[22px] px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center bg-orange-500 text-white" title="Devoirs envoyés à valider">
                        🟠 {aValiderDe(g)}
                      </span>
                    )}
                    {open.length > 0 && (
                      <span role="button" tabIndex={0} aria-label={`${open.length} ligne(s) dans le mémo : l'ouvrir`}
                        onClick={(e) => { e.stopPropagation(); ouvrir(g.id, 'memo'); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); ouvrir(g.id, 'memo'); } }}
                        className={`shrink-0 min-w-[22px] h-[22px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center bg-destructive text-destructive-foreground ${late ? 'animate-pulse' : ''}`}
                        title="Lignes notées dans le mémo">
                        {open.length}
                      </span>
                    )}
                  </span>
                  {resume && <span className="text-[11px] text-muted-foreground">{resume}</span>}
                </span>
              </button>
            );
  };

  return (
    <section ref={sectionRef} className="scroll-mt-20 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 shadow-sm animate-fade-in">
      <button type="button" onClick={toggleCollapsed} className="w-full flex items-center gap-2 px-4 py-3 text-start" aria-expanded={!collapsed}>
        <span className="text-xl">📓</span>
        {/* Renommée « Cahier de texte » le 2026-10-26 (identifiants internes « todo / admin_tasks » inchangés) */}
        <span className="font-bold tracking-wide text-foreground">CAHIER DE TEXTE</span>
        <DraftDot draftKey="dinislam_admin_task_" />
        {openCount > 0 && (
          <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center bg-destructive text-destructive-foreground ${lateCount ? 'animate-pulse' : ''}`}>
            {openCount > 99 ? '99+' : openCount}
          </span>
        )}
        {lateCount > 0 && <span className="text-xs font-semibold text-destructive">{lateCount} en retard</span>}
        {questions.length > 0 && <span className="h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center bg-destructive text-destructive-foreground animate-pulse">💬 {questions.length}</span>}
        <ChevronDown className={`ms-auto h-5 w-5 text-muted-foreground transition-transform duration-300 ${collapsed ? '' : 'rotate-180'}`} />
      </button>

      {!collapsed && (
        <div className="grid grid-cols-3 md:grid-cols-4 gap-2 px-3 pb-3 items-stretch">
          {/* ✋ Appui long + glisser pour ranger les groupes (2026-11-05) : même ordre partout (registre, listes…). « Général » reste à la fin */}
          <SortableCardList items={groups.filter((g): g is TodoGroup & { id: string } => !!g.id)} strategy={rectSortingStrategy} onReorder={(n) => void rangerGroupes(n)}
            onDragStart={() => { try { navigator.vibrate?.(15); } catch { /* rien */ } }}
            renderItem={(g, dragProps) => carteGroupe(g, dragProps)} />
          {carteGroupe({ ...GENERAL, memberIds: [] })}
        </div>
      )}

      {/* 💬 Questions d'élèves sans réponse : un toucher ouvre la leçon, à l'espace commentaires */}
      {!collapsed && questions.length > 0 && (
        <div className="mx-3 mb-3 rounded-xl border-2 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-2.5 space-y-1.5">
          <p className="text-sm font-bold">🔴 {questions.length} question{questions.length > 1 ? 's' : ''} d'élève sans réponse</p>
          {questions.slice(0, 5).map((q) => (
            <div key={q.id} className="flex items-center gap-2 rounded-lg bg-card border border-border px-2.5 py-1.5 text-[13px]">
              <div className="flex-1 min-w-0">
                {/* Où : la carte, l'onglet et la leçon (Nadia, 2026-11-22) */}
                <p className="text-[11px] text-muted-foreground [overflow-wrap:anywhere]">Carte 🔤 Alphabet › Lettres particulières › <span className="font-semibold text-foreground">{q.titre}</span></p>
                <p><span className="font-bold">{q.auteur || 'Élève'}</span> : <span className="[overflow-wrap:anywhere]">« {q.texte.length > 120 ? `${q.texte.slice(0, 120)}…` : q.texte} »</span></p>
              </div>
              {/* 💬 Répondre : ouvre la leçon sur ce message, la case de réponse prête */}
              <button type="button" onClick={() => navigate(`/alphabet?onglet=particularites&fiche=${q.particularite_id}&message=${q.id}`)}
                className="shrink-0 rounded-full bg-red-500 text-white px-3 py-1.5 text-xs font-bold shadow active:scale-95 transition-transform">💬 Répondre</button>
            </div>
          ))}
          {questions.length > 5 && <p className="text-[11px] text-muted-foreground">+ {questions.length - 5} autre{questions.length - 5 > 1 ? 's' : ''}</p>}
        </div>
      )}

      {/* ⚠️ Élèves qui décrochent (idée 2, 2026-10-08) */}
      {!collapsed && <DropoutAlerts />}

      <AdminTodoGroupDialog
        group={openGroup}
        tasks={openGroup ? tasksOf(openGroup.id) : []}
        students={students}
        onClose={() => { setOpenId(undefined); setOpenCahier(false); setAller(null); }}
        openCahier={openCahier}
        aller={aller}
      />
    </section>
  );
}
