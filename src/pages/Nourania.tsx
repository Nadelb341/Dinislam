import { LecteurVideo } from '@/components/video/LecteurVideo';
import { BoutonValiderFantome } from '@/components/fantome/BoutonValiderFantome';
import { ZonesContenu } from '@/components/shared/ZonesContenu';
import { useState, useEffect, useRef } from 'react';
import { personalize, withName } from '@/lib/encouragements';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { Check, Lock, Play, FileText, Image as ImageIcon, File, ChevronDown, Moon, Printer } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useIsOver20, useIsOver20Ready } from '@/hooks/useIsOver20';
import { useOpenItemFromUrl, lockedItemMessage, MISSING_ITEM_MESSAGE } from '@/hooks/useOpenItemFromUrl';
import AdminUnlockAllDialog from '@/components/admin/AdminUnlockAllDialog';
import { sendPushNotification } from '@/lib/pushHelper';
import AppLayout from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useConfetti } from '@/hooks/useConfetti';
import NouraniaUnlockDialog from '@/components/nourania/NouraniaUnlockDialog';
import { extractYoutubeVideoId } from '@/utils/youtube';
import { YoutubePlayer } from '@/utils/youtube';
import AudioPlayer from '@/components/audio/AudioPlayer';
import NouraniaPdfViewer from '@/components/nourania/NouraniaPdfViewer';
import { BoutonVersAlphabet } from '@/components/alphabet/LiensAlphabetNourania';
import NouraniaPathView from '@/components/nourania/NouraniaPathView';
import { ModifierLeconDialog, BoutonModifierLecon, type LeconAModifier } from '@/components/nourania/ModifierLecon';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { Tables } from '@/integrations/supabase/types';

const Nourania = () => {
  const { user, isAdmin } = useAuth();
  const myName = user?.user_metadata?.full_name ?? null;
  const queryClient = useQueryClient();
  const { fireSuccess } = useConfetti();
  const isOver20 = useIsOver20();
  const ageReady = useIsOver20Ready();
  const [searchParams] = useSearchParams();
  const lessonParam = searchParams.get('lesson');
  const [expandedLesson, setExpandedLesson] = useState<string | null>(null);
  const [unlockDialog, setUnlockDialog] = useState<{ open: boolean; lessonNumber: number; lessonId: string } | null>(null);
  // ✏️ Enseignante : leçon en cours de modification (titre, titre arabe, description)
  const [leconAModifier, setLeconAModifier] = useState<LeconAModifier | null>(null);

  // Fetch lessons
  const { data: lessons = [], isFetched: lessonsFetched } = useQuery({
    queryKey: ['nourania-lessons'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nourania_lessons')
        .select('*')
        .order('lesson_number');
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch lesson content
  const { data: lessonContents = [] } = useQuery({
    queryKey: ['nourania-lesson-contents'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nourania_lesson_content')
        .select('*')
        .order('display_order');
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch user's progress
  const { data: userProgress = [], isFetched: progressFetched } = useQuery({
    queryKey: ['nourania-progress', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('user_nourania_progress')
        .select('*')
        .eq('user_id', user.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  // Fetch personal teacher comments
  const { data: personalComments = [] } = useQuery({
    queryKey: ['nourania-personal-comments', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('nourania_commentaires_eleves')
        .select('lecon_id, commentaire')
        .eq('student_id', user.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  // Realtime : rafraîchit les notes dès que l'admin en envoie une
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel('nourania-commentaires-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'nourania_commentaires_eleves',
        filter: `student_id=eq.${user.id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['nourania-personal-comments', user.id] });
        toast.info('📝 Nouvelle note de l\'enseignante !');
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, queryClient]);

  // Fetch admin unlocks for this user
  const { data: adminUnlocks = [], isFetched: unlocksFetched } = useQuery({
    queryKey: ['nourania-admin-unlocks', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('nourania_admin_unlocks')
        .select('lesson_id')
        .eq('student_id', user.id);
      if (error) throw error;
      return (data || []).map((r) => r.lesson_id as string);
    },
    enabled: !!user?.id,
  });

  // Fetch user's pending validation requests
  const { data: pendingRequests = [] } = useQuery({
    queryKey: ['nourania-validation-requests', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from('nourania_validation_requests')
        .select('*')
        .eq('user_id', user.id);
      if (error) throw error;
      return data || [];
    },
    enabled: !!user?.id,
  });

  // Realtime: écouter les déverrouillages admin
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel('nourania-admin-unlocks-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'nourania_admin_unlocks',
        filter: `student_id=eq.${user.id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['nourania-admin-unlocks', user.id] });
        toast.success(personalize('🔓 {prenom}, une nouvelle leçon a été déverrouillée pour toi !', myName));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, queryClient, myName]);

  // Realtime: listen for admin approval to trigger confetti + unlock
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel('nourania-validation-realtime')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'nourania_validation_requests',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        if (payload.new && (payload.new as Tables<'nourania_validation_requests'>).status === 'refused') {
          queryClient.invalidateQueries({ queryKey: ['nourania-validation-requests'] });
          const refusedLessonId = (payload.new as Tables<'nourania_validation_requests'>).lesson_id;
          const lesson = lessons.find(l => l.id === refusedLessonId);
          toast.error(`📖 Ton professeur t'invite à retravailler ${lesson?.title_french || 'ta leçon'}. Continue tes efforts !`);
          // Delete refused request so student can submit again
          supabase.from('nourania_validation_requests').delete().eq('id', (payload.new as Tables<'nourania_validation_requests'>).id).then(() => {
            queryClient.invalidateQueries({ queryKey: ['nourania-validation-requests'] });
          });
        }
        if (payload.new && (payload.new as Tables<'nourania_validation_requests'>).status === 'approved') {
          queryClient.invalidateQueries({ queryKey: ['nourania-progress'] });
          queryClient.invalidateQueries({ queryKey: ['nourania-validation-requests'] });
          fireSuccess();
          toast.success(personalize('Leçon validée par ton prof, bravo {prenom} ! 🎉', myName));

          // Find next lesson to show unlock dialog
          const approvedLessonId = (payload.new as Tables<'nourania_validation_requests'>).lesson_id;
          const nextLesson = leconQuiSouvre(approvedLessonId);
          if (nextLesson) {
            setTimeout(() => {
              setUnlockDialog({
                open: true,
                lessonNumber: nextLesson.lesson_number,
                lessonId: nextLesson.id,
              });
            }, 1500);
          }
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
    // leconQuiSouvre lit la progression par une référence (toujours à jour) : pas besoin de se réabonner à chaque rendu
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, lessons, queryClient, fireSuccess, myName]);

  // Auto-expand lesson from URL param (e.g., ?lesson=5)
  useEffect(() => {
    if (lessonParam && lessons.length > 0) {
      const lessonNum = parseInt(lessonParam, 10);
      if (!isNaN(lessonNum)) {
        const lesson = lessons.find(l => l.lesson_number === lessonNum);
        if (lesson) {
          setExpandedLesson(lesson.id);
          // Scroll to the lesson after a brief delay
          setTimeout(() => {
            document.getElementById(`lesson-${lesson.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 300);
        }
      }
    }
  }, [lessonParam, lessons]);

  const validatedCount = userProgress.filter(p => p.is_validated).length;
  const totalLessons = lessons.length || 17;
  const progressPercentage = Math.round((validatedCount / totalLessons) * 100);

  const isLessonValidated = (lessonId: string) =>
    userProgress.some(p => p.lesson_id === lessonId && p.is_validated);

  // La leçon qui s'OUVRE vraiment après la validation de `valideeId` : seulement si celle-ci était la leçon en cours
  // (toutes celles d'avant validées) ; une leçon validée « en avance » n'ouvre rien (règle du 2026-11-18)
  const progressRef = useRef(userProgress);
  progressRef.current = userProgress;
  const leconQuiSouvre = (valideeId: string) => {
    const ok = (id: string) => id === valideeId || progressRef.current.some((p) => p.lesson_id === id && p.is_validated);
    const i = lessons.findIndex((l) => l.id === valideeId);
    if (i < 0 || !lessons.slice(0, i).every((l) => ok(l.id))) return undefined;
    return lessons.find((l) => !ok(l.id));
  };

  const isLessonPendingValidation = (lessonId: string) =>
    pendingRequests.some(p => p.lesson_id === lessonId && p.status === 'pending');

  const hasLessonBeenStarted = (lessonId: string) =>
    userProgress.some(p => p.lesson_id === lessonId) || pendingRequests.some(p => p.lesson_id === lessonId);

  // 🔒 Règle de Nadia (2026-11-18, comme les sourates) : une leçon validée reste ouverte ; une leçon PAS encore validée ne
  // s'ouvre que si TOUTES celles d'avant sont validées (valider une leçon « en avance » n'ouvre pas la suivante),
  // ou si l'enseignante l'a ouverte elle-même avec le 🔓 (nourania_admin_unlocks).
  const isLessonUnlocked = (index: number) => {
    if (isOver20 || isAdmin) return true;
    const lesson = lessons[index];
    if (!lesson) return false;
    if (isLessonValidated(lesson.id)) return true;
    if (adminUnlocks.includes(lesson.id)) return true;
    return lessons.slice(0, index).every((l) => isLessonValidated(l.id));
  };

  // Submit validation request (ou auto-validation si leçon débloquée par admin)
  const submitValidationMutation = useMutation({
    mutationFn: async (lessonId: string) => {
      if (!user?.id) throw new Error('Non connecté');

      // 2026-11-18 (Nadia) : les points ne viennent que de SA validation → une leçon ouverte à la main (🔓) passe aussi
      // par une demande pour un enfant (la base le garantit aussi : garde_validation). Les adultes valident seuls.
      if (isOver20) {
        // Auto-validation directe sans passer par l'admin
        const { data: existing } = await supabase
          .from('user_nourania_progress')
          .select('id')
          .eq('user_id', user.id)
          .eq('lesson_id', lessonId)
          .maybeSingle();

        if (existing) {
          const { error } = await supabase
            .from('user_nourania_progress')
            .update({ is_validated: true })
            .eq('id', existing.id);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from('user_nourania_progress')
            .insert({ user_id: user.id, lesson_id: lessonId, is_validated: true });
          if (error) throw error;
        }
        return { autoValidated: true, lessonId };
      }

      // Validation normale → demande à l'admin
      const { data: existing } = await supabase
        .from('nourania_validation_requests')
        .select('id')
        .eq('user_id', user.id)
        .eq('lesson_id', lessonId)
        .eq('status', 'pending')
        .maybeSingle();

      if (existing) throw new Error('Demande déjà envoyée');

      const { error } = await supabase
        .from('nourania_validation_requests')
        .insert({ user_id: user.id, lesson_id: lessonId });
      if (error) throw error;

      const { data: profile } = await supabase.from('profiles').select('full_name').eq('user_id', user.id).maybeSingle();
      const { data: lesson } = await supabase.from('nourania_lessons').select('title_french').eq('id', lessonId).maybeSingle();
      const firstName = profile?.full_name?.split(' ')[0] || 'Un élève';
      const lessonName = lesson?.title_french || 'une leçon';
      sendPushNotification({
        title: '📝 Nouvelle demande de validation', category: 'adm_valid',
        body: `${firstName} demande la validation de ${lessonName}`,
        type: 'admin',
        data: { url: '/?admin=nourania-validations' },
      });
      return { autoValidated: false, lessonId };
    },
    onSuccess: (result) => {
      if (result.autoValidated) {
        queryClient.invalidateQueries({ queryKey: ['nourania-progress'] });
        queryClient.invalidateQueries({ queryKey: ['nourania-admin-unlocks'] });
        fireSuccess();
        toast.success(withName(user, 'Leçon validée, bravo {prenom} ! 🎉'));
        const nextLesson = leconQuiSouvre(result.lessonId);
        if (nextLesson) {
          setTimeout(() => {
            setUnlockDialog({
              open: true,
              lessonNumber: nextLesson.lesson_number,
              lessonId: nextLesson.id,
            });
          }, 1500);
        }
      } else {
        queryClient.invalidateQueries({ queryKey: ['nourania-validation-requests'] });
        toast.success(withName(user, 'Demande de validation envoyée à ton prof, {prenom} ! 📩'));
      }
    },
    onError: (err: Error) => {
      if (err.message === 'Demande déjà envoyée') {
        toast.info('Demande déjà en cours de traitement');
      } else {
        toast.error('Erreur lors de la validation');
      }
    },
  });

  const handleUnlockConfirm = () => {
    if (unlockDialog) {
      setExpandedLesson(unlockDialog.lessonId);
      setUnlockDialog(null);
    }
  };

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'video': return <Play className="h-4 w-4" />;
      case 'pdf': return <FileText className="h-4 w-4" />;
      case 'image': return <ImageIcon className="h-4 w-4" />;
      default: return <File className="h-4 w-4" />;
    }
  };

  const handleLessonClick = (lesson: typeof lessons[0], index: number) => {
    if (!isLessonUnlocked(index)) return;
    const willExpand = expandedLesson !== lesson.id;
    setExpandedLesson(willExpand ? lesson.id : null);
    // Mark targeted content as viewed when expanding
    if (willExpand && user?.id) {
      const targetedIds = lessonContents
        .filter(c => c.lesson_id === lesson.id && c.target_user_id === user.id && !c.viewed_at)
        .map(c => c.id);
      if (targetedIds.length > 0) {
        supabase.from('nourania_lesson_content')
          .update({ viewed_at: new Date().toISOString() })
          .in('id', targetedIds)
          .then(() => {});
      }
    }
  };

  // « Commencer mon travail » d'un devoir : ?item=<id de la leçon> → la leçon s'ouvre toute seule (une fois)
  useOpenItemFromUrl(
    lessonsFetched && ageReady && (!user?.id || (progressFetched && unlocksFetched)),
    (item) => {
      const index = lessons.findIndex((l) => l.id === item);
      if (index < 0) { toast.info(MISSING_ITEM_MESSAGE); return; }
      const lesson = lessons[index];
      // Leçon verrouillée : son contenu ne s'affiche pas (et la valider sauterait l'ordre) → message clair
      if (!isLessonUnlocked(index)) { toast.info(lockedItemMessage('Cette leçon')); return; }
      if (expandedLesson !== lesson.id) handleLessonClick(lesson, index);
      setTimeout(() => {
        document.getElementById(`lesson-${lesson.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    },
  );

  // Get moon color classes based on lesson status
  const getMoonColors = (lessonId: string, index: number) => {
    const validated = isLessonValidated(lessonId);
    const pending = isLessonPendingValidation(lessonId);
    const started = hasLessonBeenStarted(lessonId);
    const unlocked = isLessonUnlocked(index);

    if (validated) {
      // Green with amber bold border
      return 'bg-green-500 text-white ring-2 ring-amber-400 ring-offset-1';
    }
    if (pending || started) {
      // Orange pastel (started but not validated)
      return 'bg-orange-200 dark:bg-orange-300 text-orange-800';
    }
    if (!unlocked) {
      return 'bg-green-100 dark:bg-green-200 text-green-600';
    }
    // Default unlocked but not started: amber
    return 'bg-amber-400 dark:bg-amber-500 text-amber-900';
  };

  return (
    <AppLayout>
      <div className="p-4 space-y-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center space-y-2 animate-fade-in">
          <h1 className="text-2xl font-bold text-foreground">القاعدة النورانية</h1>
          <p className="text-muted-foreground">Al-Qaida An-Nouraniya - {totalLessons} Leçons</p>
        </div>

        {/* Progress */}
        <div className="module-card rounded-2xl p-4 space-y-3 animate-fade-in">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Votre progression</span>
            <span className="text-sm font-bold text-primary">{validatedCount}/{totalLessons} leçons</span>
          </div>
          <Progress value={progressPercentage} className="h-3" />
          <p className="text-xs text-center text-muted-foreground">{progressPercentage}% complété</p>
        </div>

        {/* Bouton admin déverrouillage en masse */}
        {isAdmin && (
          <div className="flex justify-end">
            <AdminUnlockAllDialog moduleType="nourania" />
          </div>
        )}

        {/* 🌙 Parcours des leçons en serpentin (Nadia, 2026-11-18) : toucher une leçon l'ouvre dans une fenêtre */}
        <NouraniaPathView
          lessons={lessons}
          etat={(lesson, index) => ({ validee: isLessonValidated(lesson.id), enAttente: isLessonPendingValidation(lesson.id), ouverte: isLessonUnlocked(index) })}
          onLessonClick={(_, index) => handleLessonClick(lessons[index], index)}
        />

        {isAdmin && <ModifierLeconDialog lecon={leconAModifier} onClose={() => setLeconAModifier(null)} />}

        {/* Leçon ouverte : même contenu qu'avant (vidéos, PDF, audio, valider…), dans une fenêtre */}
        <Dialog open={!!expandedLesson && lessons.some((l) => l.id === expandedLesson)} onOpenChange={(open) => { if (!open) setExpandedLesson(null); }}>
          <DialogContent className="max-w-2xl max-h-[92dvh] overflow-y-auto p-3 pt-12 sm:p-4 sm:pt-12">
          <DialogTitle className="sr-only">Leçon Nourania</DialogTitle>
          <DialogDescription className="sr-only">Contenu de la leçon ouverte</DialogDescription>
        <div className="space-y-3">
          {lessons.map((lesson, index) => {
            if (expandedLesson !== lesson.id) return null;
            const isValidated = isLessonValidated(lesson.id);
            const isPending = isLessonPendingValidation(lesson.id);
            const unlocked = isLessonUnlocked(index);
            const isExpanded = expandedLesson === lesson.id;
            const contents = lessonContents.filter(c => c.lesson_id === lesson.id && (!c.target_user_id || c.target_user_id === user?.id));

            return (
              <div
                key={lesson.id}
                className={cn(
                  'module-card rounded-2xl overflow-hidden transition-all duration-300 animate-slide-up',
                  isValidated && 'border-green-500/30 bg-green-50/30 dark:bg-green-950/20',
                  isPending && 'border-orange-300/30 bg-orange-50/20 dark:bg-orange-950/10',
                  !unlocked && 'opacity-60',
                  isExpanded && 'shadow-elevated'
                )}
                style={{ animationFillMode: 'both' }}
              >
                {/* Lesson Header */}
                <div
                  onClick={() => handleLessonClick(lesson, index)}
                  className={cn(
                    'w-full p-4 flex items-center gap-4',
                    unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                  )}
                >
                  {/* Moon badge with dynamic color */}
                  <div className="relative">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                      getMoonColors(lesson.id, index)
                    )}>
                      {isValidated ? (
                        <Check className="h-5 w-5" />
                      ) : (
                        <Moon className="h-5 w-5" />
                      )}
                    </div>
                    {!unlocked && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-muted border border-background flex items-center justify-center">
                        <Lock className="h-2.5 w-2.5 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Title */}
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-arabic text-lg text-foreground [overflow-wrap:anywhere]">{lesson.title_arabic}</p>
                    <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{lesson.title_french}</p>
                  </div>

                  {/* ✏️ Modifier la leçon : enseignante seulement (2026-11-21) */}
                  {isAdmin && <BoutonModifierLecon onClick={() => setLeconAModifier(lesson)} />}

                  {/* Status */}
                  {isValidated ? (
                    <span className="text-xs text-green-600 font-medium flex items-center gap-1 shrink-0">
                      <Check className="h-3 w-3" /> Validée
                    </span>
                  ) : isPending ? (
                    <span className="text-xs text-orange-500 font-medium shrink-0">
                      ⏳ En attente
                    </span>
                  ) : unlocked ? (
                    <ChevronDown className={cn(
                      'h-5 w-5 text-muted-foreground transition-transform shrink-0',
                      isExpanded && 'rotate-180'
                    )} />
                  ) : (
                    <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                </div>

                {/* Expanded Content */}
                {isExpanded && unlocked && (
                  <div className="px-4 pb-4 space-y-4 animate-fade-in">
                    {/* ✏️ Zones de contenu de la leçon (texte, images, vidéos, PDF) — 2026-11-21 */}
                    <ZonesContenu cible={`nourania:${lesson.id}`} isAdmin={isAdmin} libelle={`Nourania, leçon ${lesson.lesson_number}`} />
                    {/* 🔗 2026-11-26 (Nadia : liens entre cartes, L15) : la même notion dans l'Alphabet (si c'est certain) */}
                    <BoutonVersAlphabet numero={lesson.lesson_number} />
                    {/* Personal teacher comment */}
                    {(() => {
                      const personalComment = personalComments.find((c) => c.lecon_id === lesson.id);
                      return personalComment?.commentaire ? (
                        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3 mb-4">
                          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                            💬 Note de l'enseignante
                          </p>
                          <div className="text-sm text-amber-800 dark:text-amber-300">
                            {personalComment.commentaire.split('\n').map((ligne: string, index: number) => (
                              <p key={index} className="mb-0.5">
                                {ligne || '\u00A0'}
                              </p>
                            ))}
                          </div>
                        </div>
                      ) : null;
                    })()}

                    {/* Content files */}
                    {contents.length > 0 ? (
                      <div className="space-y-3">
                        {contents.map((content) => (
                          <div key={content.id}>
                            {content.content_type === 'youtube' && (() => {
                              const videoId = extractYoutubeVideoId(content.file_url);
                              return videoId ? (
                                <div>
                                  {content.file_name && content.file_name !== 'Vidéo YouTube' && (
                                    <p className="text-sm font-medium text-foreground mb-1">{content.file_name}</p>
                                  )}
                                  <YoutubePlayer videoId={videoId} />
                                </div>
                              ) : null;
                            })()}
                            {content.content_type === 'video' && (
                              <LecteurVideo
                                src={content.file_url}
                                className="aspect-video rounded-xl"
                                videoClassName="h-full"
                              />
                            )}
                            {content.content_type === 'audio' && (
                              <div className="space-y-1">
                                {content.file_name && (
                                  <p className="text-sm font-medium text-foreground">{content.file_name}</p>
                                )}
                                <audio controls className="w-full" preload="metadata">
                                  <source src={content.file_url} />
                                </audio>
                              </div>
                            )}
                            {(content.content_type === 'pdf' || content.content_type === 'fichier') && content.file_url?.endsWith('.pdf') && (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  {getContentIcon('pdf')}
                                  <span className="flex-1 min-w-0 truncate">{content.file_name}</span>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      window.open(content.file_url, '_blank');
                                    }}
                                    className="gap-1.5 text-xs shrink-0 border-red-500 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30"
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">Imprimer</span>
                                  </Button>
                                </div>
                                <NouraniaPdfViewer
                                  fileUrl={content.file_url}
                                  contentId={content.id}
                                  lessonId={lesson.id}
                                  lessonTitle={`Leçon ${lesson.lesson_number} · ${lesson.title_french}`}
                                  lignes={content.lignes}
                                  lignesAuto={content.lignes_auto}
                                />
                              </div>
                            )}
                            {content.content_type === 'image' && (
                              <div className="rounded-xl overflow-hidden">
                                <img
                                  src={content.file_url}
                                  alt={content.file_name || ''}
                                  className="w-full h-auto rounded-xl"
                                  loading="lazy"
                                />
                              </div>
                            )}
                            {content.content_type === 'fichier' && !content.file_url?.endsWith('.pdf') && (
                              <a
                                href={content.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 p-3 bg-muted/50 rounded-xl hover:bg-muted transition-colors"
                              >
                                {getContentIcon('document')}
                                <span className="text-sm">{content.file_name}</span>
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4 italic">
                        Contenu à venir...
                      </p>
                    )}

                    {/* 👻 Mode fantôme (10/12) : l'enseignante valide / invalide la leçon à la place de l'élève */}
                    <BoutonValiderFantome genre="nourania" id={lesson.id} valide={isValidated} libelle={`Leçon ${lesson.lesson_number}`}
                      cles={['nourania-progress', 'nourania-validation-requests', 'user-progress']} />
                    {/* Validate button - sends request to admin instead of auto-validating */}
                    {!isValidated && !isPending && (
                      <Button
                        onClick={(e) => {
                          e.stopPropagation();
                          submitValidationMutation.mutate(lesson.id);
                        }}
                        disabled={submitValidationMutation.isPending}
                        className="w-full gap-2 bg-gradient-to-r from-gold to-gold-dark text-primary hover:from-gold-dark hover:to-gold"
                      >
                        <Check className="h-4 w-4" />
                        Valider cette leçon
                      </Button>
                    )}

                    {isPending && (
                      <div className="text-center py-3 text-sm text-orange-600 dark:text-orange-400 font-medium">
                        ⏳ En attente de validation par l'enseignant
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Unlock Dialog */}
      {unlockDialog && (
        <NouraniaUnlockDialog
          open={unlockDialog.open}
          onOpenChange={(open) => !open && setUnlockDialog(null)}
          onConfirm={handleUnlockConfirm}
          lessonNumber={unlockDialog.lessonNumber}
        />
      )}
    </AppLayout>
  );
};

export default Nourania;
