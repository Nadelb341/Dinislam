import { supabase } from '@/integrations/supabase/client';
import { sendPushNotification } from '@/lib/pushHelper';
import { deposerAudioProf } from '@/lib/audioProf';
import { envoyerMessageCorrection } from '@/lib/messageCorrection';

/**
 * ✅ / 🔄 Corriger le rendu d'un élève (sorti de ValiderRenduDialog le 2026-12-03 pour servir AUSSI à
 * bouclier › Corrections › 📝 Devoirs libres) : mêmes écritures, mêmes notifications, même message dans la messagerie.
 * Les points (« Devoir rendu ») et le diamant se recalculent tout seuls en base (déclencheurs sur devoirs_rendus).
 */

/** ✅ Valider : statut « corrige » + notification à l'élève */
export async function validerRendu(opts: { renduId: string; eleveUserId: string; titre: string }) {
  const { error } = await supabase.from('devoirs_rendus').update({ statut: 'corrige' }).eq('id', opts.renduId);
  if (error) throw error;
  sendPushNotification({
    title: '✅ {prenom}, ton devoir est validé !', category: 'hw_res', userId: opts.eleveUserId,
    body: `« ${opts.titre} » : ton diamant brille ✨`, data: { url: '/?open=devoirs' },
  });
}

/** 🔄 À refaire : commentaire écrit et/ou audio de l'enseignante (facultatifs), message dans la messagerie + notification */
export async function renduARefaire(opts: {
  renduId: string; eleveUserId: string; titre: string; devoirId: string | null;
  commentaire: string; audio: Blob | null; profId: string | null | undefined;
}) {
  const texte = opts.commentaire.trim();
  const correctionUrl = opts.audio && opts.profId ? await deposerAudioProf(opts.profId, opts.audio, 'corrections') : null;
  const { error } = await supabase.from('devoirs_rendus')
    .update({ statut: 'a_refaire', commentaire_admin: texte || null, correction_audio_url: correctionUrl }).eq('id', opts.renduId);
  if (error) throw error;
  // 📝 Aussi dans la messagerie de l'élève, avec l'audio et le lien vers son cahier
  void envoyerMessageCorrection({ studentId: opts.eleveUserId, notifier: false, sorte: 'retravailler', audioUrl: correctionUrl, commentaire: texte, quoi: `ton devoir « ${opts.titre} »`, lien: '/?open=devoirs', devoirId: opts.devoirId });
  sendPushNotification({
    title: '🔄 {prenom}, devoir à refaire', category: 'hw_res', userId: opts.eleveUserId,
    body: `« ${opts.titre} » est à refaire${texte ? ` : ${texte}` : ''}`, data: { url: '/?open=devoirs' },
  });
}
