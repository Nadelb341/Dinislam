import { useState } from 'react';
import { ParEleve } from '@/components/corrections/ParEleve';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { TextareaDictee } from '@/components/shared/TextareaDictee';
import { PiecesJointesVue } from '@/components/shared/PiecesJointesVue';
import { AudioPrive } from '@/components/shared/FichiersPrives';
import { EnregistreurAudio } from '@/components/cahier/EnregistreurAudio';
import { RenduLibreVue } from '@/components/cahier/RenduLibreVue';
import { VideoDevoir } from '@/components/homework/VideoDevoir';
import { audioProfUrl } from '@/components/homework/AudioProf';
import { useConfirmValidation } from '@/hooks/useConfirmValidation';
import { asPJ } from '@/lib/devoirFichiers';
import { etiquetteLibre, questionsDe } from '@/lib/devoirsLibres';
import { libresACorriger, libresDejaCorriges } from '@/lib/correctionsDevoirsLibres';
import { renduARefaire, validerRendu } from '@/lib/correctionRendu';
import { errorMessage } from '@/lib/utils';

/**
 * ✅ Bouclier › Corrections › 📝 Devoirs libres (Nadia, 2026-12-03 : « Mustapha a envoyé ses devoirs libres, je ne les vois nulle part »).
 * Liste des rendus à corriger (le plus ancien d'abord) : prénom, devoir, date, la consigne, la réponse de l'élève telle qu'il l'a
 * envoyée (texte, réponses, photos, audio), puis les MÊMES actions que les autres devoirs (✅ Valider / 🔄 À refaire avec mot
 * écrit et/ou audio : lib/correctionRendu.ts, partagé avec ValiderRenduDialog). Onglet « Déjà corrigés » = l'historique.
 * En direct : clé 'admin-devoirs-rendus' (RealtimeSync, tables devoirs et devoirs_rendus).
 */

type Devoir = Tables<'devoirs'>;
type Rendu = Tables<'devoirs_rendus'> & { devoir: Devoir | null; nom: string; genre: string | null };

const PAR_PAGE = 30;
const dateLongue = (iso: string | null) => (iso
  ? new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
  : '');
const prenom = (nom: string) => nom.trim().split(/\s+/)[0] || 'Élève';

export default function AdminDevoirsLibresCorrections() {
  const [onglet, setOnglet] = useState<'a_corriger' | 'historique'>('a_corriger');
  const [nbHistorique, setNbHistorique] = useState(PAR_PAGE);

  const { data: rendus = [], isLoading, error } = useQuery({
    queryKey: ['admin-devoirs-rendus', 'libres'],
    queryFn: async (): Promise<Rendu[]> => {
      // Seulement les rendus des devoirs libres (jointure sur le devoir), les plus récents d'abord
      const { data, error } = await supabase
        .from('devoirs_rendus')
        .select('*, devoirs!inner(*)')
        .eq('devoirs.type', 'libre')
        .order('rendu_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      const lignes = (data || []) as (Tables<'devoirs_rendus'> & { devoirs: Devoir | null })[];
      const ids = [...new Set(lignes.map((r) => r.student_id))];
      const { data: profils } = ids.length
        ? await supabase.from('profiles').select('user_id, full_name, gender').in('user_id', ids)
        : { data: [] as { user_id: string; full_name: string | null; gender: string | null }[] };
      return lignes.map(({ devoirs, ...r }) => {
        const p = profils?.find((x) => x.user_id === r.student_id);
        return { ...r, devoir: devoirs, nom: p?.full_name?.trim() || 'Élève', genre: p?.gender ?? null };
      });
    },
  });

  const aCorriger = libresACorriger(rendus);
  const historique = libresDejaCorriges(rendus);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Devoirs libres">
        {([['a_corriger', `🟠 À corriger (${aCorriger.length})`], ['historique', `🗂️ Déjà corrigés (${historique.length})`]] as const).map(([cle, label]) => (
          <button key={cle} type="button" role="tab" aria-selected={onglet === cle} onClick={() => setOnglet(cle)}
            className={`min-h-11 rounded-xl px-2 py-2 text-sm font-bold leading-tight transition-colors ${onglet === cle ? 'bg-primary text-primary-foreground shadow' : 'bg-muted text-foreground hover:bg-muted/70'}`}>
            {label}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-center text-sm text-muted-foreground py-6">Chargement des devoirs…</p>}
      {error && !rendus.length && (
        <p className="rounded-xl bg-amber-100 text-amber-950 dark:bg-amber-950/40 dark:text-amber-100 p-3 text-sm">
          📡 Les devoirs n'ont pas pu être chargés : {navigator.onLine ? errorMessage(error) : 'Internet nécessaire.'}
        </p>
      )}

      {onglet === 'a_corriger' && !isLoading && (
        aCorriger.length ? <ParEleve items={aCorriger} cle={(r) => r.student_id} nom={(r) => r.nom || 'Élève'} libelle="devoir" rendu={(r) => <CarteRendu key={r.id} rendu={r} />} /> : (
          <div className="text-center py-8 space-y-2">
            <p className="text-4xl">✅</p>
            <p className="font-bold">Aucun devoir libre à corriger</p>
            <p className="text-sm text-muted-foreground">Dès qu'un élève envoie un devoir libre, il arrive ici.</p>
          </div>
        )
      )}

      {onglet === 'historique' && !isLoading && (
        historique.length ? (
          <>
            <ParEleve items={historique.slice(0, nbHistorique)} cle={(r) => r.student_id} nom={(r) => r.nom || 'Élève'} libelle="devoir" rendu={(r) => <CarteRendu key={r.id} rendu={r} />} />
            {historique.length > nbHistorique && (
              <Button variant="outline" className="w-full" onClick={() => setNbHistorique((n) => n + PAR_PAGE)}>Voir les plus anciens</Button>
            )}
          </>
        ) : <p className="text-center text-sm text-muted-foreground py-8">Aucun devoir libre corrigé pour l'instant.</p>
      )}
    </div>
  );
}

function CarteRendu({ rendu }: { rendu: Rendu }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { askValidation, validationDialog } = useConfirmValidation();
  const [refaire, setRefaire] = useState(false);
  const [commentaire, setCommentaire] = useState('');
  const [correctionAudio, setCorrectionAudio] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);

  const d = rendu.devoir;
  const titre = d?.titre || 'Devoir libre';
  const p = prenom(rendu.nom);
  const e = rendu.genre === 'fille' ? 'e' : '';
  const questions = questionsDe(d?.questions);
  const pjDevoir = asPJ(d?.pieces_jointes);
  const photos = asPJ(rendu.photos);
  const rienEnvoye = !rendu.audio_url && !photos.length && !rendu.reponse_texte?.trim()
    && !(Array.isArray(rendu.reponses) && rendu.reponses.some((x) => String(x ?? '').trim()));

  const rafraichir = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin-devoirs-rendus'] });
    void queryClient.invalidateQueries({ queryKey: ['cahier-classe'] });
    void queryClient.invalidateQueries({ queryKey: ['admin-pending-breakdown'] });
  };
  const horsLigne = () => {
    if (navigator.onLine) return false;
    toast.error('📡 Nécessite Internet : la correction part avec une notification à l\'élève.');
    return true;
  };

  const valider = async () => {
    if (horsLigne()) return;
    setBusy(true);
    try {
      await validerRendu({ renduId: rendu.id, eleveUserId: rendu.student_id, titre });
      toast.success(`✅ Devoir de ${p} validé, ${p} est prévenu${e} !`);
      rafraichir();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const envoyerARefaire = async () => {
    if (horsLigne()) return;
    setBusy(true);
    try {
      await renduARefaire({ renduId: rendu.id, eleveUserId: rendu.student_id, titre, devoirId: rendu.devoir_id, commentaire, audio: correctionAudio, profId: user?.id });
      toast.success(`🔄 ${p} est prévenu${e} : devoir à refaire`);
      setRefaire(false); setCommentaire(''); setCorrectionAudio(null);
      rafraichir();
    } catch (err) { toast.error(errorMessage(err)); } finally { setBusy(false); }
  };

  const couleur = rendu.statut === 'corrige'
    ? 'border-emerald-400 bg-emerald-50/80 dark:border-emerald-800 dark:bg-emerald-950/20'
    : rendu.statut === 'a_refaire'
      ? 'border-rose-300 bg-rose-50/80 dark:border-rose-800 dark:bg-rose-950/20'
      : 'border-orange-300 bg-orange-50/80 dark:border-orange-800 dark:bg-orange-950/20';

  return (
    <article className={`rounded-2xl border-2 p-3 space-y-2.5 min-w-0 overflow-hidden ${couleur}`}>
      {/* En-tête : élève, modèle, devoir, date */}
      <div className="min-w-0">
        <p className="font-extrabold text-base [overflow-wrap:anywhere]">👤 {rendu.nom}</p>
        <p className="mt-1 w-fit max-w-full rounded-full bg-fuchsia-100 dark:bg-fuchsia-950/50 px-2 py-0.5 text-[11px] font-extrabold text-fuchsia-900 dark:text-fuchsia-100 [overflow-wrap:anywhere]">{etiquetteLibre(d?.libre_modele)}</p>
        <p className="mt-1 font-bold text-sm [overflow-wrap:anywhere]">{titre}</p>
        <p className="text-xs text-muted-foreground">📨 Envoyé le {dateLongue(rendu.rendu_at)}</p>
      </div>

      {/* 📋 La consigne donnée par l'enseignante */}
      <div className="rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/90 dark:bg-sky-950/30 p-2.5 space-y-2">
        <p className="text-xs font-extrabold text-sky-900 dark:text-sky-100">📋 La consigne</p>
        {d?.description?.trim() && <p className="cahier-main text-base leading-6 whitespace-pre-wrap [overflow-wrap:anywhere]">{d.description}</p>}
        {d?.consigne_audio_url && (
          <div className="space-y-1"><p className="text-xs font-semibold">🎧 Ta consigne audio</p>
            <AudioPrive src={audioProfUrl(d.consigne_audio_url)} controls preload="none" className="w-full h-10" /></div>
        )}
        {questions.length > 0 && (
          <ol className="list-decimal ps-5 text-sm space-y-0.5">
            {questions.map((q, i) => <li key={i} className="[overflow-wrap:anywhere]">{q}</li>)}
          </ol>
        )}
        {pjDevoir.length > 0 && <PiecesJointesVue items={pjDevoir} />}
        {d?.video_lien && (
          <details className="rounded-lg bg-background/70 p-2">
            <summary className="cursor-pointer text-sm font-semibold">🎬 Revoir la vidéo du devoir</summary>
            <div className="mt-2"><VideoDevoir lien={d.video_lien} titre={titre} /></div>
          </details>
        )}
        {!d?.description?.trim() && !d?.consigne_audio_url && !questions.length && !pjDevoir.length && !d?.video_lien && (
          <p className="text-xs text-muted-foreground">Pas d'autre consigne que le titre du devoir.</p>
        )}
      </div>

      {/* ✏️ Ce que l'élève a envoyé, tel quel */}
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-card/90 p-2.5 space-y-2">
        <p className="text-xs font-extrabold">✏️ Ce que {p} a envoyé</p>
        {rendu.audio_url && <AudioPrive src={rendu.audio_url} controls preload="metadata" className="w-full h-10 rounded-xl" />}
        {photos.length > 0 && (
          <div className="space-y-1"><p className="text-xs font-bold">📷 Photos envoyées par {p}</p><PiecesJointesVue items={photos} grand /></div>
        )}
        <RenduLibreVue rendu={rendu} devoir={d} />
        {rienEnvoye && <p className="text-sm text-muted-foreground">{p} a envoyé le devoir sans texte, sans photo et sans audio.</p>}
      </div>

      {/* Actions : les mêmes que pour les autres devoirs */}
      {rendu.statut === 'rendu' && !refaire && (
        <div className="grid grid-cols-2 gap-2">
          <Button disabled={busy} className="min-h-11 h-auto whitespace-normal bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={() => askValidation('Valider ce devoir ?', `« ${titre} » de ${p} : son diamant va briller ✨`, () => void valider())}>
            ✅ Valider
          </Button>
          <Button disabled={busy} variant="outline" onClick={() => setRefaire(true)}
            className="min-h-11 h-auto whitespace-normal border-rose-300 text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40">
            🔄 À refaire
          </Button>
        </div>
      )}
      {rendu.statut === 'rendu' && refaire && (
        <div className="space-y-2">
          <TextareaDictee value={commentaire} onChange={(ev) => setCommentaire(ev.target.value)} rows={3}
            placeholder={`Un petit mot pour ${p} (facultatif)`} aria-label={`Commentaire pour ${p}`} />
          <EnregistreurAudio label={`Correction audio pour ${p} (facultatif)`} onChange={setCorrectionAudio} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" disabled={busy} className="min-h-11 h-auto whitespace-normal" onClick={() => { setRefaire(false); setCommentaire(''); }}>Annuler</Button>
            <Button disabled={busy} className="min-h-11 h-auto whitespace-normal bg-rose-600 hover:bg-rose-700 text-white" onClick={() => void envoyerARefaire()}>🔄 Envoyer</Button>
          </div>
        </div>
      )}

      {/* Historique : ce qui a été décidé */}
      {rendu.statut === 'corrige' && (
        <p className="rounded-xl bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200 p-2.5 text-sm font-semibold">💎 Validé : {p} a vu son diamant briller.</p>
      )}
      {rendu.statut === 'a_refaire' && (
        <div className="rounded-xl bg-rose-100 text-rose-900 dark:bg-rose-950/50 dark:text-rose-200 p-2.5 text-sm space-y-1.5">
          <p className="font-semibold">🔄 Renvoyé à refaire, en attente du nouvel envoi de {p}</p>
          {rendu.commentaire_admin && <p className="text-xs [overflow-wrap:anywhere]">💬 {rendu.commentaire_admin}</p>}
          {rendu.correction_audio_url && <AudioPrive src={audioProfUrl(rendu.correction_audio_url)} controls preload="none" className="w-full h-10" />}
        </div>
      )}
      {validationDialog}
    </article>
  );
}
