import NoteEvaluationCarte from '@/components/evaluations/NoteEvaluationCarte';
import { useEffect, useRef, useState } from 'react';
import { Version99NomsEleve } from '@/components/allahNames/Version99NomsEleve';
import { CarnetDhikrEleve } from '@/components/dhikr/CarnetEleveAdmin';
import { RenameStudentDialog } from '@/components/admin/RenameStudentDialog';
import { UnconfirmedEmailBadge } from '@/components/admin/UnconfirmedEmailBadge';
import { StudentCurrentPassword } from '@/components/admin/StudentCurrentPassword';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { PASSWORD_HINT, PASSWORD_MAX, passwordOk } from '@/lib/passwordRules';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Users,
  ArrowLeft, User, Search,
  Moon, Sparkles, BookOpen, Hand, BookMarked,
  MessageSquare, CalendarIcon, KeyRound, Eye, EyeOff,
  TrendingDown, Loader2, Trash2, Pencil,
} from 'lucide-react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import AdminStudentGroups from './AdminStudentGroups';
import ConfirmDeleteDialog from '@/components/ui/confirm-delete-dialog';
import SesCartesEleve from '@/components/admin/SesCartesEleve';
import StudentSettingsOverview from '@/components/admin/StudentSettingsOverview';
import { CarnetPresenceEleve } from '@/components/admin/CarnetPresenceEleve';
import { FicheEspaceParents } from '@/components/admin/FicheEspaceParents';
import { AlphabetStudentSummary } from '@/components/alphabet/AlphabetStudentSummary';
import { StudentFollowUp } from './StudentFollowUp';
import { fetchNoPushStudents } from '@/lib/noPushStudents';
import { untypedDb } from '@/lib/untypedDb';
import { errorMessage, byName } from '@/lib/utils';
import { GROUPES_PRIERE, ageDepuis, groupeAuto } from '@/lib/groupesPriere';

interface StudentProgress {
  sourates: { validated: number; total: number };
  ramadan: { completed: number; total: number };
  nourania: { validated: number; total: number };
  prayer: { validated: number; total: number };
  alphabet: { validated: number; total: number };
  invocations: { memorized: number; total: number };
}

interface AdminStudentDetailsProps {
  onBack: () => void;
  /** Recherche pré-remplie (ex. ouverte depuis une tâche liée à un élève) */
  initialSearch?: string;
  /** 🔗 2026-11-26 (Nadia : liens entre cartes, L18) : fiche de cet élève ouverte tout de suite (ex. depuis le Classement) */
  initialStudentId?: string | null;
}

const AdminStudentDetails = ({ onBack, initialSearch, initialStudentId }: AdminStudentDetailsProps) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState(initialSearch ?? '');
  const [selectedStudent, setSelectedStudent] = useState<{
    id: string; email: string; full_name: string | null;
  } | null>(null);
  const ficheInitialeOuverte = useRef<string | null>(null);

  // DOB dialog state
  const [parentsEleve, setParentsEleve] = useState<{ id: string; full_name: string | null } | null>(null);
  const [dobDialogStudent, setDobDialogStudent] = useState<{ id: string; full_name: string | null; prayer_group: string | null } | null>(null);
  const [dobValue, setDobValue] = useState('');
  const [savingDob, setSavingDob] = useState(false);

  // Password dialog state
  const [pwdDialogStudent, setPwdDialogStudent] = useState<{ id: string; full_name: string | null } | null>(null);
  const [renameStudent, setRenameStudent] = useState<{ id: string; full_name: string | null } | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  // Delete confirm state
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; userId: string; name: string }>({ open: false, userId: '', name: '' });

  // Retrograde confirm state
  const [retrogradeTarget, setRetrogradeTarget] = useState<{
    table: 'user_sourate_progress' | 'user_nourania_progress' | 'user_invocation_progress';
    requestTable: 'sourate_validation_requests' | 'nourania_validation_requests' | 'invocation_validation_requests';
    itemIdField: string;
    itemId: string | number;
    label: string;
  } | null>(null);

  const { data: students, isLoading } = useQuery({
    queryKey: ['admin-students-details'],
    queryFn: async () => {
      const [{ data: profiles, error: profilesError }, { data: studentRoles, error: rolesError }] = await Promise.all([
        supabase
          .from('profiles')
          .select('user_id, email, full_name, created_at, date_of_birth, gender, prayer_group, hors_classement, presence_tous_groupes')
          .eq('is_approved', true),
        supabase
          .from('user_roles')
          .select('user_id')
          .eq('role', 'student'),
      ]);

      if (profilesError) throw profilesError;
      if (rolesError) throw rolesError;

      const studentIds = new Set((studentRoles || []).map((role) => role.user_id));
      return (profiles || []).filter((profile) => studentIds.has(profile.user_id));
    },
  });

  // 🔗 L18 : la fiche demandée s'ouvre une seule fois, dès que la liste des élèves est là
  useEffect(() => {
    if (!initialStudentId || !students || ficheInitialeOuverte.current === initialStudentId) return;
    const s = students.find((x) => x.user_id === initialStudentId);
    if (!s) return;
    ficheInitialeOuverte.current = initialStudentId;
    setSelectedStudent({ id: s.user_id, email: s.email || '', full_name: s.full_name });
  }, [initialStudentId, students]);

  const basculerReglage = async (id: string, champ: 'hors_classement' | 'presence_tous_groupes', valeur: boolean) => {
    const { error } = await supabase.from('profiles').update(champ === 'hors_classement' ? { hors_classement: valeur } : { presence_tous_groupes: valeur }).eq('user_id', id);
    if (error) { toast.error(errorMessage(error)); return; }
    queryClient.invalidateQueries({ queryKey: ['admin-students-details'] });
    toast.success(champ === 'hors_classement'
      ? (valeur ? '🏆 Retiré du classement (ses points ne comptent plus pour personne)' : '🏆 Remis dans le classement')
      : (valeur ? '📋 Il apparaît maintenant dans tous les groupes du registre' : '📋 Registre : seulement dans ses groupes'));
  };

  const { data: noPush } = useQuery({ queryKey: ['admin-no-push-students-list'], queryFn: fetchNoPushStudents });
  // 🔴 Chemin rouge (Nadia, 2026-11-18) : un parent a demandé à être relié à ses enfants → le parent ET les enfants en rouge,
  // en tête de liste, et « Parents et téléphones » en rouge dans leur liste d'actions, jusqu'à la confirmation
  const { data: liensAConfirmer } = useQuery({
    queryKey: ['liens-parent-a-confirmer'],
    queryFn: async () => {
      const { data } = await supabase.from('parent_links').select('parent_id, child_id').eq('confirme', false);
      const ids = new Map<string, number>();
      for (const l of data || []) { ids.set(l.parent_id, (ids.get(l.parent_id) || 0) + 1); ids.set(l.child_id, (ids.get(l.child_id) || 0) + 1); }
      return ids;
    },
  });
  const lienAConfirmer = (id: string) => liensAConfirmer?.get(id) || 0;
  const { data: authStatus } = useQuery({
    queryKey: ['admin-students-auth-status'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_students_auth_status');
      if (error) throw error;
      return new Map((data || []).map((r) => [r.user_id, r]));
    },
  });

  const { data: studentProgress } = useQuery({
    queryKey: ['student-progress-details', selectedStudent?.id],
    enabled: !!selectedStudent,
    queryFn: async () => {
      if (!selectedStudent) return null;

      const [
        { data: sourateProgress }, { data: ramadanProgress },
        { data: nouraniaProgress }, { data: prayerProgress },
        { data: alphabetProgress }, { data: invocationProgress },
        { count: totalSourates }, { count: totalRamadanDays },
        { count: totalNouraniaLessons }, { count: totalPrayerCategories },
        { count: totalAlphabetLetters }, { count: totalInvocations },
      ] = await Promise.all([
        supabase.from('user_sourate_progress').select('is_validated').eq('user_id', selectedStudent.id),
        supabase.from('user_ramadan_progress').select('video_watched, quiz_completed, pdf_read').eq('user_id', selectedStudent.id),
        supabase.from('user_nourania_progress').select('is_validated').eq('user_id', selectedStudent.id),
        supabase.from('user_prayer_progress').select('is_validated').eq('user_id', selectedStudent.id),
        supabase.from('user_alphabet_progress').select('is_validated').eq('user_id', selectedStudent.id),
        supabase.from('user_invocation_progress').select('is_memorized').eq('user_id', selectedStudent.id),
        supabase.from('sourates').select('*', { count: 'exact', head: true }),
        supabase.from('ramadan_days').select('*', { count: 'exact', head: true }),
        supabase.from('nourania_lessons').select('*', { count: 'exact', head: true }),
        supabase.from('prayer_categories').select('*', { count: 'exact', head: true }),
        supabase.from('alphabet_letters').select('*', { count: 'exact', head: true }),
        supabase.from('invocations').select('*', { count: 'exact', head: true }),
      ]);
      return {
        sourates: { validated: sourateProgress?.filter(p => p.is_validated).length || 0, total: totalSourates || 0 },
        ramadan: { completed: ramadanProgress?.filter(p => p.quiz_completed).length || 0, total: totalRamadanDays || 0 },
        nourania: { validated: nouraniaProgress?.filter(p => p.is_validated).length || 0, total: totalNouraniaLessons || 0 },
        prayer: { validated: prayerProgress?.filter(p => p.is_validated).length || 0, total: totalPrayerCategories || 0 },
        alphabet: { validated: alphabetProgress?.filter(p => p.is_validated).length || 0, total: totalAlphabetLetters || 0 },
        invocations: { memorized: invocationProgress?.filter(p => p.is_memorized).length || 0, total: totalInvocations || 0 },
      } as StudentProgress;
    },
  });

  // 🏆 Nadia (2026-11-26) : ses points PAR MATIÈRE (même calcul que le total du classement, fonction points_par_matiere)
  const { data: pointsMatiere } = useQuery({
    queryKey: ['points-par-matiere', selectedStudent?.id],
    enabled: !!selectedStudent,
    queryFn: async () => {
      const { data, error } = await untypedDb.rpc('points_par_matiere', { p_user_id: selectedStudent!.id });
      if (error) throw error;
      const parMatiere: Record<string, number> = {};
      for (const l of (data || []) as { action_key: string; points: number }[]) {
        const m = MATIERE_DES_POINTS[l.action_key] || 'autres';
        parMatiere[m] = (parMatiere[m] || 0) + (l.points || 0);
      }
      return parMatiere;
    },
  });

  // Detailed validated items for retrograde
  const { data: validatedDetails } = useQuery({
    queryKey: ['student-validated-details', selectedStudent?.id],
    enabled: !!selectedStudent,
    queryFn: async () => {
      if (!selectedStudent) return null;
      const uid = selectedStudent.id;

      const [
        { data: sourateRows },
        { data: nouraniaRows },
        { data: invocationRows },
      ] = await Promise.all([
        supabase
          .from('user_sourate_progress')
          .select('id, sourate_id, sourates(number, name_french)')
          .eq('user_id', uid)
          .eq('is_validated', true),
        supabase
          .from('user_nourania_progress')
          .select('id, lesson_id, nourania_lessons(lesson_number, title_french)')
          .eq('user_id', uid)
          .eq('is_validated', true),
        supabase
          .from('user_invocation_progress')
          .select('id, invocation_id, invocations(title_french)')
          .eq('user_id', uid)
          .eq('is_validated', true),
      ]);

      return {
        sourates: (sourateRows || []).map((r) => ({
          progressId: r.id,
          itemId: r.sourate_id,
          label: `${r.sourates?.number} — ${r.sourates?.name_french}`,
        })),
        nourania: (nouraniaRows || []).map((r) => ({
          progressId: r.id,
          itemId: r.lesson_id,
          label: `Leçon ${r.nourania_lessons?.lesson_number} — ${r.nourania_lessons?.title_french}`,
        })),
        invocations: (invocationRows || []).map((r) => ({
          progressId: r.id,
          itemId: r.invocation_id,
          label: r.invocations?.title_french,
        })),
      };
    },
  });

  const retrogradeMutation = useMutation({
    mutationFn: async (target: NonNullable<typeof retrogradeTarget>) => {
      if (!selectedStudent) throw new Error('Aucun élève sélectionné');

      // 1. Mettre is_validated = false dans la table de progression
      const { error: progressError } = await untypedDb
        .from(target.table)
        .update({ is_validated: false })
        .eq('user_id', selectedStudent.id)
        .eq(target.itemIdField, target.itemId);
      if (progressError) throw progressError;

      // 2. Supprimer la demande de validation (pour que l'élève puisse re-soumettre)
      await untypedDb
        .from(target.requestTable)
        .delete()
        .eq('user_id', selectedStudent.id)
        .eq(target.itemIdField, target.itemId);

      // 3. 🏆 Nadia (2026-11-26) : rétrogradé = il PERD ses points. Une sourate / leçon aussi « débloquée à la main »
      // garderait ses points (le barème compte validé OU débloqué) : on retire donc aussi ce déblocage.
      if (target.table === 'user_sourate_progress') {
        const { error } = await untypedDb.from('sourate_admin_unlocks').delete().eq('user_id', selectedStudent.id).eq('sourate_id', target.itemId);
        if (error) throw error;
      } else if (target.table === 'user_nourania_progress') {
        const { error } = await untypedDb.from('nourania_admin_unlocks').delete().eq('student_id', selectedStudent.id).eq('lesson_id', target.itemId);
        if (error) throw error;
      }
    },
    onSuccess: (_, target) => {
      toast.success(`🔓 "${target.label}" rétrogradé — l'élève devra re-soumettre`);
      queryClient.invalidateQueries({ queryKey: ['student-progress-details', selectedStudent?.id] });
      queryClient.invalidateQueries({ queryKey: ['student-validated-details', selectedStudent?.id] });
      queryClient.invalidateQueries({ queryKey: ['points-par-matiere', selectedStudent?.id] });
      setRetrogradeTarget(null);
    },
    onError: (err) => {
      toast.error(err.message || 'Erreur lors de la rétrogradation');
    },
  });

  // Élèves qui n'arrivent pas à se connecter (badge jaune) : en haut de la liste
  const hasLoginTrouble = (userId: string) => {
    const st = authStatus?.get(userId);
    if (!st) return false;
    if (!st.email_confirmed) return true;
    if (!st.recovery_sent_at) return false;
    const asked = new Date(st.recovery_sent_at).getTime();
    return asked > Date.now() - 14 * 86400000 && (!st.last_sign_in_at || new Date(st.last_sign_in_at).getTime() < asked);
  };
  const filteredStudents = students?.filter((s) =>
    s.email?.toLowerCase().includes(search.toLowerCase()) ||
    s.full_name?.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => Number(lienAConfirmer(b.user_id) > 0) - Number(lienAConfirmer(a.user_id) > 0) || Number(hasLoginTrouble(b.user_id)) - Number(hasLoginTrouble(a.user_id)) || byName<{ full_name: string | null }>()(a, b));

  // DOB helpers
  const handleDobInputChange = (value: string) => {
    const digits = value.replace(/\D/g, '');
    let formatted = '';
    if (digits.length <= 2) formatted = digits;
    else if (digits.length <= 4) formatted = digits.slice(0, 2) + '/' + digits.slice(2);
    else formatted = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4, 8);
    setDobValue(formatted);
  };

  const parseDobToISO = (dob: string): string | null => {
    const match = dob.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return null;
    const [, day, month, year] = match;
    const d = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (isNaN(d.getTime()) || d.getDate() !== parseInt(day) || d.getMonth() !== parseInt(month) - 1) return null;
    return `${year}-${month}-${day}`;
  };

  const openDobDialog = (student) => {
    setDobDialogStudent({ id: student.user_id, full_name: student.full_name, prayer_group: student.prayer_group ?? null });
    if (student.date_of_birth) {
      const [y, m, d] = student.date_of_birth.split('-');
      setDobValue(`${d}/${m}/${y}`);
    } else {
      setDobValue('');
    }
  };

  // 👶 Statut Petits / Jeunes / Adultes (déplacé du Monitoring, 2026-10-30) : enregistré tout de suite
  const changerStatut = async (groupe: string) => {
    if (!dobDialogStudent) return;
    const { error } = await supabase.from('profiles').update({ prayer_group: groupe }).eq('user_id', dobDialogStudent.id);
    if (error) { toast.error(errorMessage(error) || 'Erreur'); return; }
    setDobDialogStudent((d) => (d ? { ...d, prayer_group: groupe } : d));
    queryClient.invalidateQueries({ queryKey: ['admin-students-details'] });
    toast.success(`Statut : ${GROUPES_PRIERE.find((g) => g.key === groupe)?.label ?? groupe}`);
  };

  const handleSaveDob = async () => {
    if (!dobDialogStudent) return;
    const iso = parseDobToISO(dobValue);
    if (!iso) {
      toast.error('Date invalide. Format : JJ/MM/AAAA');
      return;
    }
    setSavingDob(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ date_of_birth: iso })
        .eq('user_id', dobDialogStudent.id);
      if (error) throw error;
      toast.success('Date de naissance mise à jour ✓');
      queryClient.invalidateQueries({ queryKey: ['admin-students-details'] });
      queryClient.invalidateQueries({ queryKey: ['student-password'] });
      setDobDialogStudent(null);
    } catch (err) {
      toast.error(errorMessage(err) || 'Erreur');
    } finally {
      setSavingDob(false);
    }
  };

  const openPasswordDialog = (student) => {
    setPwdDialogStudent({ id: student.user_id, full_name: student.full_name });
    setNewPassword('');
    setShowCurrentPwd(false);
    setShowNewPwd(false);
  };

  const handleSavePassword = async () => {
    if (!pwdDialogStudent || !passwordOk(newPassword)) return;
    setSavingPwd(true);
    try {
      const res = await supabase.functions.invoke('update-user-password', {
        body: { user_id: pwdDialogStudent.id, new_password: newPassword },
      });
      if (res.error) throw new Error(res.error.message || 'Erreur');
      const body = res.data as { error?: string } | null;
      if (body?.error) throw new Error(body.error);

      toast.success('Mot de passe mis à jour ✓');
      queryClient.invalidateQueries({ queryKey: ['admin-students-details'] });
      queryClient.invalidateQueries({ queryKey: ['student-password', pwdDialogStudent.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-login-trouble'] });
      setPwdDialogStudent(null);
      setNewPassword('');
    } catch (err) {
      toast.error(errorMessage(err) || 'Erreur');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { user_id: userId },
      });
      if (error) {
        // Le vrai message (en français) est dans la réponse de la fonction, pas dans « non-2xx status code »
        let msg = 'La suppression a échoué';
        try { const b = await (error as { context?: Response }).context?.json(); if (b?.error) msg = b.error; } catch { /* réponse illisible */ }
        throw new Error(msg);
      }
      if (data?.error) throw new Error(data.error);
      toast.success(`Élève supprimé ✅${data?.fichiers ? ` (${data.fichiers} fichier${data.fichiers > 1 ? 's' : ''} effacé${data.fichiers > 1 ? 's' : ''})` : ''}`);
      queryClient.invalidateQueries({ queryKey: ['admin-students-details'] });
    } catch (err) {
      toast.error(errorMessage(err) || 'Erreur lors de la suppression');
    }
    setDeleteConfirm({ open: false, userId: '', name: '' });
  };

  const progressBar = (value: number, total: number, label: string, icon: React.ReactNode, matiere?: string) => {
    const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
    const pts = matiere && pointsMatiere ? pointsMatiere[matiere] ?? 0 : null;
    return (
      <div className="space-y-2">
        {/* 2026-11-26 (Nadia) : les points gagnés dans cette matière, au milieu de la ligne */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {icon}
            <span className="text-sm font-medium [overflow-wrap:anywhere]">{label}</span>
          </div>
          {pts !== null ? (
            <span className="justify-self-center whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-amber-800 ring-1 ring-amber-300 dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-700">⭐ {pts} pt{pts > 1 ? 's' : ''}</span>
          ) : <span />}
          <Badge className="justify-self-end" variant={percentage >= 100 ? 'default' : 'outline'}>{percentage}%</Badge>
        </div>
        <Progress value={percentage} className="h-2" />
        <p className="text-xs text-muted-foreground text-right">{value}/{total}</p>
      </div>
    );
  };

  const RetrogradeList = ({
    items,
    table,
    requestTable,
    itemIdField,
    emptyLabel,
  }: {
    items: { progressId: string; itemId: string | number; label: string }[];
    table: NonNullable<typeof retrogradeTarget>['table'];
    requestTable: NonNullable<typeof retrogradeTarget>['requestTable'];
    itemIdField: string;
    emptyLabel: string;
  }) => {
    if (items.length === 0) {
      return <p className="text-sm text-muted-foreground text-center py-4">{emptyLabel}</p>;
    }
    return (
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.progressId}
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-muted/40 border border-border"
          >
            <span className="text-sm text-foreground flex-1 min-w-0 [overflow-wrap:anywhere]">{item.label}</span>
            <Button
              size="sm"
              variant="ghost"
              className="flex-shrink-0 h-7 px-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
              onClick={() => setRetrogradeTarget({ table, requestTable, itemIdField, itemId: item.itemId, label: item.label })}
            >
              <TrendingDown className="h-3.5 w-3.5 mr-1" />
              <span className="text-xs">Rétrograder</span>
            </Button>
          </div>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" /> Retour
        </Button>
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse"><CardContent className="h-20 bg-muted/50" /></Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Retour
        </Button>
        <div>
          <h2 className="text-xl font-bold text-foreground">Élèves</h2>
          <p className="text-sm text-muted-foreground">{students?.length || 0} élève(s)</p>
        </div>
      </div>

      <AdminStudentGroups />

      <div className="border-t pt-4 mt-2">
        <h3 className="text-base font-semibold text-foreground mb-3">📋 Liste des élèves</h3>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Rechercher un élève..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
      </div>

      <div className="space-y-3">
        {filteredStudents?.map((student) => (
          <Card key={student.user_id} className={`hover:bg-muted/50 transition-colors ${lienAConfirmer(student.user_id) ? 'border-2 border-destructive' : ''}`}>
            <CardContent className="p-4 flex items-center justify-between">
              {/* 👆 Toucher la carte = la liste d'actions de l'élève (Nadia, 2026-11-18 : plus de ⋮ à chercher) */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
              <div role="button" tabIndex={0} aria-label={`Actions pour ${student.full_name || 'l\'élève'}`}
                className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer text-start outline-none">
                <div className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${lienAConfirmer(student.user_id) ? 'bg-destructive text-white' : 'bg-primary/10'}`}>
                  <User className={`h-5 w-5 ${lienAConfirmer(student.user_id) ? 'text-white' : 'text-primary'}`} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-foreground [overflow-wrap:anywhere]">{student.full_name || 'Élève'}</p>
                  {lienAConfirmer(student.user_id) > 0 && (
                    <span className="inline-flex items-center gap-1 mt-0.5 rounded-full px-2 py-0.5 text-xs font-bold bg-destructive text-destructive-foreground">👨‍👩‍👧 Lien parent à confirmer</span>
                  )}
                  {noPush?.all.has(student.user_id) && (
                    <span className="inline-flex items-center gap-1 mt-0.5 rounded-full px-2 py-0.5 text-xs font-medium bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-200">
                      🔕 Ne reçoit pas les notifications
                    </span>
                  )}
                  {authStatus?.get(student.user_id)?.email_confirmed === false && (
                    <span onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}><UnconfirmedEmailBadge userId={student.user_id} name={student.full_name || "l'élève"} /></span>
                  )}
                  {(() => {
                    const st = authStatus?.get(student.user_id);
                    if (!st?.email_confirmed || !st.recovery_sent_at) return null;
                    return hasLoginTrouble(student.user_id) ? (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => { e.stopPropagation(); openPasswordDialog(student); }}
                        className="inline-flex items-center gap-1 mt-0.5 rounded-full px-2 py-0.5 text-xs font-medium text-start bg-destructive text-destructive-foreground"
                      >
                        🔑 A demandé un nouveau mot de passe le {new Date(st.recovery_sent_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} · Lui en donner un
                      </button>
                    ) : null;
                  })()}
                  <p className="text-sm text-muted-foreground">{student.email}</p>
                  {student.created_at && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                      📅 Inscrit le {new Date(student.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  )}
                </div>
              </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="z-[600]">
                  <DropdownMenuItem onClick={() => setSelectedStudent({ id: student.user_id, email: student.email || '', full_name: student.full_name })}>
                    <BookOpen className="h-4 w-4 mr-2" /> Voir la progression
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setRenameStudent({ id: student.user_id, full_name: student.full_name })}>
                    <Pencil className="h-4 w-4 mr-2" /> ✏️ Renommer l'élève
                  </DropdownMenuItem>
                  {/* 🧪 Compte d'essai (ex. Test 3, 2026-11-04) : hors du classement, présent dans tous les groupes du registre */}
                  <DropdownMenuItem onClick={() => void basculerReglage(student.user_id, 'hors_classement', !student.hors_classement)}>
                    🏆 {student.hors_classement ? 'Remettre dans le classement' : 'Retirer du classement'}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => void basculerReglage(student.user_id, 'presence_tous_groupes', !student.presence_tous_groupes)}>
                    📋 {student.presence_tous_groupes ? 'Registre : seulement dans ses groupes' : 'Registre : dans tous les groupes'}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => openDobDialog(student)}>
                    <CalendarIcon className="h-4 w-4 mr-2" /> 📅 Changer Date Naissance
                  </DropdownMenuItem>
                  {/* 👨‍👩‍👧 Téléphones des parents, Espace parents, codes, parents reliés (2026-10-30 : avant, caché dans « Voir la progression ») */}
                  <DropdownMenuItem onClick={() => setParentsEleve({ id: student.user_id, full_name: student.full_name })}
                    className={lienAConfirmer(student.user_id) ? 'bg-destructive text-destructive-foreground focus:bg-destructive/90 focus:text-destructive-foreground font-bold' : undefined}>
                    <Users className="h-4 w-4 mr-2" /> 👨‍👩‍👧 Parents et téléphones
                    {lienAConfirmer(student.user_id) > 0 && <span className="ml-auto rounded-full bg-white px-1.5 text-xs font-bold text-destructive">{lienAConfirmer(student.user_id)}</span>}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => openPasswordDialog(student)}>
                    <KeyRound className="h-4 w-4 mr-2" /> 🔑 Modifier le mot de passe
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-red-600 focus:text-red-600"
                    onClick={() => setDeleteConfirm({ open: true, userId: student.user_id, name: student.full_name || 'cet élève' })}
                  >
                    <Trash2 className="h-4 w-4 mr-2" /> Supprimer l'élève
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <div className="flex gap-1 ml-1">
                <Button
                  type="button"
                  size="sm"
                  variant={student.gender === 'garcon' ? 'default' : 'outline'}
                  className="text-xs px-2 py-1 h-7"
                  onClick={async () => {
                    await supabase.from('profiles').update({ gender: 'garcon' }).eq('user_id', student.user_id);
                    queryClient.invalidateQueries({ queryKey: ['admin-students-details'] });
                    toast.success('Genre mis à jour : Garçon ✓');
                  }}
                >
                  👦
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={student.gender === 'fille' ? 'default' : 'outline'}
                  className="text-xs px-2 py-1 h-7"
                  onClick={async () => {
                    await supabase.from('profiles').update({ gender: 'fille' }).eq('user_id', student.user_id);
                    queryClient.invalidateQueries({ queryKey: ['admin-students-details'] });
                    toast.success('Genre mis à jour : Fille ✓');
                  }}
                >
                  👧
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredStudents?.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">Aucun élève trouvé</div>
        )}
      </div>

      {/* Progress dialog */}
      <Dialog open={!!selectedStudent} onOpenChange={() => setSelectedStudent(null)}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto" level="nested">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" /> {selectedStudent?.full_name || 'Élève'}
            </DialogTitle>
          </DialogHeader>
          {studentProgress && (
            <div className="space-y-6 mt-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Email</p>
                <p className="font-medium">{selectedStudent?.email}</p>
              </div>

              {/* Barres de progression */}
              <div className="space-y-4">
                <h4 className="font-semibold text-foreground">Progression par module</h4>
                {progressBar(studentProgress.ramadan.completed, studentProgress.ramadan.total, 'Ramadan', <Moon className="h-4 w-4 text-gold" />, 'ramadan')}
                {progressBar(studentProgress.nourania.validated, studentProgress.nourania.total, 'Nourania', <Sparkles className="h-4 w-4 text-primary" />, 'nourania')}
                {progressBar(studentProgress.alphabet.validated, studentProgress.alphabet.total, 'Alphabet', <BookOpen className="h-4 w-4 text-gold" />, 'alphabet')}
                {progressBar(studentProgress.invocations.memorized, studentProgress.invocations.total, 'Invocations', <MessageSquare className="h-4 w-4 text-primary" />, 'invocations')}
                {progressBar(studentProgress.sourates.validated, studentProgress.sourates.total, 'Sourates', <BookMarked className="h-4 w-4 text-gold" />, 'sourates')}
                {progressBar(studentProgress.prayer.validated, studentProgress.prayer.total, 'Prière', <Hand className="h-4 w-4 text-primary" />, 'priere')}
                {selectedStudent?.id && <CarnetDhikrEleve userId={selectedStudent.id} />}
                {pointsMatiere && <AutresPoints points={pointsMatiere} />}
              </div>

              {/* Réglages de notifications + Espace parents (2026-09-30) */}
              {/* 🔗 2026-11-26 (Nadia : liens entre cartes, L20) : sa présence et son carnet au même endroit */}
              {/* 🏅 16/12 : dernier résultat d'évaluation publié de l'élève */}
              {selectedStudent?.id && <NoteEvaluationCarte eleveId={selectedStudent.id} vide="Aucune évaluation publiée pour cet élève." />}
              {selectedStudent?.id && <CarnetPresenceEleve eleveId={selectedStudent.id} nom={selectedStudent.full_name} />}
              {selectedStudent?.id && <StudentSettingsOverview userId={selectedStudent.id} />}
              {selectedStudent?.id && <SesCartesEleve userId={selectedStudent.id} />}
              {selectedStudent?.id && <Version99NomsEleve userId={selectedStudent.id} />}
              {selectedStudent?.id && <StudentFollowUp userId={selectedStudent.id} />}
              {selectedStudent?.id && <AlphabetStudentSummary userId={selectedStudent.id} />}

              {/* Section Rétrograder */}
              <div className="border-t pt-4">
                <div className="flex items-center gap-2 mb-3">
                  <TrendingDown className="h-4 w-4 text-orange-500" />
                  <h4 className="font-semibold text-foreground">Rétrograder une leçon</h4>
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  Annule la validation d'une leçon — l'élève devra re-soumettre pour passer à la suivante.
                </p>

                <Tabs defaultValue="sourates">
                  <TabsList className="w-full grid grid-cols-3 mb-3">
                    <TabsTrigger value="sourates" className="text-xs">
                      Sourates ({validatedDetails?.sourates.length ?? 0})
                    </TabsTrigger>
                    <TabsTrigger value="nourania" className="text-xs">
                      Nourania ({validatedDetails?.nourania.length ?? 0})
                    </TabsTrigger>
                    <TabsTrigger value="invocations" className="text-xs">
                      Invocations ({validatedDetails?.invocations.length ?? 0})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="sourates">
                    <RetrogradeList
                      items={validatedDetails?.sourates ?? []}
                      table="user_sourate_progress"
                      requestTable="sourate_validation_requests"
                      itemIdField="sourate_id"
                      emptyLabel="Aucune sourate validée"
                    />
                  </TabsContent>

                  <TabsContent value="nourania">
                    <RetrogradeList
                      items={validatedDetails?.nourania ?? []}
                      table="user_nourania_progress"
                      requestTable="nourania_validation_requests"
                      itemIdField="lesson_id"
                      emptyLabel="Aucune leçon Nourania validée"
                    />
                  </TabsContent>

                  <TabsContent value="invocations">
                    <RetrogradeList
                      items={validatedDetails?.invocations ?? []}
                      table="user_invocation_progress"
                      requestTable="invocation_validation_requests"
                      itemIdField="invocation_id"
                      emptyLabel="Aucune invocation validée"
                    />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* AlertDialog de confirmation — rétrograder */}
      <AlertDialog open={!!retrogradeTarget} onOpenChange={(open) => { if (!open) setRetrogradeTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Rétrograder cette leçon ?</AlertDialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              « {retrogradeTarget?.label} »
              <br />
              La validation sera annulée. L'élève devra re-soumettre sa demande avant de passer à la leçon suivante.
            </p>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-orange-600 hover:bg-orange-700 text-white"
              onClick={() => retrogradeTarget && retrogradeMutation.mutate(retrogradeTarget)}
              disabled={retrogradeMutation.isPending}
            >
              {retrogradeMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Oui, rétrograder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 👨‍👩‍👧 Parents et téléphones */}
      <Dialog open={!!parentsEleve} onOpenChange={(o) => { if (!o) setParentsEleve(null); }}>
        <DialogContent className="max-w-md rounded-2xl max-h-[88vh] overflow-y-auto" level="nested">
          <DialogHeader>
            <DialogTitle className="[overflow-wrap:anywhere]">👨‍👩‍👧 Parents et téléphones de {parentsEleve?.full_name || 'l\'élève'}</DialogTitle>
          </DialogHeader>
          {parentsEleve && <FicheEspaceParents userId={parentsEleve.id} />}
        </DialogContent>
      </Dialog>

      {/* DOB dialog */}
      <Dialog open={!!dobDialogStudent} onOpenChange={() => setDobDialogStudent(null)}>
        <DialogContent className="max-w-xs rounded-2xl" level="nested">
          <DialogHeader>
            <DialogTitle>📅 Date de naissance</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{dobDialogStudent?.full_name || 'Élève'}</p>
          <div className="space-y-3 mt-2">
            <Label>Date (JJ/MM/AAAA)</Label>
            <div className="relative">
              <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                inputMode="numeric"
                placeholder="JJ/MM/AAAA"
                value={dobValue}
                onChange={(e) => handleDobInputChange(e.target.value)}
                className="pl-10"
                maxLength={10}
              />
            </div>
            <Button onClick={handleSaveDob} disabled={savingDob || !dobValue} className="w-full">
              {savingDob && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Enregistrer
            </Button>
            {(() => {
              const age = ageDepuis(parseDobToISO(dobValue));
              const actuel = dobDialogStudent?.prayer_group || groupeAuto(age);
              return (
                <div className="space-y-1.5 border-t pt-3">
                  <Label>Statut {age !== null ? `(${age} ans)` : '(âge non renseigné)'}</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {GROUPES_PRIERE.map((g) => (
                      <button key={g.key} type="button" aria-pressed={actuel === g.key} onClick={() => void changerStatut(g.key)}
                        className={`rounded-lg border px-1.5 py-2 text-xs font-bold ${actuel === g.key ? g.actif : 'bg-muted text-muted-foreground border-transparent hover:bg-muted/80'}`}>
                        {g.label}
                      </button>
                    ))}
                  </div>
                  {!dobDialogStudent?.prayer_group && actuel && <p className="text-[11px] text-muted-foreground">Choisi tout seul d'après l'âge : touche un bouton pour le fixer.</p>}
                </div>
              );
            })()}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm dialog */}
      <ConfirmDeleteDialog
        open={deleteConfirm.open}
        onOpenChange={(open) => setDeleteConfirm(prev => ({ ...prev, open }))}
        onConfirm={() => handleDeleteUser(deleteConfirm.userId)}
        title="Supprimer cet élève ?"
        description={`Supprimer définitivement ${deleteConfirm.name} ? Toutes ses données seront effacées. Il devra se réinscrire pour accéder à l'application.`}
      />

      <RenameStudentDialog student={renameStudent} onClose={() => setRenameStudent(null)} />

      {/* Password dialog */}
      <Dialog open={!!pwdDialogStudent} onOpenChange={() => { setPwdDialogStudent(null); setNewPassword(''); setShowCurrentPwd(false); setShowNewPwd(false); }}>
        <DialogContent className="max-w-xs rounded-2xl" level="nested">
          <DialogHeader>
            <DialogTitle>🔑 Modifier le mot de passe</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{pwdDialogStudent?.full_name || 'Élève'}</p>
          <div className="space-y-3 mt-2">
            {pwdDialogStudent && <StudentCurrentPassword userId={pwdDialogStudent.id} />}
            <div>
              <Label>Nouveau mot de passe</Label>
              <div className="relative mt-1">
                <Input
                  type={showNewPwd ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSavePassword(); } }}
                  placeholder={PASSWORD_HINT}
                  maxLength={PASSWORD_MAX}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
                  onClick={() => setShowNewPwd(!showNewPwd)}
                >
                  {showNewPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <Button onClick={handleSavePassword} disabled={savingPwd || !passwordOk(newPassword)} className="w-full">
              {savingPwd && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Enregistrer
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminStudentDetails;

/** 🏆 À quelle matière appartient chaque règle du barème (Nadia, 2026-11-26) */
const MATIERE_DES_POINTS: Record<string, string> = {
  sourate_validee: 'sourates', nourania_lecon_validee: 'nourania', invocation_vue: 'invocations',
  alphabet_lettre_apprise: 'alphabet', alphabet_bonne_reponse: 'alphabet',
  priere_validee: 'priere', journee_5_prieres: 'priere',
  jeune_marque: 'ramadan', quiz_reussi: 'ramadan', ramadan_jour_complete: 'ramadan',
  allah_nom_valide: 'noms', vocabulaire_appris: 'vocabulaire',
  devoir_rendu: 'devoirs', devoir_corrige: 'devoirs', presence_marquee: 'presence',
  // 📿 2026-11-27 (idée 3) : séries du matin / du soir terminées
  dhikr_matin: 'dhikr', dhikr_soir: 'dhikr',
};
const AUTRES_MATIERES: { cle: string; nom: string }[] = [
  { cle: 'noms', nom: '🌟 99 Noms' }, { cle: 'dhikr', nom: '📿 Dhikr' }, { cle: 'vocabulaire', nom: '💬 Vocabulaire' }, { cle: 'devoirs', nom: '📚 Devoirs' },
  { cle: 'presence', nom: '📋 Présence' }, { cle: 'autres', nom: '🎁 Bonus' },
];

/** Les points gagnés ailleurs que dans les 6 modules, et le total (le même que dans le classement) */
function AutresPoints({ points }: { points: Record<string, number> }) {
  const total = Object.values(points).reduce((a, b) => a + b, 0);
  const autres = AUTRES_MATIERES.filter((m) => (points[m.cle] ?? 0) > 0);
  return (
    <div className="rounded-xl bg-amber-50 p-2.5 text-xs ring-1 ring-amber-200 dark:bg-amber-950/30 dark:ring-amber-800">
      {autres.length > 0 && (
        <p className="flex flex-wrap gap-1.5">
          {autres.map((m) => (
            <span key={m.cle} className="rounded-full bg-white px-2 py-0.5 font-bold tabular-nums dark:bg-card">{m.nom} : {points[m.cle]} pts</span>
          ))}
        </p>
      )}
      <p className="mt-1.5 text-center text-sm font-extrabold text-amber-800 dark:text-amber-200">🏆 Total : {total} points</p>
    </div>
  );
}
