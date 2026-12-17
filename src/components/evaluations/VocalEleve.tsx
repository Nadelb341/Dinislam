import { useState } from 'react';
import { Mic, Square, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import ConfirmDeleteDialog from '@/components/ui/confirm-delete-dialog';
import AudioPlayer from '@/components/audio/AudioPlayer';
import { supabase } from '@/integrations/supabase/client';
import { useAudioRecorder, audioExt } from '@/hooks/useAudioRecorder';
import { errorMessage } from '@/lib/utils';

/**
 * 🎙️ Message vocal du professeur pour UN élève (17/12, idée de la proposition 4).
 * Rangé dans le dossier de l'élève (espace privé « messages-audio ») : lu par lui seul et l'enseignante (règle 17).
 * L'envoi du son a besoin d'Internet (« 📡 Nécessite Internet ») ; retirer ou remplacer → l'ancien va à la corbeille (fait par le parent).
 */
export default function VocalEleve({ eleveId, evalId, prenom, url, onChange, onRetirer }: {
  eleveId: string; evalId: string; prenom: string; url: string;
  onChange: (url: string) => void;
  /** l'ancien vocal part à la corbeille avant d'être remplacé ou retiré */
  onRetirer: (ancien: string) => Promise<void>;
}) {
  const rec = useAudioRecorder();
  const [envoi, setEnvoi] = useState(false);
  const [aRetirer, setARetirer] = useState(false);

  const garder = async () => {
    if (!rec.blob) return;
    if (!navigator.onLine) { toast.error('📡 Nécessite Internet pour envoyer le message vocal'); return; }
    setEnvoi(true);
    try {
      const chemin = `${eleveId}/evaluation-${evalId}-${Date.now()}.${audioExt(rec.blob)}`;
      const { error } = await supabase.storage.from('messages-audio').upload(chemin, rec.blob, { contentType: rec.blob.type || 'audio/mp4' });
      if (error) throw error;
      if (url) await onRetirer(url);
      onChange(supabase.storage.from('messages-audio').getPublicUrl(chemin).data.publicUrl);
      rec.reset();
      toast.success(`🎙️ Message vocal gardé pour ${prenom}`);
    } catch (e) { toast.error(errorMessage(e)); } finally { setEnvoi(false); }
  };

  return (
    <div data-vocal-eleve className="space-y-1.5">
      {url && !rec.previewUrl && !rec.recording && (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1"><AudioPlayer audioUrl={url} title={`🎙️ Ton message pour ${prenom}`} compact /></div>
          <Button size="icon" variant="ghost" aria-label={`Retirer le message vocal de ${prenom}`} onClick={() => setARetirer(true)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      )}
      {rec.recording ? (
        <Button type="button" size="sm" variant="destructive" onClick={rec.stop}><Square className="h-4 w-4 mr-1" /> Arrêter ({rec.seconds} s)</Button>
      ) : rec.previewUrl ? (
        <div className="space-y-1.5 rounded-lg border-2 border-dashed border-red-300 bg-white p-2 dark:bg-slate-900">
          <audio src={rec.previewUrl} controls className="h-9 w-full" />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={envoi} onClick={() => void garder()}>✅ Garder ce message</Button>
            <Button type="button" size="sm" variant="outline" onClick={rec.reset}>Recommencer</Button>
          </div>
        </div>
      ) : (
        <Button type="button" size="sm" variant="outline" onClick={() => void rec.start()}>
          <Mic className="h-4 w-4 mr-1" /> {url ? 'Réenregistrer le message vocal' : 'Message vocal'}
        </Button>
      )}
      <ConfirmDeleteDialog open={aRetirer} onOpenChange={setARetirer}
        title={`Retirer le message vocal de ${prenom} ?`}
        description="Il part dans la corbeille (Paramètres) : tu pourras le remettre."
        onConfirm={() => { setARetirer(false); void onRetirer(url).then(() => onChange('')); }} />
    </div>
  );
}
