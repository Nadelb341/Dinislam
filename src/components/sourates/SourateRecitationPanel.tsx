import { logEchecAudio } from '@/lib/crashLog';
import { cn } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';
import { sendPushNotification } from '@/lib/pushHelper';
import { withName } from '@/lib/encouragements';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Trash2 } from 'lucide-react';
import { ActionsEnregistrement, BoutonEnregistrer } from '@/components/shared/BoutonEnregistrer';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { moveToTrash } from '@/lib/trash';
import { errorMessage } from '@/lib/utils';
import { AudioPrive } from '@/components/shared/FichiersPrives';
import { saveDraft, loadDraft, clearDraft } from '@/hooks/useDraftRecovery';
import { nomVerset } from '@/lib/nomVerset';

interface SourateRecitationPanelProps {
  /** Récitation d'une sourate… */
  sourateId?: string;
  /** …ou audio d'un des 99 noms d'Allah (2026-10-19, même circuit de validation) */
  allahNameId?: number;
  /** Nom affiché (sourate ou nom d'Allah) */
  sourateName: string;
  /** Ambiance de la carte : « night » = noir, or et blanc des 99 noms (2026-10-23) */
  theme?: 'rose' | 'night';
  /** Envoi facultatif (99 noms, 20 ans et plus) : « (optionnel) » à côté du titre */
  optional?: boolean;
  /** 🎙️ 10/12 (Nadia) : « M'enregistrer pour ce verset » — la récitation vise UN verset (colonne `verset`) ; 0 = la basmala (11/12) */
  verset?: number;
  /** Titre de la carte (10/12 : « Envoie ta récitation ICI », centré) */
  titre?: string;
  /** Version courte sous un verset : juste le bouton rouge (cadre surligné), sans grand cadre */
  compact?: boolean;
}

/** Classes selon l'ambiance de la carte (règle « jamais d'appli fade », 2026-10-23) */
const THEMES = {
  rose: {
    // Même cadre que BlocEnregistrer (bouton « Enregistrer » identique partout, Nadia 2026-11-19)
    box: 'rounded-2xl border-2 border-red-200 bg-red-50/70 p-4 space-y-3 dark:border-red-900/60 dark:bg-red-950/25',
    title: 'text-base font-bold text-foreground flex flex-wrap items-center gap-2',
    record: 'bg-rose-500 hover:bg-rose-600 text-white gap-2',
    field: 'w-full text-sm border rounded-lg p-2 resize-none bg-background',
    send: 'gap-2 flex-1',
    again: '',
    // 15/12 (Nadia) : titre « Mes récitations ⤵️ » centré + chaque récitation dans son propre cadre bien visible
    pastTitle: 'text-center text-base font-extrabold text-foreground',
    past: 'bg-background rounded-xl p-3 space-y-2 border-2 border-slate-400 shadow-sm dark:border-slate-500',
    muted: 'text-xs text-muted-foreground',
    sep: 'space-y-2 mt-2 border-t pt-3',
  },
  night: {
    box: 'rounded-xl border border-amber-500/40 bg-gradient-to-br from-[hsl(222_55%_11%)] to-[hsl(222_65%_7%)] p-4 space-y-3 shadow-[0_0_24px_rgba(217,119,6,0.12)]',
    title: 'text-base font-bold text-amber-400 flex flex-wrap items-center gap-2',
    record: 'gap-2 text-white border-0 bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500',
    field: 'w-full text-sm rounded-lg p-2 resize-none bg-[hsl(222_50%_9%)] text-white placeholder:text-white/40 border border-amber-500/30',
    send: 'gap-2 flex-1 text-white border-0 bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500',
    again: 'bg-transparent text-amber-300 border-amber-500/40 hover:bg-amber-500/10 hover:text-amber-200',
    pastTitle: 'text-center text-base font-extrabold text-amber-300',
    past: 'rounded-xl p-3 space-y-2 border-2 border-amber-500/60 bg-white/5',
    muted: 'text-xs text-white/60',
    sep: 'space-y-2 mt-2 border-t border-amber-500/20 pt-3',
  },
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: 'En attente', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  validated: { label: 'Validée ✅', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' },
  corrected: { label: 'Corrigée', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
};

const SourateRecitationPanel = ({ sourateId, allahNameId, sourateName, theme = 'rose', optional = false, verset, titre, compact = false }: SourateRecitationPanelProps) => {
  const t = THEMES[theme];
  const isName = allahNameId != null;
  // Clé propre à l'élément (sourate ou nom) pour le cache, le canal en direct et le dossier des fichiers
  const unVerset = verset != null; // ⚠️ 0 = basmala : ne JAMAIS tester `verset` comme vrai/faux
  const targetKey = isName ? `allah-${allahNameId}` : sourateId && (unVerset ? `${sourateId}-v${verset}` : sourateId);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [comment, setComment] = useState('');
  // Commentaire commencé mais pas envoyé : gardé sur l'appareil, rappelé à l'ouverture de l'appli (2026-10-19)
  const commentKey = user && targetKey ? `${isName ? 'dinislam_name_comment_' : 'dinislam_sourate_comment_'}${user.id}:${targetKey}` : null;
  useEffect(() => { setComment(commentKey ? loadDraft<{ text: string }>(commentKey)?.text ?? '' : ''); }, [commentKey]);
  const changeComment = (text: string) => {
    setComment(text);
    if (!commentKey) return;
    if (text.trim()) saveDraft(commentKey, { text, name: sourateName }); else clearDraft(commentKey);
  };
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mimeTypeRef = useRef<string>('');

  const getExtFromMime = (mime: string): string => {
    if (mime.includes('mp4') || mime.includes('m4a')) return 'mp4';
    if (mime.includes('ogg')) return 'ogg';
    return 'webm';
  };

  // Choisit le meilleur format supporté — mp4 en priorité pour iOS/Safari
  const pickMimeType = (): string => {
    const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
    return candidates.find(t => MediaRecorder.isTypeSupported(t)) ?? '';
  };

  const { data: recitations } = useQuery({
    queryKey: ['student-recitations', targetKey, user?.id],
    enabled: !!user && !!targetKey,
    queryFn: async () => {
      let q = supabase
        .from('sourate_recitations')
        .select('*')
        .eq(isName ? 'allah_name_id' : 'sourate_id', (isName ? allahNameId : sourateId)!)
        .eq('student_id', user!.id);
      // Un verset : seulement ses envois ; la sourate entière : seulement les envois SANS verset
      if (!isName) q = unVerset ? q.eq('verset', verset) : q.is('verset', null);
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      // 🔒 Les adresses restent celles de la base ; le lien signé est fait au moment de jouer (AudioPrive, lib fichiersPrives)
      return data || [];
    },
  });

  const deleteRecitationMutation = useMutation({
    mutationFn: async (r: { id: string }) => {
      // Corbeille d'abord ; le fichier audio est gardé pour pouvoir restaurer la récitation
      if (!user?.id) throw new Error('Non connecté');
      const { data: row } = await supabase.from('sourate_recitations').select('*').eq('id', r.id).maybeSingle();
      if (row) {
        const ok = await moveToTrash(user.id, 'sourate_recitation', String(r.id), 'Récitation envoyée le ' + new Date(row.created_at).toLocaleDateString('fr-FR'), row);
        if (!ok) throw new Error('Mise en corbeille impossible — rien n\'a été supprimé');
      }
      const { error } = await supabase
        .from('sourate_recitations').delete().eq('id', r.id);
      if (error) throw error;
    },
    onMutate: async (r: { id: string }) => {
      await queryClient.cancelQueries({ queryKey: ['student-recitations', targetKey, user?.id] });
      const previous = queryClient.getQueryData(['student-recitations', targetKey, user?.id]);
      queryClient.setQueryData(['student-recitations', targetKey, user?.id],
        (old: { id: string }[] | undefined) => (old || []).filter((item) => item.id !== r.id)
      );
      return { previous };
    },
    onSuccess: () => toast.success('Récitation mise dans la corbeille (Paramètres)'),
    onError: (_e, _r, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['student-recitations', targetKey, user?.id], context.previous);
      }
      toast.error('Erreur lors de la suppression');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['student-recitations', targetKey, user?.id] });
    },
  });

  // Realtime updates
  useEffect(() => {
    if (!user || !targetKey) return;
    const channel = supabase
      .channel(`recitations-${targetKey}-${user.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'sourate_recitations',
        filter: `student_id=eq.${user.id}`,
      }, () => {
        queryClient.invalidateQueries({ queryKey: ['student-recitations', targetKey, user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [targetKey, user, queryClient]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];

      // 1. Choisir le meilleur format (mp4 pour iOS, webm pour Chrome/Firefox)
      const preferred = pickMimeType();
      let mr: MediaRecorder;
      try {
        mr = preferred ? new MediaRecorder(stream, { mimeType: preferred }) : new MediaRecorder(stream);
      } catch {
        mr = new MediaRecorder(stream); // Fallback sans forcer le format
      }

      // 2. Lire le mimeType réel APRÈS start() — iOS le définit à ce moment-là
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const mime = mimeTypeRef.current || 'audio/mp4';
        const blob = new Blob(chunksRef.current, { type: mime });
        stream.getTracks().forEach(t => t.stop());
        // data URL (base64) — seul format garanti lisible sur iOS WKWebView
        const reader = new FileReader();
        reader.onload = (e) => {
          setRecorded(blob);
          setRecordedUrl(e.target?.result as string);
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = mr;
      mr.start();
      // Lire après start() : sur iOS mr.mimeType peut être vide avant
      mimeTypeRef.current = mr.mimeType || preferred || 'audio/mp4';

      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } catch (e) {
      void logEchecAudio('micro', e, `récitation ${sourateName}`);
      toast.error('Impossible d\'accéder au micro. Sur iPhone : Réglages › Safari (ou l\'appli) › Micro › Autoriser, puis réessaie.', { duration: 10000 });
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const resetRecording = () => {
    setRecorded(null);
    setRecordedUrl(null);
    setSeconds(0);
  };

  const uploadRecitation = async () => {
    if (!recorded || !user) return;
    setUploading(true);
    try {
      const mime = mimeTypeRef.current || 'audio/mp4';
      const baseMime = mime.split(';')[0]; // supprimer les paramètres de codec
      const ext = getExtFromMime(baseMime);
      const filename = `${user.id}/${targetKey}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('recitations')
        .upload(filename, recorded, { contentType: baseMime, upsert: false });
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from('recitations').getPublicUrl(filename);

      const { error: insertError } = await supabase
        .from('sourate_recitations')
        .insert({
          ...(isName ? { allah_name_id: allahNameId } : { sourate_id: sourateId, verset: verset ?? null }),
          student_id: user.id,
          audio_url: publicUrl,
          student_comment: comment || null,
          status: 'pending',
        });
      if (insertError) throw insertError;

      // L'enseignante est prévenue : c'est sa validation qui ouvre la sourate suivante
      sendPushNotification({
        title: isName ? '✨ Nouvel audio d\'un nom d\'Allah' : '🎙️ Nouvelle récitation à écouter', category: 'adm_valid', type: 'admin',
        body: isName
          ? `${user.user_metadata?.full_name || 'Un élève'} t'a envoyé son audio du nom ${sourateName}.`
          : `${user.user_metadata?.full_name || 'Un élève'} t'a envoyé sa récitation de ${sourateName}${unVerset ? `, ${nomVerset(verset)}` : ''}.`,
        data: { url: isName ? '/?admin=allah-names-audio' : '/?admin=recitations-audio' },
      });

      toast.success(withName(user, '✅ Bravo {prenom}, ta récitation est envoyée à ton professeur ! Il va l\'écouter 🎧'));
      queryClient.invalidateQueries({ queryKey: ['student-recitations', targetKey, user.id] });
      resetRecording();
      changeComment('');
    } catch (e) {
      void logEchecAudio('envoi', e, `récitation ${sourateName}`);
      toast.error(`${navigator.onLine ? '' : '📡 Pas de connexion Internet. '}Ta récitation n'est pas partie : ${errorMessage(e) || 'erreur inconnue'}. Ton enregistrement est gardé, réessaie « Envoyer ».`, { duration: 12000 });
    } finally {
      setUploading(false);
    }
  };


  return (
    <div className={compact ? 'space-y-2' : cn(t.box, titre && 'h-full min-w-0', titre && (recording || recorded) && 'col-span-2')}>
      {!compact && (
        <p className={cn(t.title, titre && 'justify-center text-center [overflow-wrap:anywhere]')}>
          {titre ? <><span aria-hidden className="block w-full text-2xl">🎙️</span>{titre}</>
            : isName ? '🎙️ Envoyer mon audio de ce nom' : '🎙️ Envoyer ma récitation'}
          {optional && <span className="text-xs font-normal opacity-75">(optionnel)</span>}
        </p>
      )}

      {/* Recorder : bouton rouge identique partout (BoutonEnregistrer) */}
      {!recorded ? (
        compact && !recording ? (
          // 10/12 (Nadia) : bouton surligné en rouge sous chaque verset
          <button type="button" onClick={() => void startRecording()}
            className="w-full rounded-xl border-2 border-red-500 bg-white px-3 py-2 text-sm font-bold text-red-700 shadow-sm active:scale-[.98] dark:bg-background dark:text-red-300">
            {verset === 0 ? '🎙️ M\'enregistrer pour la basmala' : '🎙️ M\'enregistrer pour ce verset'}
          </button>
        ) : (
          <BoutonEnregistrer enregistrement={recording} secondes={seconds} onCommencer={() => void startRecording()} onArreter={stopRecording}
            {...(titre ? { libelle: 'Commencer', className: '!w-full !px-2 text-sm flex-wrap justify-center' } : {})} />
        )
      ) : (
        <ActionsEnregistrement
          apercu={<audio src={recordedUrl!} controls preload="auto" className="w-full" />}
          onEnvoyer={() => void uploadRecitation()}
          onRefaire={resetRecording}
          envoi={uploading}
        >
          <textarea
            value={comment}
            onChange={e => changeComment(e.target.value)}
            placeholder="Un commentaire pour l'enseignant ? (optionnel)"
            className={t.field}
            rows={2}
          />
        </ActionsEnregistrement>
      )}

      {/* Past recitations */}
      {recitations && recitations.length > 0 && (
        <div className={`${t.sep} !space-y-3`}>
          <p className={t.pastTitle}>{isName ? 'Mes audios envoyés' : 'Mes récitations ⤵️'}</p>
          {recitations.map((r) => {
            const st = STATUS_LABELS[r.status] || STATUS_LABELS.pending;
            return (
              <div key={r.id} data-ma-recitation className={t.past}>
                <div className="flex items-center justify-between gap-2">
                  <span className={t.muted}>
                    {new Date(r.created_at).toLocaleDateString('fr-FR')}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${st.color}`}>
                      {st.label}
                    </span>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10"
                          disabled={deleteRecitationMutation.isPending}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Supprimer cette récitation ?</AlertDialogTitle>
                          {r.status === 'validated' && (
                            <p className="text-sm text-muted-foreground pt-1">
                              Cette récitation a été validée par l'enseignant. En la supprimant, tu pourras en envoyer une nouvelle.
                            </p>
                          )}
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteRecitationMutation.mutate(r)}
                            className="bg-destructive hover:bg-destructive/90"
                          >
                            Supprimer
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                <AudioPrive src={r.audio_url ?? undefined} controls preload="auto" className="w-full" />
                {r.student_comment && (
                  <p className={`${t.muted} italic`}>"{r.student_comment}"</p>
                )}
                {/* Admin response */}
                {(r.admin_comment || r.admin_audio_url) && (
                  // 15/12 (Nadia) : réponse du professeur sur fond ROUGE CLAIR, pour la distinguer de l'audio de l'élève
                  <div data-reponse-prof className="bg-red-100 dark:bg-red-950/40 rounded-lg p-2 space-y-1 border border-red-300 dark:border-red-800">
                    <p className="text-xs font-semibold text-red-800 dark:text-red-200 flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      Réponse de l'enseignant
                    </p>
                    {r.admin_comment && (
                      <p className="text-xs text-red-900 dark:text-red-100">{r.admin_comment}</p>
                    )}
                    {r.admin_audio_url && (
                      <AudioPrive src={r.admin_audio_url ?? undefined} controls preload="auto" className="w-full" />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SourateRecitationPanel;
