import { prevenirNouveauContenu } from '@/lib/notifNouveauContenu';
import { useState, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Eye, EyeOff, UserCheck, FolderOpen, Loader2, Pencil } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { trashThenDelete } from '@/lib/trash';
import ConfirmDeleteDialog from '@/components/ui/confirm-delete-dialog';
import ContentUploadTabs from './ContentUploadTabs';
import ContentItemCard, { ContentType } from './ContentItemCard';
import AdminCommentaireLecon from './AdminCommentaireLecon';
import ValiderPourEleve from './ValiderPourEleve';
import { ModifierLeconDialog, type LeconAModifier } from '@/components/nourania/ModifierLecon';
import { compressDocument } from '@/lib/compressImage';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';
import { dejaPersonnelPour } from '@/lib/enregistrementPerso';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

interface NouraniaLessonCardProps {
  lesson: Tables<'nourania_lessons'>;
  lessonContents: Tables<'nourania_lesson_content'>[];
  mapContentType: (type: string) => ContentType;
  setDeleteContentId: (id: string | null) => void;
  updateTitleMutation: { mutate: (vars: { id: string; title: string }) => void };
  deleteMutation: { isPending: boolean };
  handleAddYoutube: (id: string, embedUrl: string, targetUserId?: string) => Promise<void>;
  isUploading: boolean;
  profiles: { user_id: string; full_name: string | null; email: string | null }[];
  handleUploadFile: (lessonId: string, file: File, targetUserId?: string) => Promise<void>;
  handleUploadAudio: (lessonId: string, file: File, targetUserId?: string) => Promise<void>;
  onModifier: (lesson: LeconAModifier) => void;
}

function NouraniaLessonCard({ lesson, lessonContents, mapContentType, setDeleteContentId, updateTitleMutation, deleteMutation, handleUploadFile, handleAddYoutube, handleUploadAudio, isUploading, profiles, onModifier }: NouraniaLessonCardProps) {
  const [targetStudent, setTargetStudent] = useState<string>('');
  return (
    <Card key={lesson.id}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-bold">Leçon {lesson.lesson_number}</p>
            <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{lesson.title_french}</p>
            {lesson.title_arabic && <p className="text-sm text-muted-foreground font-arabic [overflow-wrap:anywhere]" dir="rtl">{lesson.title_arabic}</p>}
          </div>
          {/* ✏️ Modifier le titre, le titre arabe et la description de la leçon (2026-11-21) */}
          <Button variant="outline" size="sm" className="shrink-0 gap-1.5" aria-label="Modifier la leçon" onClick={() => onModifier(lesson)}>
            <Pencil className="h-4 w-4" />
            <span className="hidden sm:inline">Modifier la leçon</span>
          </Button>
        </div>
        <AdminCommentaireLecon leconId={lesson.id} />
        {lessonContents.length > 0 && (
          <div className="space-y-1.5">
            {lessonContents.map((content) => {
              const studentName = content.target_user_id
                ? (profiles || []).find((p) => p.user_id === content.target_user_id)?.full_name || 'Élève'
                : null;
              return (
                <div key={content.id}>
                  <ContentItemCard
                    id={content.id}
                    title={content.file_name}
                    contentType={mapContentType(content.content_type)}
                    url={content.file_url}
                    onDelete={(id: string) => setDeleteContentId(id)}
                    onUpdateTitle={(id: string, title: string) => updateTitleMutation.mutate({ id, title })}
                    deleteDisabled={deleteMutation.isPending}
                  />
                  {studentName && (
                    <div className="flex items-center gap-2 ml-8 mt-0.5 text-xs">
                      <UserCheck className="h-3 w-3 text-blue-500" />
                      <span className="text-blue-600 font-medium">→ {studentName}</span>
                      {content.viewed_at ? (
                        <span className="flex items-center gap-1 text-green-600"><Eye className="h-3 w-3" />Vu</span>
                      ) : (
                        <span className="flex items-center gap-1 text-orange-500"><EyeOff className="h-3 w-3" />Non vu</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {lessonContents.length === 0 && <p className="text-xs text-muted-foreground italic">Aucun contenu</p>}
        <div className="bg-blue-50 dark:bg-blue-950/30 rounded-xl p-3 border border-blue-200 dark:border-blue-800">
          <p className="text-xs font-semibold text-blue-800 dark:text-blue-300 mb-2">
            📩 Destinataire du prochain contenu
          </p>
          <select
            className="w-full p-2 border rounded-lg bg-background text-foreground text-sm"
            value={targetStudent}
            onChange={(e) => setTargetStudent(e.target.value)}
          >
            <option value="">Tous les élèves (global)</option>
            {(profiles || []).map((p) => (
              <option key={p.user_id} value={p.user_id}>{p.full_name || p.email || 'Élève'}</option>
            ))}
          </select>
        </div>
        <ContentUploadTabs
          onUploadFile={(file: File) => handleUploadFile(lesson.id, file, targetStudent || undefined)}
          onAddYoutubeLink={(url: string) => handleAddYoutube(lesson.id, url, targetStudent || undefined)}
          onUploadAudio={(file: File) => handleUploadAudio(lesson.id, file, targetStudent || undefined)}
          isUploading={isUploading}
        />
      </CardContent>
    </Card>
  );
}

const AdminNouraniaContent = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);
  const [deleteContentId, setDeleteContentId] = useState<string | null>(null);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const [leconAModifier, setLeconAModifier] = useState<LeconAModifier | null>(null);


  const { data: lessons = [] } = useQuery({
    queryKey: ['admin-nourania-lessons'],
    queryFn: async () => {
      const { data, error } = await supabase.from('nourania_lessons').select('*').order('lesson_number');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: contents = [], refetch: refetchContents } = useQuery({
    queryKey: ['admin-nourania-contents'],
    queryFn: async () => {
      const { data, error } = await supabase.from('nourania_lesson_content').select('*').order('display_order');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['admin-profiles-nourania'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('user_id, full_name, email').order('full_name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const getContentTypeFromFile = (file: File): string => {
    if (file.type.startsWith('audio/')) return 'audio';
    if (file.type === 'application/pdf') return 'fichier';
    return 'fichier';
  };

  const getDefaultTitle = (contentType: string, fileName: string): string => {
    switch (contentType) {
      case 'youtube': return 'Vidéo YouTube';
      case 'audio': return 'Audio';
      default: return fileName;
    }
  };

  const handleUploadFile = useCallback(async (lessonId: string, file: File, targetUserId?: string) => {
    if (!user?.id) { toast.error('Vous devez être connecté'); return; }
    setIsUploading(true);
    try {
      const existingCount = contents.filter(c => c.lesson_id === lessonId).length;
      const ext = file.name.split('.').pop();
      const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
      const filePath = `lesson-${lessonId}/${uniqueName}`;
      const { error: uploadError } = await supabase.storage.from('nourania-content').upload(filePath, await compressDocument(file), { cacheControl: '3600', upsert: false });
      if (uploadError) { toast.error(`Erreur upload: ${uploadError.message}`); return; }
      const { data: urlData } = supabase.storage.from('nourania-content').getPublicUrl(filePath);
      const contentType = getContentTypeFromFile(file);
      const insertData: TablesInsert<'nourania_lesson_content'> = {
        lesson_id: lessonId, content_type: contentType, file_url: urlData.publicUrl,
        file_name: getDefaultTitle(contentType, file.name), display_order: existingCount, uploaded_by: user.id,
      };
      if (targetUserId) insertData.target_user_id = targetUserId;
      const { error: insertError } = await supabase.from('nourania_lesson_content').insert(insertData);
      if (insertError) { toast.error(`Erreur: ${insertError.message}`); return; }
      await refetchContents();
      const studentName = targetUserId ? profiles.find((p) => p.user_id === targetUserId)?.full_name : null;
      toast.success(studentName ? `Fichier envoyé à ${studentName} ✅` : 'Fichier téléversé ✅');
      { const lec = lessons.find((l) => l.id === lessonId); void prevenirNouveauContenu({ carte: { chemin: '/nourania' }, quoi: `Leçon ${lec?.lesson_number ?? ''} : un nouveau fichier`, url: `/nourania?item=${lessonId}`, eleveId: targetUserId }); }
    } catch (error) { console.error('Upload error:', error); }
    finally { setIsUploading(false); }
  }, [user, contents, profiles, lessons, refetchContents]);

  // 🔒 Vidéo déjà PERSONNELLE d'un autre élève → on prévient et on attend la confirmation (règle du 12/12)
  const [aConfirmer, setAConfirmer] = useState<{ lessonId: string; embedUrl: string; targetUserId?: string; autres: string[] } | null>(null);

  const handleAddYoutube = useCallback(async (lessonId: string, embedUrl: string, targetUserId?: string, confirme = false) => {
    if (!user?.id) return;
    if (!confirme) {
      const autres = dejaPersonnelPour(contents, embedUrl, targetUserId);
      if (autres.length > 0) { setAConfirmer({ lessonId, embedUrl, targetUserId, autres }); return; }
    }
    setIsUploading(true);
    try {
      const existingCount = contents.filter(c => c.lesson_id === lessonId).length;
      const insertData: TablesInsert<'nourania_lesson_content'> = {
        lesson_id: lessonId, content_type: 'youtube', file_url: embedUrl,
        file_name: 'Vidéo YouTube', display_order: existingCount, uploaded_by: user.id,
      };
      if (targetUserId) insertData.target_user_id = targetUserId;
      const { error } = await supabase.from('nourania_lesson_content').insert(insertData);
      if (error) { toast.error(error.message); return; }
      await refetchContents();
      const studentName = targetUserId ? profiles.find((p) => p.user_id === targetUserId)?.full_name : null;
      toast.success(studentName ? `Lien envoyé à ${studentName} ✅` : 'Lien YouTube ajouté ✅');
      { const lec = lessons.find((l) => l.id === lessonId); void prevenirNouveauContenu({ carte: { chemin: '/nourania' }, quoi: `Leçon ${lec?.lesson_number ?? ''} : une nouvelle vidéo`, url: `/nourania?item=${lessonId}`, eleveId: targetUserId }); }
    } catch (error) { console.error(error); }
    finally { setIsUploading(false); }
  }, [user, contents, profiles, lessons, refetchContents]);

  const handleUploadAudio = useCallback(async (lessonId: string, file: File, targetUserId?: string) => {
    if (!user?.id) { toast.error('Vous devez être connecté'); return; }
    setIsUploading(true);
    try {
      const existingCount = contents.filter(c => c.lesson_id === lessonId).length;
      const ext = file.name.split('.').pop();
      const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${ext}`;
      const filePath = `lesson-${lessonId}/${uniqueName}`;
      const { error: uploadError } = await supabase.storage.from('nourania-content').upload(filePath, await compressDocument(file), { cacheControl: '3600', upsert: false });
      if (uploadError) { toast.error(`Erreur upload: ${uploadError.message}`); return; }
      const { data: urlData } = supabase.storage.from('nourania-content').getPublicUrl(filePath);
      const insertData: TablesInsert<'nourania_lesson_content'> = {
        lesson_id: lessonId, content_type: 'audio', file_url: urlData.publicUrl,
        file_name: 'Audio', display_order: existingCount, uploaded_by: user.id,
      };
      if (targetUserId) insertData.target_user_id = targetUserId;
      const { error: insertError } = await supabase.from('nourania_lesson_content').insert(insertData);
      if (insertError) { toast.error(`Erreur: ${insertError.message}`); return; }
      await refetchContents();
      const studentName = targetUserId ? profiles.find((p) => p.user_id === targetUserId)?.full_name : null;
      toast.success(studentName ? `Audio envoyé à ${studentName} ✅` : 'Audio téléversé ✅');
      { const lec = lessons.find((l) => l.id === lessonId); void prevenirNouveauContenu({ carte: { chemin: '/nourania' }, quoi: `Leçon ${lec?.lesson_number ?? ''} : un nouvel audio`, url: `/nourania?item=${lessonId}`, eleveId: targetUserId }); }
    } catch (error) { console.error(error); }
    finally { setIsUploading(false); }
  }, [user, contents, profiles, lessons, refetchContents]);

  const updateTitleMutation = useMutation({
    mutationFn: async ({ id, title }: { id: string; title: string }) => {
      const { error } = await supabase.from('nourania_lesson_content').update({ file_name: title }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-nourania-contents'] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: async (contentId: string) => {
      const content = contents.find(c => c.id === contentId);
      if (!content) return;
      // Corbeille d'abord ; le fichier est gardé pour pouvoir le restaurer (règle « ne jamais rien perdre », 2026-10-19)
      if (!content || !user?.id) throw new Error('Contenu introuvable');
      await trashThenDelete({ userId: user.id, type: 'nourania_lesson_content', id: contentId, label: content.file_name || 'Contenu leçon', data: content,
        remove: () => supabase.from('nourania_lesson_content').delete().eq('id', contentId) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nourania-contents'] });
      queryClient.invalidateQueries({ queryKey: ['nourania-lesson-contents'] });
      toast.success('Contenu supprimé');
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const mapContentType = (type: string): ContentType => {
    if (type === 'youtube') return 'youtube';
    if (type === 'audio') return 'audio';
    return 'fichier';
  };

  // Import en lot : lesson_01.pdf → leçon 1, lesson_02.pdf → leçon 2, etc.
  // Remplace automatiquement les PDFs existants (supprime l'ancien avant d'uploader le nouveau)
  const handleBulkUpload = useCallback(async (files: FileList) => {
    if (!user?.id || !lessons.length) return;
    const pdfFiles = Array.from(files).filter(f => f.name.match(/lesson_(\d+)\.pdf$/i));
    if (!pdfFiles.length) { toast.error('Aucun fichier valide (ex: lesson_01.pdf)'); return; }
    pdfFiles.sort((a, b) => a.name.localeCompare(b.name));
    setBulkProgress({ current: 0, total: pdfFiles.length });
    let success = 0;
    for (let i = 0; i < pdfFiles.length; i++) {
      const file = pdfFiles[i];
      setBulkProgress({ current: i + 1, total: pdfFiles.length });
      const match = file.name.match(/lesson_(\d+)\.pdf$/i);
      if (!match) continue;
      const lessonNum = parseInt(match[1], 10);
      const lesson = lessons.find(l => l.lesson_number === lessonNum);
      if (!lesson) { toast.error(`Leçon ${lessonNum} introuvable`); continue; }
      try {
        // Supprimer les PDFs existants pour cette leçon (évite les doublons)
        const existingPdfs = contents.filter(c => c.lesson_id === lesson.id && c.content_type === 'fichier');
        for (const old of existingPdfs) {
          try {
            const url = new URL(old.file_url);
            const path = url.pathname.split('/object/public/nourania-content/')[1];
            if (path) await supabase.storage.from('nourania-content').remove([decodeURIComponent(path)]);
          } catch { /* ignore storage delete errors */ }
          await supabase.from('nourania_lesson_content').delete().eq('id', old.id);
        }
        // Upload du nouveau PDF
        const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}.pdf`;
        const filePath = `lesson-${lesson.id}/${uniqueName}`;
        const { error: uploadError } = await supabase.storage.from('nourania-content').upload(filePath, await compressDocument(file), { cacheControl: '3600', upsert: false });
        if (uploadError) { toast.error(`L${lessonNum}: ${uploadError.message}`); continue; }
        const { data: urlData } = supabase.storage.from('nourania-content').getPublicUrl(filePath);
        const nonPdfCount = contents.filter(c => c.lesson_id === lesson.id && c.content_type !== 'fichier').length;
        const { error: insertError } = await supabase.from('nourania_lesson_content').insert({
          lesson_id: lesson.id, content_type: 'fichier', file_url: urlData.publicUrl,
          file_name: `Cours PDF - Leçon ${lessonNum}`, display_order: nonPdfCount, uploaded_by: user.id,
        });
        if (insertError) { toast.error(`L${lessonNum} DB: ${insertError.message}`); continue; }
        success++;
      } catch { toast.error(`Erreur leçon ${lessonNum}`); }
    }
    setBulkProgress(null);
    await refetchContents();
    queryClient.invalidateQueries({ queryKey: ['nourania-lesson-contents'] });
    toast.success(`✅ ${success}/${pdfFiles.length} PDFs remplacés !`);
  }, [user, lessons, contents, refetchContents, queryClient]);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-foreground">Gestion du contenu Nourania</h3>
      <p className="text-sm text-muted-foreground">
        Ajoutez des fichiers, vidéos YouTube ou audio pour chaque leçon. Validez des leçons pour vos élèves.
      </p>

      {/* ✅ Valider des leçons pour un élève (comme pour les sourates, 2026-11-17) : comptées dans le classement */}
      <ValiderPourEleve genre="nourania" profiles={profiles}
        elements={lessons.map((l) => ({ id: l.id, libelle: `Leçon ${l.lesson_number}${l.title_french ? ` – ${l.title_french}` : ''}` }))} />

      {/* Import en lot */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-4 space-y-2">
        <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">📂 Import PDF en lot</p>
        <p className="text-xs text-amber-700 dark:text-amber-400">
          Sélectionne tous les PDFs à la fois (lesson_01.pdf, lesson_02.pdf…). Chaque PDF sera automatiquement ajouté à la bonne leçon.
        </p>
        <input
          ref={bulkInputRef}
          type="file"
          accept=".pdf"
          multiple
          className="hidden"
          onChange={(e) => { if (e.target.files?.length) handleBulkUpload(e.target.files); e.target.value = ''; }}
        />
        {bulkProgress ? (
          <div className="flex items-center gap-2 text-sm text-amber-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Import en cours… {bulkProgress.current}/{bulkProgress.total}</span>
          </div>
        ) : (
          <Button
            variant="outline"
            size="sm"
            className="border-amber-400 text-amber-800 hover:bg-amber-100 gap-2"
            onClick={() => bulkInputRef.current?.click()}
          >
            <FolderOpen className="h-4 w-4" />
            Sélectionner les 17 PDFs
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {lessons.map((lesson) => {
          const lessonContents = contents.filter(c => c.lesson_id === lesson.id);
          return (
            <NouraniaLessonCard
              key={lesson.id}
              lesson={lesson}
              lessonContents={lessonContents}
              mapContentType={mapContentType}
              setDeleteContentId={setDeleteContentId}
              updateTitleMutation={updateTitleMutation}
              deleteMutation={deleteMutation}
              handleUploadFile={handleUploadFile}
              handleAddYoutube={handleAddYoutube}
              handleUploadAudio={handleUploadAudio}
              isUploading={isUploading}
              profiles={profiles}
              onModifier={setLeconAModifier}
            />
          );
        })}
      </div>
      <ModifierLeconDialog lecon={leconAModifier} onClose={() => setLeconAModifier(null)} />
      <AlertDialog open={!!aConfirmer} onOpenChange={(o) => !o && setAConfirmer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>🔒 Cette vidéo est personnelle</AlertDialogTitle>
            <AlertDialogDescription className="[overflow-wrap:anywhere]">
              {aConfirmer ? `Cette vidéo est déjà l'enregistrement de ${aConfirmer.autres.map((id) => profiles.find((p) => p.user_id === id)?.full_name || 'un élève').join(', ')}. ${aConfirmer.targetUserId ? `Si tu continues, ${profiles.find((p) => p.user_id === aConfirmer.targetUserId)?.full_name || 'cet élève'} la verra aussi.` : 'Si tu continues, TOUS les élèves la verront.'} Une récitation est personnelle : d'habitude, chaque élève n'a que la sienne.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Ne pas l'envoyer</AlertDialogCancel>
            <AlertDialogAction onClick={() => { const a = aConfirmer; setAConfirmer(null); if (a) void handleAddYoutube(a.lessonId, a.embedUrl, a.targetUserId, true); }}>L'envoyer quand même</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ConfirmDeleteDialog
        open={!!deleteContentId}
        onOpenChange={(open) => !open && setDeleteContentId(null)}
        onConfirm={() => { if (deleteContentId) deleteMutation.mutate(deleteContentId); setDeleteContentId(null); }}
        description="Il part dans la corbeille de Paramètres, d'où tu pourras le remettre."
      />
    </div>
  );
};

export default AdminNouraniaContent;
