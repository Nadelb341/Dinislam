import { useEffect, useMemo, useState } from 'react';
import { BoutonValiderFantome } from '@/components/fantome/BoutonValiderFantome';
import { ZonesContenu } from '@/components/shared/ZonesContenu';
import { withName } from '@/lib/encouragements';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BoutonVersNourania } from './LiensAlphabetNourania';
import { LECON_DES_LETTRES } from '@/lib/alphabetNourania';
import { Button } from '@/components/ui/button';
import { ScrollButtons } from '@/components/ui/ScrollButtons';
import { useScrollToTop } from '@/hooks/useScrollToTop';
import { useConfirmValidation } from '@/hooks/useConfirmValidation';
import { audioExt } from '@/hooks/useAudioRecorder';
import { toast } from 'sonner';
import { Check, FileText, Volume2 } from 'lucide-react';
import { AdminLineModelRecorder } from './AdminLineModelRecorder';
import { AlphabetLineRow, type AlphabetSubmission } from './AlphabetLineRow';
import { LetterTracer } from './LetterTracer';
import { AlphabetLetterResources } from './AlphabetLetterResources';
import { RoundAudioButton } from './RoundAudioButton';
import { letterGradient } from '@/lib/alphabetFamilies';
import { useMyAge } from '@/hooks/useMyAge';
import { buildLines, type LineKey } from '@/lib/alphabetLines';
import { uploadAlphabetAudio } from '@/lib/alphabetAudio';
import { sendPushNotification } from '@/lib/pushHelper';
import { errorMessage } from '@/lib/utils';
import { wordSynthUrl } from '@/data/alphabetWords';
import { useMotsAlphabet } from '@/hooks/useMotsAlphabet';
import { ModifierMotDialog } from './ModifierMotDialog';
import type { Tables } from '@/integrations/supabase/types';

type Letter = Tables<'alphabet_letters'>;

interface Props {
  letter: Letter;
  isLearned: boolean;
  /** Admin ou élève de 20 ans et plus : validation directe, sans attendre l'enseignante */
  directValidation: boolean;
  isAdmin: boolean;
  submissions: AlphabetSubmission[];
  models: Map<string, string>;
  contents: Tables<'alphabet_content'>[];
  /** Place de la lettre dans l'alphabet (1 à 28) */
  position: number;
  /** Lettres d'avant / d'après, seulement si elles sont ouvertes pour l'élève (idée 2) */
  prevLetter: Letter | null;
  nextLetter: Letter | null;
  onLetterChange: (l: Letter) => void;
  onPlay: (l: Letter) => void;
  onClose: () => void;
}

/** Fiche d'une lettre : 6 lignes à s'enregistrer (exercices libres), puis demande de validation à l'enseignante. */
export function AlphabetLetterSheet({
  letter, isLearned, directValidation, isAdmin, submissions, models, contents, position, prevLetter, nextLetter, onLetterChange, onPlay, onClose,
}: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { askValidation, validationDialog } = useConfirmValidation();
  const { scrollRef, handleScroll, showTop, showBottom, scrollToTop, scrollToBottom } = useScrollToTop();
  const [sendingLine, setSendingLine] = useState<LineKey | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [showTracer, setShowTracer] = useState(false);

  const lines = useMemo(() => buildLines(letter), [letter]);
  // ✏️ Mot exemple : celui choisi par l'enseignante (alphabet_mots), sinon celui de départ (2026-11-21)
  const mots = useMotsAlphabet();
  const word = mots[letter.letter_arabic];
  const [modifMot, setModifMot] = useState(false);
  const playWord = () => {
    const url = models.get(`${letter.id}:mot`) ?? (word?.modifie ? null : wordSynthUrl(letter.letter_arabic));
    if (!url) { toast('🔊 Pas encore de voix pour ce mot'); return; }
    new Audio(url).play().catch(() => {});
  };
  const age = useMyAge();
  const [previewDotted, setPreviewDotted] = useState(false);
  // Idée 6 : pointillés à suivre pour les moins de 6 ans (l'enseignante peut les voir avec l'interrupteur)
  const dotted = isAdmin ? previewDotted : age !== null && age < 6;
  // Passer à la lettre d'avant / d'après : la fiche s'ouvre en haut
  useEffect(() => { scrollRef.current?.scrollTo({ top: 0 }); }, [letter.id, scrollRef]);
  const mine = submissions.filter((s) => s.letter_id === letter.id);
  const latestOf = (key: LineKey) => mine.find((s) => s.kind === 'exercise' && s.line_key === key) ?? null;
  const lastFinal = mine.find((s) => s.kind === 'final') ?? null;
  const lastComment = mine.find((s) => s.admin_comment)?.admin_comment ?? null;
  const stars = lines.filter((l) => latestOf(l.key)?.status === 'corrected').length;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['alphabet-submissions', user?.id] });

  const sendExercise = async (key: LineKey, title: string, blob: Blob) => {
    if (!user) return false;
    setSendingLine(key);
    try {
      const url = await uploadAlphabetAudio(`${user.id}/alphabet/${letter.id}-${key}-${Date.now()}.${audioExt(blob)}`, blob);
      const { error } = await supabase.from('alphabet_submissions').insert({
        student_id: user.id, letter_id: letter.id, kind: 'exercise', line_key: key, audio_url: url,
      });
      if (error) throw error;
      sendPushNotification({
        type: 'admin', category: 'adm_valid', title: '🔤 Alphabet à valider', data: { url: '/?admin=alphabet-validations' },
        body: `Nouvel exercice : ${letter.name_french} (${letter.letter_arabic}) · ${title}`,
      });
      toast.success(withName(user, 'Envoyé à ton prof ✓ Continue les autres lignes, {prenom} !'));
      refresh();
      return true;
    } catch (e) {
      toast.error(errorMessage(e));
      return false;
    } finally {
      setSendingLine(null);
    }
  };

  const requestValidation = async () => {
    if (!user) return;
    setRequesting(true);
    try {
      if (directValidation) {
        if (isAdmin) {
          const { error } = await supabase.from('user_alphabet_progress')
            .upsert({ user_id: user.id, letter_id: letter.id, is_validated: true, is_completed: true, completed_at: new Date().toISOString() }, { onConflict: 'user_id,letter_id' });
          if (error) throw error;
        } else {
          const { error } = await supabase.rpc('alphabet_self_validate', { p_letter_id: letter.id });
          if (error) throw error;
        }
        queryClient.invalidateQueries({ queryKey: ['user-alphabet-progress-page', user.id] });
        toast.success(withName(user, '✅ Lettre apprise, bravo {prenom} !'));
      } else {
        const { error } = await supabase.from('alphabet_submissions').insert({ student_id: user.id, letter_id: letter.id, kind: 'final' });
        if (error) throw error;
        sendPushNotification({
          type: 'admin', category: 'adm_valid', title: '🔤 Alphabet à valider', data: { url: '/?admin=alphabet-validations' },
          body: `Lettre apprise ? ${letter.name_french} (${letter.letter_arabic}) attend ta validation`,
        });
        toast.success(withName(user, 'Demande envoyée à ton prof ⏳ Bravo {prenom} !'));
        refresh();
      }
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setRequesting(false);
    }
  };

  const finalBlock = (() => {
    const fantome = <BoutonValiderFantome genre="alphabet" id={letter.id} valide={isLearned} libelle={`${letter.name_french} (${letter.letter_arabic})`}
      cles={['user-alphabet-progress-page', 'alphabet-submissions', 'user-progress']} className="mb-2" />;
    if (isLearned) {
      return <div className="space-y-2">{fantome}<div className="w-full rounded-xl bg-emerald-100 dark:bg-emerald-950/40 py-3 text-center font-bold text-emerald-800 dark:text-emerald-200 flex items-center justify-center gap-2"><Check className="h-4 w-4" /> Lettre validée 🎉</div></div>;
    }
    if (!directValidation && lastFinal?.status === 'pending') {
      return <div className="space-y-2">{fantome}<div className="w-full rounded-xl bg-sky-100 dark:bg-sky-950/40 py-3 text-center font-semibold">⏳ En attente de ton prof</div></div>;
    }
    return (
      <div className="space-y-2">
        {!directValidation && lastFinal?.status === 'to_review' && (
          <div className="rounded-xl bg-amber-100 dark:bg-amber-950/40 p-3 text-sm space-y-1">
            <p className="font-bold">🔁 À revoir : retravaille encore un peu cette lettre, tu vas y arriver ! 💪</p>
            {lastFinal.admin_comment && <p className="[overflow-wrap:anywhere]">💬 {lastFinal.admin_comment}</p>}
            <p className="text-xs text-muted-foreground">Quand tu es prêt(e), redemande la validation.</p>
          </div>
        )}
        {/* 👻 Mode fantôme (10/12) : l'enseignante valide / invalide la lettre à la place de l'élève */}
        {fantome}
        <Button
          className="w-full gap-2"
          disabled={requesting}
          onClick={() => askValidation(
            directValidation ? 'Valider cette lettre ?' : 'Demander la validation ?',
            directValidation
              ? `${letter.name_french} (${letter.letter_arabic}) sera marquée comme apprise.`
              : `Ton prof va vérifier ${letter.name_french} (${letter.letter_arabic}). La lettre suivante s'ouvrira quand il l'aura validée.`,
            requestValidation,
          )}
        >
          ✏️ Marquer comme apprise
        </Button>
      </div>
    );
  })();


  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        <div ref={scrollRef} onScroll={handleScroll} className="max-h-[88vh] overflow-y-auto p-5 space-y-4">
          {/* En-tête « B » (bandeau dégradé, couleur de la famille de lettres, idée 9) + étiquettes « C » + ‹ › (idée 2) */}
          <DialogHeader className="mt-6">
            <div className="rounded-3xl px-2 pt-3 pb-4 text-white shadow-md" style={{ background: letterGradient(letter.letter_arabic) }}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1">
                <div className="flex justify-start">
                  {prevLetter && (
                    <button type="button" onClick={() => onLetterChange(prevLetter)} aria-label={`Lettre d'avant : ${prevLetter.name_french}`}
                      className="rounded-full bg-white/20 hover:bg-white/30 px-2.5 py-1.5 text-sm font-bold [overflow-wrap:anywhere]">
                      ‹ {prevLetter.name_french}
                    </button>
                  )}
                </div>
                <DialogTitle className="font-arabic text-8xl leading-[1.3] font-normal text-center drop-shadow-md">{letter.letter_arabic}</DialogTitle>
                <div className="flex justify-end">
                  {nextLetter && (
                    <button type="button" onClick={() => onLetterChange(nextLetter)} aria-label={`Lettre d'après : ${nextLetter.name_french}`}
                      className="rounded-full bg-white/20 hover:bg-white/30 px-2.5 py-1.5 text-sm font-bold [overflow-wrap:anywhere]">
                      {nextLetter.name_french} ›
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 mt-1">
                <span className="rounded-full bg-white/90 text-slate-900 px-3 py-0.5 font-extrabold">{letter.name_french}</span>
                <span className="rounded-full bg-white/90 text-slate-900 px-3 py-0.5 font-arabic text-lg leading-snug">{letter.name_arabic}</span>
                <span className="rounded-full bg-white/90 text-slate-900 px-3 py-0.5 font-bold">{position === 1 ? '1ʳᵉ' : `${position}ᵉ`} lettre</span>
              </div>
              {stars > 0 && <p className="text-center text-sm mt-1.5">{'⭐'.repeat(stars)}</p>}
            </div>
          </DialogHeader>

          {/* Audio juste en dessous (proposition « 1 » : gros bouton rond) */}
          {(letter.audio_url || letter.audio_vowels_url) && (
            <div className="flex justify-center gap-8">
              {letter.audio_url && <RoundAudioButton url={letter.audio_url} label="Écoute la lettre" from="#3b82f6" to="#1d4ed8" />}
              {letter.audio_vowels_url && <RoundAudioButton url={letter.audio_vowels_url} label="Avec a, i, ou" from="#8b5cf6" to="#6d28d9" />}
            </div>
          )}

          {/* Mot exemple (idée 6) */}
          {word && (
            <div className="rounded-2xl bg-orange-50 dark:bg-orange-950/20 p-3 space-y-2">
              <div className="flex items-center gap-3">
                <button type="button" onClick={playWord} aria-label={`Écouter : ${word.fr}`} className="text-4xl shrink-0 transition-transform active:scale-90">{word.emoji}</button>
                <div className="flex-1 min-w-0">
                  <p className="font-arabic text-3xl leading-[1.5]" dir="rtl">{word.word}</p>
                  <p className="text-sm"><span className="font-semibold">« {word.tr} »</span> <span className="text-muted-foreground">· {word.fr}</span></p>
                </div>
                <Button type="button" size="icon" variant="secondary" className="rounded-full shrink-0" aria-label="Écouter le mot"
                  onClick={playWord}>
                  🔊
                </Button>
                {isAdmin && (
                  <Button type="button" size="icon" variant="outline" className="rounded-full shrink-0" aria-label="Modifier le mot" onClick={() => setModifMot(true)}>✏️</Button>
                )}
              </div>
              {isAdmin && !models.get(`${letter.id}:mot`) && (
                <p className="text-xs text-muted-foreground">🔊 = voix de synthèse en attendant la tienne : enregistre ton modèle ci-dessous pour la remplacer.</p>
              )}
              {isAdmin && (
                <AdminLineModelRecorder letterId={letter.id} letterName={letter.name_french} lineKey="mot"
                  lineTitle={`Mot exemple ${word.word}`} currentUrl={models.get(`${letter.id}:mot`) ?? null} />
              )}
            </div>
          )}

          {/* Les 6 lignes */}
          <div className="space-y-2.5">
            {lines.map((line, i) => (
              <AlphabetLineRow
                key={line.key}
                line={line}
                index={i}
                modelUrl={models.get(`${letter.id}:${line.key}`) ?? null}
                latest={latestOf(line.key)}
                canRecord={!isAdmin}
                sending={sendingLine === line.key}
                onSend={(blob) => sendExercise(line.key, line.title, blob)}
                adminSlot={isAdmin ? (
                  <AdminLineModelRecorder letterId={letter.id} letterName={letter.name_french} lineKey={line.key}
                    lineTitle={line.title} currentUrl={models.get(`${letter.id}:${line.key}`) ?? null} />
                ) : undefined}
              />
            ))}
            {letter.letter_arabic === 'ا' && (
              <p className="text-xs text-muted-foreground px-1">Pour le Alif, ce sont les hamzas (أ إ) qui portent les voyelles : la soukoune et la chadda ne se posent pas sur lui.</p>
            )}
          </div>

          {/* Tracer (idée 5) et jeu de la lettre */}
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={() => setShowTracer((s) => !s)}>✍️ Tracer la lettre</Button>
            <Button type="button" variant="outline" onClick={() => onPlay(letter)}>🎮 Jouer avec {letter.letter_arabic}</Button>
          </div>
          {showTracer && (
            <div className="space-y-2">
              {isAdmin && (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input type="checkbox" checked={previewDotted} onChange={(e) => setPreviewDotted(e.target.checked)} className="h-4 w-4" />
                  Voir comme un élève de moins de 6 ans (pointillés à suivre)
                </label>
              )}
              <LetterTracer key={letter.id} letterId={letter.id} letter={letter.letter_arabic} forms={lines[0].cells} dotted={dotted} />
            </div>
          )}

          {/* Ressources ajoutées par le professeur (📎 Ajouter une ressource, 2026-10-27) */}
          {/* ✏️ Zones de contenu (texte, images, vidéos, PDF) — 2026-11-21 */}
          <ZonesContenu cible={`lettre:${letter.id}`} isAdmin={isAdmin} libelle={`Lettre ${letter.name_french}`} />
          <AlphabetLetterResources letterId={letter.id} contents={contents} isAdmin={isAdmin} />

          {/* 🔗 2026-11-26 (Nadia : liens entre cartes, L15) : la leçon Nourania qui travaille les lettres seules */}
          <BoutonVersNourania numero={LECON_DES_LETTRES} onAvant={onClose} />

          {/* Mot du prof */}
          {lastComment && !isAdmin && lastFinal?.status !== 'to_review' && (
            <div className="rounded-xl bg-card border-s-4 border-amber-400 px-3 py-2 text-sm">
              <p className="text-xs font-semibold text-muted-foreground">💬 Mot de ton prof</p>
              <p className="[overflow-wrap:anywhere]">{lastComment}</p>
            </div>
          )}

          {finalBlock}
        </div>
        <ScrollButtons showTop={showTop} showBottom={showBottom} onScrollTop={scrollToTop} onScrollBottom={scrollToBottom} position="absolute" />
        {validationDialog}
        {isAdmin && <ModifierMotDialog lettre={modifMot ? letter.letter_arabic : null} mot={word ?? null} onClose={() => setModifMot(false)} />}
      </DialogContent>
    </Dialog>
  );
}
