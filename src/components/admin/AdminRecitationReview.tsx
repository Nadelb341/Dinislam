import { nomVerset } from '@/lib/nomVerset';
import { titreCorrectionRecitation } from '@/lib/correctionAffichage';
import { envoyerMessageCorrection } from '@/lib/messageCorrection';
import { ParEleve } from '@/components/corrections/ParEleve';
import { validerSouratesPrecedentes } from '@/lib/souratesPrecedentes';
import { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Mic, MicOff, Send, CheckCircle, User } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/utils';
import { sendPushNotification } from '@/lib/pushHelper';
import { useConfirmValidation } from '@/hooks/useConfirmValidation';
import { useAudioRecorder, audioExt } from '@/hooks/useAudioRecorder';
import { AudioApercu } from '@/components/shared/AudioApercu';
import { AudioPrive } from '@/components/shared/FichiersPrives';
import { BoutonDictee } from '@/components/shared/BoutonDictee';
import { ajouterDicte } from '@/lib/dictee';

interface AdminRecitationReviewProps {
  onBack: () => void;
  /** Sourates (« Sourates à corriger ») ou 99 noms (« 99 noms d'Allah à valider ») : deux lignes séparées du bouclier (2026-10-23) */
  kind?: 'sourates' | 'names';
}

const AdminRecitationReview = ({ onBack, kind = 'sourates' }: AdminRecitationReviewProps) => {
  const queryClient = useQueryClient();
  const { askValidation, validationDialog } = useConfirmValidation();
  const [filter, setFilter] = useState<'pending' | 'corrected' | 'validated'>('pending');
  const [responding, setResponding] = useState<string | null>(null);
  const [adminComment, setAdminComment] = useState('');
  // 🎙️ Même enregistreur que le reste de l'appli (2026-10-29) : le vrai format (mp4 sur Mac/iPhone) est gardé,
  // avant « audio/webm » était écrit en dur → « Erreur » à la réécoute sur Safari et chez les élèves sur iPhone
  const enreg = useAudioRecorder();
  const recording = enreg.recording;
  const adminAudio = enreg.blob;
  const [saving, setSaving] = useState(false);


  const { data: recitations, isLoading } = useQuery({
    queryKey: ['admin-recitations', filter, kind],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sourate_recitations')
        .select('*')
        .eq('status', filter)
        .not(kind === 'names' ? 'allah_name_id' : 'sourate_id', 'is', null)
        .order('created_at', { ascending: false });
      if (error) throw error;

      const recs = data || [];
      if (recs.length === 0) return [];

      const studentIds = [...new Set(recs.map((r) => r.student_id))];
      const sourateIds = [...new Set(recs.map((r) => r.sourate_id).filter((x): x is string => !!x))];
      const nameIds = [...new Set(recs.map((r) => r.allah_name_id).filter((x): x is number => x != null))];

      const [{ data: profiles }, { data: sourates }, { data: allahNames }] = await Promise.all([
        supabase.from('profiles').select('user_id, full_name, email').in('user_id', studentIds as string[]),
        supabase.from('sourates').select('id, number, name_arabic, name_french').in('id', sourateIds as string[]),
        // Audios des 99 noms d'Allah (même circuit que les sourates, 2026-10-19)
        nameIds.length
          ? supabase.from('allah_names').select('id, name_arabic, name_french, transliteration').in('id', nameIds)
          : Promise.resolve({ data: [] as { id: number; name_arabic: string; name_french: string; transliteration: string | null }[] }),
      ]);

      // 🔒 Adresses de la base gardées telles quelles : le lien signé est fait au moment de jouer (AudioPrive, lib fichiersPrives)
      return recs.map((r) => ({
        ...r,
        profile: profiles?.find((p) => p.user_id === r.student_id),
        sourate: sourates?.find((s) => s.id === r.sourate_id),
        allahName: allahNames?.find((n) => n.id === r.allah_name_id),
      }));
    },
  });

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel('admin-recitations-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sourate_recitations' }, () => {
        queryClient.invalidateQueries({ queryKey: ['admin-recitations'] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const startRecording = () => { void enreg.start(); };
  const stopRecording = () => enreg.stop();

  type Rec = NonNullable<typeof recitations>[number];
  const sendResponse = async (rec: Rec, newStatus: 'validated' | 'corrected') => {
    const recitationId = rec.id;
    const studentId = rec.student_id;
    const isName = rec.allah_name_id != null;
    const sourateName = isName
      ? (rec.allahName?.transliteration || rec.allahName?.name_french || 'ce nom')
      : (rec.sourate?.name_french || 'ta sourate');
    // Optimistic: fermer le panneau et retirer l'item immédiatement
    const previousData = queryClient.getQueryData(['admin-recitations', filter, kind]);
    const savedComment = adminComment;
    const savedAudio = adminAudio;
    setResponding(null);
    setAdminComment('');
    enreg.reset();
    queryClient.setQueryData<NonNullable<typeof recitations>>(['admin-recitations', filter, kind], (old) =>
      (old || []).filter((r) => r.id !== recitationId)
    );

    setSaving(true);
    try {
      let audioPublicUrl: string | null = null;

      if (savedAudio) {
        const filename = `admin/${studentId}/${recitationId}-response.${audioExt(savedAudio)}`;
        const { error: uploadError } = await supabase.storage
          .from('recitations')
          .upload(filename, savedAudio, { contentType: savedAudio.type || 'audio/mp4', upsert: true });
        if (uploadError) throw uploadError;
        const { data: { publicUrl } } = supabase.storage.from('recitations').getPublicUrl(filename);
        audioPublicUrl = `${publicUrl}?v=${Date.now()}`; // réponse réenregistrée : nouvelle adresse (sinon ancien son gardé en mémoire)
      }

      const { error } = await supabase
        .from('sourate_recitations')
        .update({
          status: newStatus,
          admin_comment: savedComment || null,
          admin_audio_url: audioPublicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', recitationId);
      if (error) throw error;

      // Chemin unique des sourates (2026-10-19) : « Valider » = sourate validée → la suivante s'ouvre pour l'élève
      if (newStatus === 'validated' && isName) {
        // 99 noms : « Valider » = nom validé → le nom suivant s'ouvre pour l'élève
        const { error: progressError } = await supabase
          .from('user_allah_name_progress')
          .upsert({ user_id: studentId, name_id: rec.allah_name_id!, is_validated: true, validated_at: new Date().toISOString() },
            { onConflict: 'user_id,name_id' });
        if (progressError) throw progressError;
      } else if (newStatus === 'validated' && rec.verset == null) { // 0 = basmala : ne valide pas la sourate
        const { error: progressError } = await supabase
          .from('user_sourate_progress')
          .upsert({ user_id: studentId, sourate_id: rec.sourate_id, is_validated: true, progress_percentage: 100, context: 'sourates' },
            { onConflict: 'user_id,sourate_id,context' });
        if (progressError) throw progressError;
        // ⭐ Les sourates d'avant dans son parcours sont validées aussi (demande de Nadia, 2026-11-04)
        if (rec.sourate_id) {
          const n = await validerSouratesPrecedentes(studentId, rec.sourate_id);
          if (n > 0) toast.success(`⭐ ${n} sourate${n > 1 ? 's' : ''} d'avant validée${n > 1 ? 's' : ''} aussi`);
        }
      }
      // 📝 La correction arrive aussi dans la messagerie de l'élève, avec l'audio et le lien direct (2026-11-04)
      if (newStatus === 'corrected') {
        void envoyerMessageCorrection({
          studentId, notifier: false, audioUrl: audioPublicUrl, commentaire: savedComment,
          quoi: isName ? `ton audio du nom ${sourateName}` : `ta récitation de ${sourateName}${rec.verset != null ? ` (${nomVerset(rec.verset)})` : ''}`,
          lien: isName ? `/allah-names?item=${rec.allah_name_id}` : `/sourates?item=${rec.sourate?.number ?? ''}`,
          // 14/12 (Nadia) : titre court « Correction de la sourate … » (ou du verset / de la basmala)
          titre: isName ? undefined : titreCorrectionRecitation(sourateName, rec.verset),
        });
      }
      if (isName) {
        sendPushNotification(newStatus === 'validated'
          ? { title: '🌟 Bravo {prenom} !', category: 'rec', type: 'user', userId: studentId, data: { url: '/allah-names' },
              body: `Ton professeur a validé ton audio de ${sourateName} 🥳 N'oublie pas de le retenir par cœur avant de passer au suivant ✨` }
          : { title: '📝 {prenom}, une correction pour toi', category: 'rec', type: 'user', userId: studentId, data: { url: '/allah-names' },
              body: `Écoute la correction de ${sourateName}, puis refais ton audio 🎙️ Tu vas y arriver 💪` });
      } else sendPushNotification(newStatus === 'validated'
        ? { title: '⭐ Félicitations {prenom} !', category: 'rec', type: 'user', userId: studentId, data: { url: '/sourates' },
            body: rec.verset != null
              ? `Ton professeur a validé ${rec.verset === 0 ? 'ta basmala' : `ton verset ${rec.verset}`} de ${sourateName} 🥳`
              : `Ton professeur a validé ta récitation de ${sourateName} 🥳 La sourate suivante est ouverte ✨` }
        : { title: '📝 {prenom}, une correction pour toi', category: 'rec', type: 'user', userId: studentId, data: { url: '/sourates' },
            body: `Écoute la correction de ${sourateName}${rec.verset != null ? ` (${nomVerset(rec.verset)}, sous ce verset dans la sourate)` : ''}, puis refais ton audio 🎙️ Tu vas y arriver 💪` });

      toast.success(newStatus === 'validated' ? 'Récitation validée ✅' : 'Correction envoyée 📝');
      queryClient.invalidateQueries({ queryKey: ['admin-recitations'] });
    } catch (e) {
      // Rollback en cas d'erreur
      queryClient.setQueryData(['admin-recitations', filter, kind], previousData);
      setResponding(recitationId);
      setAdminComment(savedComment);
      if (savedAudio) enreg.keep(savedAudio);
      toast.error(errorMessage(e) || 'Erreur');
    } finally {
      setSaving(false);
    }
  };

  const openResponse = (id: string) => {
    setResponding(id);
    setAdminComment('');
    enreg.reset();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Retour
        </Button>
        <h2 className="text-lg font-bold">{kind === 'names' ? '✨ 99 noms d\'Allah à valider' : '🎙️ Sourates à corriger'}</h2>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['pending', 'corrected', 'validated'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === f
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {f === 'pending' ? '⏳ En attente' : f === 'corrected' ? '📝 Corrigées' : '✅ Validées'}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse"><CardContent className="h-24 bg-muted/50" /></Card>
          ))}
        </div>
      )}

      {!isLoading && recitations?.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p>Aucun {kind === 'names' ? 'audio de nom' : 'audio de sourate'} {filter === 'pending' ? 'en attente' : filter === 'corrected' ? 'corrigé' : 'validé'}</p>
        </div>
      )}

      <div className="space-y-3">
        {/* 10/12 (Nadia) : une carte par élève (nom en gros, centré), ses envois dedans */}
        <ParEleve items={recitations ?? []} cle={(r) => r.student_id} nom={(r) => r.profile?.full_name || 'Élève'} libelle="audio" rendu={(r) => (
          <Card key={r.id}>
            <CardContent className="p-4 space-y-3">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{r.profile?.full_name || 'Élève'}</p>
                    <p className="text-xs text-muted-foreground">
                      {r.allahName
                        ? <>✨ Nom d'Allah : {r.allahName.transliteration || r.allahName.name_french} ({r.allahName.name_arabic})</>
                        : <>{r.sourate?.name_french} ({r.sourate?.name_arabic}){r.verset != null ? <b className="text-rose-700"> · {r.verset === 0 ? 'Basmala' : `Verset ${r.verset}`}</b> : null}</>} •{' '}
                      {new Date(r.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  r.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                  r.status === 'validated' ? 'bg-green-100 text-green-700' :
                  'bg-blue-100 text-blue-700'
                }`}>
                  {r.status === 'pending' ? 'En attente' : r.status === 'validated' ? 'Validée' : 'Corrigée'}
                </span>
              </div>

              {/* Student audio */}
              <AudioPrive src={r.audio_url ?? undefined} controls className="w-full" style={{ height: '36px' }} />

              {/* Student comment */}
              {r.student_comment && (
                <p className="text-xs text-muted-foreground italic bg-muted/40 rounded p-2">
                  "{r.student_comment}"
                </p>
              )}

              {/* Existing admin response */}
              {(r.admin_comment || r.admin_audio_url) && (
                <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-2 space-y-1 border border-blue-200 dark:border-blue-800">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">Ma réponse précédente</p>
                  {r.admin_comment && <p className="text-xs">{r.admin_comment}</p>}
                  {r.admin_audio_url && (
                    <AudioPrive src={r.admin_audio_url ?? undefined} controls className="w-full" style={{ height: '32px' }} />
                  )}
                </div>
              )}

              {/* ✅ Valider / 🔁 À refaire / Annuler (Nadia, 2026-11-11) : plus de « Répondre à cet élève ».
                  À refaire ouvre le commentaire écrit + l'audio (facultatifs) ; Annuler referme pour corriger plus tard. */}
              {r.status !== 'validated' && (
                <div className="space-y-3">
                  {responding === r.id && (
                    <div className="border border-orange-200 dark:border-orange-900 rounded-lg p-3 space-y-3 bg-orange-50/60 dark:bg-orange-950/20">
                      <p className="text-xs font-bold text-orange-800 dark:text-orange-200">🔁 À refaire : ton conseil (facultatif)</p>
                      <div className="relative">
                        <textarea
                          value={adminComment}
                          onChange={e => setAdminComment(e.target.value)}
                          placeholder="Ton commentaire pour l'élève… (ou 🎤 pour dicter)"
                          className="w-full text-sm border rounded-lg p-2 pr-11 resize-none bg-background"
                          rows={2}
                        />
                        <BoutonDictee className="absolute right-1.5 bottom-2.5" onTexte={(t) => setAdminComment((x) => ajouterDicte(x, t))} />
                      </div>
                      <div>
                        {!adminAudio ? (
                          <Button size="sm" variant="outline" onClick={recording ? stopRecording : startRecording} className="gap-2">
                            {recording ? <><MicOff className="h-3 w-3" />Arrêter l'enregistrement</> : <><Mic className="h-3 w-3" />Enregistrer une réponse audio</>}
                          </Button>
                        ) : (
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">Ta réponse audio :</p>
                            <AudioApercu blob={enreg.blob} dataUrl={enreg.previewUrl} className="w-full h-9" />
                            <Button size="sm" variant="ghost" className="text-xs h-6" onClick={enreg.reset}>Supprimer</Button>
                          </div>
                        )}
                      </div>
                      <Button size="sm" onClick={() => sendResponse(r, 'corrected')} disabled={saving || recording}
                        className="w-full gap-1 bg-orange-500 hover:bg-orange-600 text-white">
                        <Send className="h-3 w-3" /> Envoyer : à refaire
                      </Button>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    <Button size="sm" disabled={saving}
                      onClick={() => askValidation('Valider cette récitation ?', r.allahName
                        ? `${r.profile?.full_name || 'L\'élève'} : le nom ${r.allahName.transliteration || r.allahName.name_french} sera validé, et le nom suivant s'ouvrira.`
                        : r.verset != null
                          ? `${r.profile?.full_name || 'L\'élève'} : ${r.verset === 0 ? 'la basmala' : `le verset ${r.verset}`} de ${r.sourate?.name_french || 'la sourate'} sera validé (la sourate entière reste à valider avec sa récitation complète).`
                          : `${r.profile?.full_name || 'L\'élève'} : ${r.sourate?.name_french || 'sourate'} sera validée, et la sourate suivante s'ouvrira.`, () => sendResponse(r, 'validated'))}
                      className="gap-1 bg-green-600 hover:bg-green-700 text-white">
                      <CheckCircle className="h-3 w-3" /> Valider
                    </Button>
                    <Button size="sm" variant="outline" disabled={saving || responding === r.id} onClick={() => openResponse(r.id)}
                      className="gap-1 border-orange-300 text-orange-700 dark:text-orange-300">
                      🔁 À refaire
                    </Button>
                    <Button size="sm" variant="ghost" disabled={saving || responding !== r.id} onClick={() => { setResponding(null); enreg.reset(); }}>
                      Annuler
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )} />
      </div>
      {validationDialog}
    </div>
  );
};

export default AdminRecitationReview;
