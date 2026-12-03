import { useEffect, useRef, useState } from 'react';
import { DraftDot } from '@/components/shared/DraftDot';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Plus, MoreVertical, Pencil, Trash2, Users, Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { useCreationDraft, useEditDraft, useEditDraftResume } from '@/hooks/useCreationDraft';
import { editDraftKey } from '@/lib/pendingDrafts';
import { DraftRestoredBanner } from '@/components/shared/DraftRestoredBanner';
import { trashThenDelete, collectChildren } from '@/lib/trash';
import { SortableCardList, withResequencedOrder, rectSortingStrategy, DragItemProps } from '@/components/shared/SortableCardList';
import { errorMessage, byName } from '@/lib/utils';

const GROUP_COLORS = [
  { value: 'bg-blue-500', label: 'Bleu', preview: 'bg-blue-500' },
  { value: 'bg-emerald-500', label: 'Vert', preview: 'bg-emerald-500' },
  { value: 'bg-amber-500', label: 'Orange', preview: 'bg-amber-500' },
  { value: 'bg-rose-500', label: 'Rose', preview: 'bg-rose-500' },
  { value: 'bg-purple-500', label: 'Violet', preview: 'bg-purple-500' },
  { value: 'bg-cyan-500', label: 'Cyan', preview: 'bg-cyan-500' },
  { value: 'bg-indigo-500', label: 'Indigo', preview: 'bg-indigo-500' },
  { value: 'bg-pink-500', label: 'Rose vif', preview: 'bg-pink-500' },
];

interface StudentGroup {
  id: string;
  name: string;
  color: string;
  display_order: number;
  memberCount: number;
  members: { user_id: string; full_name: string | null; email: string | null }[];
}

type AgeFilter = 'tous' | 'petits' | 'jeunes' | 'adultes';
type GenderFilter = 'tous' | 'fille' | 'garcon';

const getAgeGroup = (dateOfBirth: string | null): string => {
  if (!dateOfBirth) return 'inconnu';
  const birth = new Date(dateOfBirth);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  if (age < 10) return 'petits';
  if (age < 16) return 'jeunes';
  return 'adultes';
};

// Carte de groupe — appui long sur toute la carte pour la déplacer
const DraggableGroupCard = ({
  group,
  onEdit,
  onDelete,
  dragProps,
}: {
  group: StudentGroup;
  onEdit: (group: StudentGroup) => void;
  onDelete: (groupId: string) => void;
  dragProps?: DragItemProps;
}) => {
  const { ref, style: dragStyle, isDragging, ...dragAttrs } = dragProps ?? {};
  // Après un glisser-déposer, le relâchement du doigt ne doit pas ouvrir « Modifier »
  const finDuGlisser = useRef(0);
  useEffect(() => { if (isDragging) finDuGlisser.current = Date.now() + 100000; else if (finDuGlisser.current) finDuGlisser.current = Date.now() + 400; }, [isDragging]);
  return (
    <Card
      ref={ref}
      {...dragAttrs}
      className={`transition-all cursor-pointer hover:shadow-md ${isDragging ? 'opacity-40' : ''}`}
      style={dragStyle}
      // 2026-11-11 (Nadia) : toucher n'importe où sur la carte = « Modifier » (plus seulement par les ⋮)
      onClick={() => { if (!isDragging && Date.now() > finDuGlisser.current) onEdit(group); }}
      role="button"
      aria-label={`Modifier le groupe ${group.name}`}
    >
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-1">
          <div className="flex items-start gap-2 min-w-0 flex-1">
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1 ${group.color}`} />
            <span className="text-sm font-bold leading-tight break-words">{group.name}</span>
            <DraftDot draftKey={editDraftKey('dinislam_student_group', group.id)} tiny className="text-[10px]" />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="z-[600]" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuItem onClick={() => onEdit(group)}>
                <Pencil className="h-4 w-4 mr-2" /> Modifier
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => onDelete(group.id)}
              >
                <Trash2 className="h-4 w-4 mr-2" /> Supprimer
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-2">
          <Badge variant="secondary" className="text-xs">
            {group.memberCount} élève{group.memberCount > 1 ? 's' : ''}
          </Badge>
        </div>
        {group.members.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {/* 2026-11-11 (Nadia) : TOUS les prénoms, plus de « +3 » */}
            {group.members.map(m => (
              <span key={m.user_id} className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                {m.full_name || m.email?.split('@')[0] || '?'}
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const AdminStudentGroups = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<StudentGroup | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupColor, setGroupColor] = useState('bg-blue-500');
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [studentSearch, setStudentSearch] = useState('');
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('tous');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('tous');
  const draft = useCreationDraft('dinislam_student_group', {
    active: dialogOpen && !editingGroup,
    value: { name: groupName, color: groupColor, students: [...selectedStudents] },
    isEmpty: (v) => !v.name.trim() && v.students.length === 0,
    restore: (v) => { setEditingGroup(null); setGroupName(v.name); setGroupColor(v.color); setSelectedStudents(new Set(v.students)); setDialogOpen(true); },
  });
  // Modification pas enregistrée d'un groupe (2026-10-19) ; élèves triés pour comparer avec l'original
  const editDraft = useEditDraft('dinislam_student_group', editingGroup?.id, {
    active: dialogOpen,
    value: { name: groupName, color: groupColor, students: [...selectedStudents].sort() },
    original: editingGroup && { name: editingGroup.name, color: editingGroup.color, students: editingGroup.members.map(m => m.user_id).sort() },
    restore: (v) => { setGroupName(v.name); setGroupColor(v.color); setSelectedStudents(new Set(v.students)); },
  });

  // Fetch groups with members
  const { data: groups = [] } = useQuery({
    queryKey: ['student-groups'],
    queryFn: async () => {
      const { data: groupsData, error } = await supabase
        .from('student_groups')
        .select('*')
        .order('position', { ascending: true, nullsFirst: false })
        .order('name', { ascending: true });
      if (error) throw error;

      const { data: members } = await supabase
        .from('student_group_members')
        .select('group_id, user_id');

      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .eq('is_approved', true)
        .order('full_name', { ascending: true });

      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));

      return (groupsData || []).map((g) => {
        const groupMembers = (members || [])
          .filter((m) => m.group_id === g.id)
          .map((m) => {
            const p = profileMap.get(m.user_id);
            return { user_id: m.user_id, full_name: p?.full_name || null, email: p?.email || null };
          })
          .sort(byName());
        return { ...g, color: g.color ?? '', display_order: g.position ?? 0, memberCount: groupMembers.length, members: groupMembers } satisfies StudentGroup;
      });
    },
  });

  // Fetch all students for selection
  const { data: allStudents = [] } = useQuery({
    queryKey: ['all-students-for-groups'],
    queryFn: async () => {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, full_name, email, gender, date_of_birth')
        .eq('is_approved', true)
        .order('full_name');
      const { data: adminRoles } = await supabase.from('user_roles').select('user_id').eq('role', 'admin');
      const adminIds = new Set((adminRoles || []).map(r => r.user_id));
      return (profiles || []).filter((p) => !adminIds.has(p.user_id));
    },
    enabled: dialogOpen,
  });

  const createOrUpdateMutation = useMutation({
    mutationFn: async () => {
      if (editingGroup) {
        const { error } = await supabase
          .from('student_groups')
          .update({ name: groupName, color: groupColor })
          .eq('id', editingGroup.id);
        if (error) throw error;

        await supabase.from('student_group_members').delete().eq('group_id', editingGroup.id);
        if (selectedStudents.size > 0) {
          const inserts = Array.from(selectedStudents).map(uid => ({ group_id: editingGroup.id, user_id: uid }));
          const { error: e2 } = await supabase.from('student_group_members').insert(inserts);
          if (e2) throw e2;
        }
      } else {
        const { data: newGroup, error } = await supabase
          .from('student_groups')
          .insert({ name: groupName, color: groupColor })
          .select()
          .single();
        if (error) throw error;

        if (selectedStudents.size > 0) {
          const inserts = Array.from(selectedStudents).map(uid => ({ group_id: newGroup.id, user_id: uid }));
          const { error: e2 } = await supabase.from('student_group_members').insert(inserts);
          if (e2) throw e2;
        }
      }
    },
    onSuccess: async () => {
      if (editingGroup) editDraft.done(); else draft.done();
      closeDialog();
      toast.success(editingGroup ? 'Groupe modifié' : 'Groupe créé');
      await queryClient.invalidateQueries({ queryKey: ['student-groups'] });
    },
    onError: (error) => toast.error(`Erreur: ${errorMessage(error)}`),
  });

  // 🗑️ 03/12 (Nadia) : supprimer un groupe demande TOUJOURS une confirmation (avant : suppression directe depuis le menu ⋮)
  const [groupeASupprimer, setGroupeASupprimer] = useState<string | null>(null);
  const handleDeleteGroup = async (groupId: string) => {
    const group = groups.find(g => g.id === groupId);
    queryClient.setQueryData(['student-groups'], (old: StudentGroup[] | undefined) =>
      (old || []).filter(g => g.id !== groupId)
    );
    try {
      if (!group || !user?.id) throw new Error('Groupe introuvable');
      const { memberCount, members, ...groupRow } = group;
      // Membres du groupe (cascade) et tâches liées (lien effacé) gardés avec lui : la restauration remet tout
      await trashThenDelete({ userId: user.id, type: 'student_group', id: groupId, label: group.name || 'Groupe', data: groupRow,
        children: [
          await collectChildren('student_group_members', 'group_id', [groupId]),
          await collectChildren('admin_tasks', 'group_id', [groupId], true),
        ],
        remove: () => supabase.from('student_groups').delete().eq('id', groupId) });
      toast.success('Groupe mis dans la corbeille (Paramètres)');
    } catch (error) {
      queryClient.invalidateQueries({ queryKey: ['student-groups'] });
      toast.error(`Erreur suppression : ${errorMessage(error)}`);
    }
  };

  const reorderGroups = async (newGroups: StudentGroup[]) => {
    const resequenced = withResequencedOrder(newGroups);
    queryClient.setQueryData(['student-groups'], resequenced);
    await Promise.all(
      resequenced.map((g) =>
        supabase
          .from('student_groups')
          .update({ position: g.sort_order })
          .eq('id', g.id)
      )
    );
    toast.success('Ordre mis à jour');
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingGroup(null);
    setGroupName('');
    setGroupColor('bg-blue-500');
    setSelectedStudents(new Set());
    setStudentSearch('');
    setAgeFilter('tous');
    setGenderFilter('tous');
  };

  useEditDraftResume('dinislam_student_group', groups, (g) => openEdit(g));

  const openEdit = (group: StudentGroup) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setGroupColor(group.color);
    setSelectedStudents(new Set(group.members.map(m => m.user_id)));
    setDialogOpen(true);
  };

  // Élèves déjà dans un AUTRE groupe : affichés en grisé (toujours sélectionnables), avec le nom du groupe
  const otherGroupsOf = new Map<string, string[]>();
  for (const g of groups) {
    if (editingGroup && g.id === editingGroup.id) continue;
    for (const m of g.members) otherGroupsOf.set(m.user_id, [...(otherGroupsOf.get(m.user_id) ?? []), g.name]);
  }

  // Élèves qui ne sont dans AUCUN groupe (idées A et C de Nadia, 2026-10-26)
  const dansUnGroupe = new Set(groups.flatMap((g) => g.members.map((m) => m.user_id)));
  const sansGroupe = allStudents.filter((s) => !dansUnGroupe.has(s.user_id));

  // 2026-11-11 (Nadia) : les élèves déjà dans CE groupe en tête de liste (ordre figé à l'ouverture : la liste ne saute pas quand on coche)
  const membresAuDepart = new Set(editingGroup?.members.map((m) => m.user_id) ?? []);
  const filteredStudents = allStudents.filter((s) => {
    if (studentSearch) {
      const q = studentSearch.toLowerCase();
      if (!s.full_name?.toLowerCase().includes(q) && !s.email?.toLowerCase().includes(q)) return false;
    }
    if (ageFilter !== 'tous') {
      if (getAgeGroup(s.date_of_birth) !== ageFilter) return false;
    }
    if (genderFilter !== 'tous') {
      if (s.gender !== genderFilter) return false;
    }
    return true;
  }).sort((a, b) => Number(membresAuDepart.has(b.user_id)) - Number(membresAuDepart.has(a.user_id))
    || Number(dansUnGroupe.has(a.user_id)) - Number(dansUnGroupe.has(b.user_id)));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
          <Users className="h-4 w-4" /> Groupes
        </h3>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Nouveau groupe <DraftDot draftKey="dinislam_student_group" className="ml-1.5" />
        </Button>
      </div>

      {(!groups || groups.length === 0) ? (
        <p className="text-sm text-muted-foreground text-center py-4">Aucun groupe créé</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <SortableCardList
            items={groups}
            onReorder={reorderGroups}
            strategy={rectSortingStrategy}
            renderItem={(group, dragProps) => (
              <DraggableGroupCard
                key={group.id}
                group={group}
                onEdit={openEdit}
                onDelete={(id) => setGroupeASupprimer(id)}
                dragProps={dragProps}
              />
            )}
          />
        </div>
      )}

      {sansGroupe.length > 0 && (
        <div className="rounded-xl border-2 border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-700 p-3">
          <p className="text-sm font-bold text-amber-900 dark:text-amber-100">
            ⚠️ {sansGroupe.length} élève{sansGroupe.length > 1 ? 's n\'ont' : ' n\'a'} aucun groupe
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {sansGroupe.map((s) => (
              <span key={s.user_id} className="rounded-full bg-white/80 dark:bg-amber-900/40 border border-amber-200 dark:border-amber-800 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:text-amber-100 [overflow-wrap:anywhere]">
                {s.full_name || 'Élève'}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-amber-800 dark:text-amber-200">Ouvre un groupe (⋮ › Modifier) : ils sont en haut de la liste.</p>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(v) => { if (!v) closeDialog(); else setDialogOpen(true); }}>
        <DialogContent className="max-w-sm max-h-[85vh] overflow-y-auto" level="nested">
          <DialogHeader>
            <DialogTitle>{editingGroup ? '✏️ Modifier le groupe' : '➕ Nouveau groupe'}</DialogTitle>
            <DialogDescription>
              {editingGroup ? 'Modifiez le nom, la couleur et les élèves' : 'Créez un groupe et sélectionnez les élèves'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {editingGroup && <DraftRestoredBanner draft={editDraft} onCleared={() => openEdit(editingGroup)} />}
            {!editingGroup && <DraftRestoredBanner draft={draft} onCleared={() => { setGroupName(''); setGroupColor('bg-blue-500'); setSelectedStudents(new Set()); }} />}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Nom du groupe</Label>
              <Input value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Ex: Groupe A" />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-semibold">Couleur</Label>
              <div className="flex flex-wrap gap-2">
                {GROUP_COLORS.map(c => (
                  <button
                    key={c.value}
                    onClick={() => setGroupColor(c.value)}
                    className={`w-8 h-8 rounded-full ${c.preview} transition-all ${
                      groupColor === c.value ? 'ring-2 ring-offset-2 ring-primary' : 'hover:scale-110'
                    }`}
                    title={c.label}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Élèves ({selectedStudents.size})</Label>
                <Button
                  variant="ghost" size="sm" className="text-xs h-7"
                  onClick={() => {
                    if (selectedStudents.size === filteredStudents.length && filteredStudents.length > 0) setSelectedStudents(new Set());
                    else setSelectedStudents(new Set(filteredStudents.map((s) => s.user_id)));
                  }}
                >
                  {selectedStudents.size === filteredStudents.length && filteredStudents.length > 0 ? 'Désélectionner' : 'Tout sélectionner'}
                </Button>
              </div>

              {/* Filters */}
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  <Label className="text-xs text-muted-foreground w-full">Catégorie</Label>
                  {([
                    { v: 'tous', l: 'Tous' },
                    { v: 'petits', l: 'Petits' },
                    { v: 'jeunes', l: 'Jeunes' },
                    { v: 'adultes', l: 'Adultes' },
                  ] as const).map(f => (
                    <Button
                      key={f.v}
                      type="button"
                      size="sm"
                      variant={ageFilter === f.v ? 'default' : 'outline'}
                      className="text-xs h-7 px-2"
                      onClick={() => setAgeFilter(f.v)}
                    >
                      {f.l}
                    </Button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  <Label className="text-xs text-muted-foreground w-full">Genre</Label>
                  {([
                    { v: 'tous', l: 'Tous' },
                    { v: 'fille', l: '👧 Filles' },
                    { v: 'garcon', l: '👦 Garçons' },
                  ] as const).map(f => (
                    <Button
                      key={f.v}
                      type="button"
                      size="sm"
                      variant={genderFilter === f.v ? 'default' : 'outline'}
                      className="text-xs h-7 px-2"
                      onClick={() => setGenderFilter(f.v)}
                    >
                      {f.l}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input value={studentSearch} onChange={(e) => setStudentSearch(e.target.value)} placeholder="Rechercher..." className="pl-9" />
              </div>
              <div className="max-h-48 overflow-y-auto border rounded-lg divide-y">
                {filteredStudents.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-3">Aucun élève</p>
                ) : filteredStudents.map((s) => {
                  const ailleurs = otherGroupsOf.get(s.user_id);
                  const grise = !!ailleurs && !selectedStudents.has(s.user_id);
                  return (
                  <div
                    key={s.user_id}
                    onClick={() => {
                      const next = new Set(selectedStudents);
                      if (next.has(s.user_id)) next.delete(s.user_id); else next.add(s.user_id);
                      setSelectedStudents(next);
                    }}
                    className={`flex items-center gap-2 p-2 cursor-pointer hover:bg-muted/50 transition-colors ${grise ? 'bg-muted/40 opacity-50 hover:opacity-80' : ''}`}
                  >
                    <Checkbox checked={selectedStudents.has(s.user_id)} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium [overflow-wrap:anywhere]">{s.full_name || 'Élève'}</p>
                      <p className="text-xs text-muted-foreground truncate">{s.email}</p>
                      {ailleurs && (
                        <p className="text-[11px] font-semibold text-muted-foreground [overflow-wrap:anywhere]">👥 Déjà dans : {ailleurs.join(', ')}</p>
                      )}
                    </div>
                    {s.gender && (
                      <span className="text-xs shrink-0">{s.gender === 'fille' ? '👧' : '👦'}</span>
                    )}
                  </div>
                  );
                })}
              </div>
            </div>

            <Button
              onClick={() => createOrUpdateMutation.mutate()}
              disabled={!groupName.trim() || createOrUpdateMutation.isPending}
              className="w-full"
            >
              {editingGroup ? 'Enregistrer' : 'Créer le groupe'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!groupeASupprimer} onOpenChange={(o) => { if (!o) setGroupeASupprimer(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="[overflow-wrap:anywhere]">
              Supprimer le groupe « {groups.find((g) => g.id === groupeASupprimer)?.name || 'Groupe'} » ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Le groupe part dans la corbeille de Paramètres avec la liste de ses membres. Tu pourras le restaurer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { const id = groupeASupprimer; setGroupeASupprimer(null); if (id) void handleDeleteGroup(id); }}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminStudentGroups;
