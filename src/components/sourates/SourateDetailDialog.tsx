import { useQuery } from '@tanstack/react-query';
import { LecteurVideo } from '@/components/video/LecteurVideo';
import { BoutonValiderFantome } from '@/components/fantome/BoutonValiderFantome';
import { useAuth } from '@/contexts/AuthContext';
import { ZonesContenu } from '@/components/shared/ZonesContenu';
import { QuizVideo } from '@/components/shared/QuizVideo';
import { useState, useEffect, useRef, useCallback } from 'react';
import { NPM_VERSETS } from './npmVersets';
import { getCdnAudioUrl } from './cdnAudio';
import { sonVersetVideo, versetsLusEnsemble } from '@/data/versetsVoixVideo';

// 🎬🔊 14/12 : voix de la vidéo « répétée 3 fois » quand elle existe, sinon Al-'Afâsî
const sonVerset = (sourate: number, verset: number) => sonVersetVideo(sourate, verset) ?? getCdnAudioUrl(sourate, verset);

/** 🔗 15/12 : sous un verset lu d'un seul trait avec un autre dans la vidéo (Al-Fajr 1 et 2). */
function NoteLusEnsemble({ sourate, verset }: { sourate: number; verset: number }) {
  const g = versetsLusEnsemble(sourate, verset);
  if (!g) return null;
  return <p className="text-center text-xs font-semibold text-green-800 dark:text-green-300">🔗 Versets {g.join(' et ')} lus d'un seul trait dans la vidéo</p>;
}
import { getHoussaryEmbedUrl } from '@/data/houssaryVideos';
import { getVideoRepeteeEmbedUrl } from '@/data/videosRepetees';
import { SafeYoutubeEmbed } from '@/components/SafeYoutubeEmbed';
import { extractYoutubeVideoId } from '@/utils/youtube';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Check, BookOpen, FileText, File } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuranVerses } from '@/hooks/useQuranVerses';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import EnvoiSourateEnAttente from './EnvoiSourateEnAttente';
import SourateRecitationPanel from './SourateRecitationPanel';
import { EnregistrementCours } from './EnregistrementCours';
import { useScrollToTop } from '@/hooks/useScrollToTop';
import { ScrollButtons } from '@/components/ui/ScrollButtons';
import { useConfirmValidation } from '@/hooks/useConfirmValidation';
import type { Tables } from '@/integrations/supabase/types';
import { useRealtimeRefresh } from '@/hooks/useRealtimeRefresh';
import { BASMALA_TAJWID, reglesPresentes, useTajwid, versetTajwid, versetTajwidHtml, lignesLegende } from '@/lib/tajwid';
import { LegendeTajwid, TexteTajwid } from './TexteTajwid';

/** 11/12 (Nadia, idée « 6 ») : phonétique dans une étiquette verte, sens dans une bulle lilas (avant : 2 lignes en italique) */
function PhonetiqueEtSens({ phonetique, sens }: { phonetique?: string | null; sens?: string | null }) {
  if (!phonetique && !sens) return null;
  return (
    <div className="space-y-1.5">
      {phonetique && (
        <div className="flex justify-center">
          <span className="rounded-2xl bg-[#dff5ea] px-3 py-0.5 text-center text-xs font-bold text-[#1d5c44]">🔤 {phonetique}</span>
        </div>
      )}
      {sens && <p className="rounded-2xl bg-[#ece4ff] px-3 py-1.5 text-xs leading-relaxed text-[#3b2f5c]">💬 {sens}</p>}
    </div>
  );
}

/** 🟩 15/12 (Nadia) : chaque verset dans un cadre en GROS pointillés vert foncé, avec son titre « Verset N »
 *  (blanc sur fond vert foncé, en pastille arrondie) pour repérer d'un coup d'œil chaque verset et son contenu. */
function CadreVerset({ titre, valide, children }: { titre: string; valide?: boolean; children: React.ReactNode }) {
  return (
    <div data-cadre-verset className={cn('rounded-2xl border-[3px] border-dashed border-green-800 p-3 pt-2 space-y-2 dark:border-green-500',
      valide ? 'bg-green-50 dark:bg-green-950/30' : 'bg-background/60')}>
      <div className="flex justify-center">
        <span className="rounded-full border-2 border-green-300 bg-green-800 px-5 py-1 text-base font-extrabold italic text-white shadow-sm dark:border-green-600">{titre}</span>
      </div>
      {children}
    </div>
  );
}

function LecteurVerset({ audioUrl }: { audioUrl: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [vitesse, setVitesse] = useState(1);
  const [progress, setProgress] = useState(0);
  const [duree, setDuree] = useState(0);
  const [temps, setTemps] = useState(0);
  const [erreur, setErreur] = useState(false);
  const [charge, setCharge] = useState(false);
  const VITESSES = [0.5, 1, 1.5, 2];

  const formatTemps = (s: number) => {
    if (!s || isNaN(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setErreur(false);
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    try {
      if (audio.readyState < 2) {
        setCharge(true);
        audio.load();
        await new Promise((resolve, reject) => {
          audio.oncanplay = resolve;
          audio.onerror = reject;
          setTimeout(reject, 10000);
        });
        setCharge(false);
      }
      audio.playbackRate = vitesse;
      await audio.play();
      setPlaying(true);
    } catch (e) {
      console.error('Audio error:', e);
      setCharge(false);
      setErreur(true);
      setPlaying(false);
    }
  };

  const changerVitesse = (v: number) => {
    if (audioRef.current) audioRef.current.playbackRate = v;
    setVitesse(v);
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio || !duree) return;
    const rect = e.currentTarget.getBoundingClientRect();
    audio.currentTime = ((e.clientX - rect.left) / rect.width) * duree;
  };

  if (!audioUrl) return null;

  return (
    <div className="rounded-xl p-3 mt-2"
      style={{ backgroundColor: '#fef3c7', border: '1px solid #fde68a' }}>
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={() => {
          const a = audioRef.current;
          if (!a) return;
          setTemps(a.currentTime);
          setProgress(a.duration ? (a.currentTime / a.duration) * 100 : 0);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuree(audioRef.current.duration);
        }}
        onEnded={() => setPlaying(false)}
        onError={() => { setErreur(true); setPlaying(false); setCharge(false); }}
      >
        <source src={audioUrl} />
      </audio>
      {erreur && (
        <p className="text-red-500 text-xs mb-2">
          ⚠️ Impossible de charger l'audio
        </p>
      )}
      <div className="flex items-center gap-2 mb-2">
        <button
          onClick={togglePlay}
          disabled={charge}
          className="w-9 h-9 rounded-full flex items-center justify-center text-white flex-shrink-0 shadow-sm active:scale-95"
          style={{ backgroundColor: charge ? '#9ca3af' : '#f59e0b' }}
        >
          {charge ? (
            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : playing ? (
            <svg viewBox="0 0 24 24" width="14" height="14" fill="white">
              <rect x="5" y="3" width="4" height="18" rx="1"/>
              <rect x="15" y="3" width="4" height="18" rx="1"/>
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="14" height="14" fill="white">
              <polygon points="6,3 20,12 6,21"/>
            </svg>
          )}
        </button>
        <div className="flex-1">
          <div
            className="w-full h-2 rounded-full cursor-pointer mb-1"
            style={{ backgroundColor: '#e5e7eb' }}
            onClick={handleProgressClick}
          >
            <div className="h-2 rounded-full"
              style={{ width: `${progress}%`, backgroundColor: '#f59e0b' }} />
          </div>
          <div className="flex justify-between text-xs text-gray-400">
            <span>{formatTemps(temps)}</span>
            <span>{formatTemps(duree)}</span>
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-1">
        {VITESSES.map(v => (
          <button key={v} onClick={() => changerVitesse(v)}
            className="px-2.5 py-1 rounded-lg text-xs font-bold active:scale-95"
            style={{
              backgroundColor: vitesse === v ? '#f59e0b' : '#ffffff',
              color: vitesse === v ? '#ffffff' : '#9ca3af',
              border: `1px solid ${vitesse === v ? '#f59e0b' : '#e5e7eb'}`
            }}>
            ×{v}
          </button>
        ))}
      </div>
    </div>
  );
}

function LecteurVideoSourate({ videoUrl }: { videoUrl: string }) {
  // Lecteur sécurisé : aucun clic ne peut mener sur youtube.com (règle enfants)
  const videoId = extractYoutubeVideoId(videoUrl);
  if (!videoId) return null;

  return (
    <div>
      <p className="text-sm font-semibold text-foreground mb-2">
        🎬 Vidéo de la sourate
      </p>
      <SafeYoutubeEmbed
        videoId={videoId}
        title="Vidéo de la sourate"
        className="aspect-video relative overflow-hidden rounded-2xl bg-black"
      />
    </div>
  );
}

interface SourateDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sourate: {
    number: number;
    name_arabic: string;
    name_french: string;
    verses_count: number;
    revelation_type: string;
  };
  dbId: string | undefined;
  verseProgress: Map<string, boolean>;
  sourateProgress: { is_validated: boolean; is_memorized: boolean; progress_percentage: number } | undefined;
  contents: Tables<'sourate_content'>[];
  /** Un verset, ou plusieurs quand une ligne NPM en regroupe plusieurs (sourate 56 : « Versets 4 à 6 ») */
  onVerseToggle: (dbId: string, verseNum: number | number[], sourateNumber: number, versesCount: number) => void;
  /** « Valider sourate entière » : coche tous les versets d'un coup */
  onValidateAll?: (dbId: string, verseNums: number[], versesCount: number) => Promise<void>;
  /** Moins de 20 ans : c'est la récitation validée par l'enseignante qui ouvre la sourate suivante */
  needsRecitation?: boolean;
}

const SourateDetailDialog = ({
  open,
  onOpenChange,
  sourate,
  dbId,
  verseProgress,
  sourateProgress,
  contents,
  onVerseToggle,
  onValidateAll,
  needsRecitation = false,
}: SourateDetailDialogProps) => {
  const { verses, loading: versesLoading } = useQuranVerses(open ? sourate.number : null);
  // 🎨 10/12 (Nadia) : chaque verset en couleurs du tajwid (texte dans l'appli, gardé hors ligne dès la 1ʳᵉ ouverture)
  const { data: tajwid } = useTajwid(open ? sourate.number : null);
  const { isAdmin: estAdminZones, user: moi } = useAuth();
  // 11/12 : petite page « Cours » / « Réciter » ouverte depuis les 3 icônes
  const [tuile, setTuile] = useState<'cours' | 'reciter' | null>(null);
  // 🔴 Pastille sur « Réciter » : réponses du professeur (corrections) sur la récitation de la sourate entière
  const { data: corrections = 0 } = useQuery({
    queryKey: ['student-recitations-corrigees', dbId, moi?.id],
    enabled: open && !!dbId && !!moi && !estAdminZones,
    queryFn: async () => {
      const { count } = await supabase.from('sourate_recitations').select('id', { count: 'exact', head: true })
        .eq('sourate_id', dbId!).eq('student_id', moi!.id).is('verset', null).eq('status', 'corrected');
      return count ?? 0;
    },
  });
  const { askValidation, validationDialog } = useConfirmValidation();
  const [versetsAudio, setVersetsAudio] = useState<Tables<'sourate_versets_audio'>[]>([]);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const { scrollRef, handleScroll, showTop, showBottom, scrollToTop, scrollToBottom } = useScrollToTop();
  // Audios des versets + vidéo : rechargés aussi en direct quand l'enseignante les change
  const loadMedia = useCallback(() => {
    if (!open || !dbId) return;
    supabase
      .from('sourate_versets_audio')
      .select('*')
      .eq('sourate_id', dbId)
      .order('verset_number', { ascending: true })
      .then(({ data }) => setVersetsAudio(data || []));

    supabase
      .from('sourates')
      .select('video_url')
      .eq('id', dbId)
      .maybeSingle()
      .then(({ data }) => {
        setVideoUrl(data?.video_url || null);
      });
  }, [open, dbId]);
  useRealtimeRefresh(['sourate_versets_audio', 'sourates'], loadMedia, open && !!dbId);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  useEffect(() => {
    if (open && dbId) {
      // Mark targeted content as viewed
      const targetedIds = contents.filter((c) => c.target_user_id && !c.viewed_at).map((c) => c.id);
      if (targetedIds.length > 0) {
        supabase.from('sourate_content')
          .update({ viewed_at: new Date().toISOString() })
          .in('id', targetedIds)
          .then(() => {});
      }
    }
  }, [open, dbId, contents]);

  // 🔒 12/12 (Nadia) : les vidéos / audios PERSONNELS (donnés à cet élève seul) vont dans son espace « 🎧 Cours » ;
  // les ressources communes restent sous la vidéo. Doublons (même fichier donné 2 fois) affichés une seule fois.
  const persos = contents.filter((c, i, t) => c.target_user_id && t.findIndex((x) => x.target_user_id && x.file_url === c.file_url) === i);
  const communs = contents.filter((c) => !c.target_user_id);
  const persosNouveaux = persos.filter((c) => !c.viewed_at).length;
  const rendreContenu = (content: Tables<'sourate_content'>) => (
                <div key={content.id}>
                  {content.content_type === 'audio' && (
                    <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl p-3">
                      <p className="text-sm font-semibold text-amber-800 dark:text-amber-300 mb-2">
                        🎵 {content.file_name || 'Audio de la sourate'}
                      </p>
                      <audio
                        src={content.file_url}
                        controls
                        preload="metadata"
                        className="w-full"
                        style={{ height: '40px' }}
                      />
                    </div>
                  )}
                  {content.content_type === 'youtube' && (
                    <div>
                      {content.file_name && content.file_name !== 'Vidéo YouTube' && <p className="text-sm font-semibold text-foreground mb-2">🎬 {content.file_name}</p>}
                      <LecteurVideoSourate videoUrl={content.file_url} />
                    </div>
                  )}
                  {content.content_type === 'video' && (
                    <LecteurVideo className="rounded-lg" src={content.file_url} />
                  )}
                  {content.content_type === 'pdf' && (
                    <a href={content.file_url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                      <FileText className="h-5 w-5 text-primary" />
                      <span className="text-sm">{content.file_name}</span>
                    </a>
                  )}
                  {content.content_type === 'image' && (
                    <img src={content.file_url} alt={content.file_name} className="w-full rounded-lg" />
                  )}
                  {content.content_type === 'document' && (
                    <a href={content.file_url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                      <File className="h-4 w-4" />
                      <span className="text-sm">{content.file_name}</span>
                    </a>
                  )}
                  {content.content_type === 'fichier' && (
                    <a href={content.file_url} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors">
                      <FileText className="h-5 w-5 text-primary" />
                      <span className="text-sm">{content.file_name}</span>
                    </a>
                  )}
                </div>
  );

  if (!dbId) return null;

  // Nombre de cases à cocher réellement affichées : Ayat Al-Kursi = 1 verset dans la base mais 8 parties à cocher
  // (avant : terminée dès la 1ʳᵉ partie → une demande de validation + une notification à CHAQUE partie cochée)
  // Sourate 56 : certaines lignes NPM regroupent plusieurs versets (4 à 6, 28 à 30…) → on compte les vrais versets (2026-10-25)
  const checkCount = sourate.number === 1000 && NPM_VERSETS[1000]
    ? NPM_VERSETS[1000].filter((v) => v.num > 0).length
    : sourate.verses_count;
  // Versets couverts par une ligne NPM : de son numéro jusqu'au numéro de la ligne suivante (exclu)
  const npmNums = (NPM_VERSETS[sourate.number] || []).filter((v) => v.num > 0).map((v) => v.num);
  const coveredBy = (num: number): number[] => {
    if (sourate.number === 1000) return [num];
    const next = npmNums.find((n) => n > num) ?? checkCount + 1;
    return Array.from({ length: Math.max(1, next - num) }, (_, i) => num + i);
  };
  let validatedVerses = 0;
  for (let i = 1; i <= checkCount; i++) {
    if (verseProgress.get(`${dbId}-${i}`)) validatedVerses++;
  }
  const versePercentage = Math.round((validatedVerses / checkCount) * 100);
  const allVerseNums = Array.from({ length: checkCount }, (_, i) => i + 1);
  const askValidateAll = () => askValidation(
    'Valider la sourate entière ?',
    `Tous les versets de la sourate ${sourate.name_french} seront marqués comme mémorisés.`,
    () => { void onValidateAll?.(dbId, allVerseNums, checkCount); },
  );

  const handlePrintSourate = () => {
    const sourateVerses = NPM_VERSETS[sourate.number];
    const sourateNum = sourate.number === 1000 ? '2-255' : String(sourate.number);

    let content = '';
    // 🎨 10/12 (Nadia) : la sourate en couleurs du tajwid (texte chargé avec la fiche) ; sinon les images du Mushaf
    if (tajwid) {
      const nums = sourate.number === 1000 ? [255] : Array.from({ length: tajwid.length }, (_, i) => i + 1);
      const chiffres = (n: number) => n.toLocaleString('ar-EG', { useGrouping: false });
      const basmala = sourate.number !== 1 && sourate.number !== 9 && sourate.number !== 1000
        ? `<p class="tajwid basmala">${versetTajwidHtml(BASMALA_TAJWID)}</p>` : '';
      const texte = nums.map((n) => {
        const v = versetTajwid(tajwid, sourate.number, n);
        return v ? `${versetTajwidHtml(v)} <span class="fin-verset">\u06DD${chiffres(n)}</span> ` : '';
      }).join('');
      const codes = reglesPresentes(nums.map((n) => versetTajwid(tajwid, sourate.number, n)));
      const legende = lignesLegende(codes).map((r) => `<li><span class="pastille" style="background:${r.couleur}"></span><b>${r.nom}</b> : ${r.detail}</li>`).join('');
      content = `${basmala}<p class="tajwid">${texte}</p><ul class="legende">${legende}</ul>`;
    } else if (sourateVerses) {
      content = sourateVerses
        .flatMap(({ parts }) => parts.map(p => `<img src="${p.imageUrl}" class="verse-img" />`))
        .join('\n');
    } else {
      content = `<p class="fallback">Cette sourate n'est pas encore disponible en format image.</p>`;
    }

    const printWindow = window.open('', '_blank', 'width=820,height=960');
    if (!printWindow) {
      toast.error('Popups bloquées — autorisez les popups pour cette page.');
      return;
    }

    printWindow.document.write(`<!DOCTYPE html>
<html lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${sourate.name_arabic} — ${sourate.name_french}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: #f4ede0;
      font-family: 'Traditional Arabic', 'Amiri', Georgia, serif;
      min-height: 100vh;
    }

    /* ── Barre boutons ── */
    .btn-bar {
      position: fixed; top: 0; left: 0; right: 0; height: 48px;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 14px;
      background: rgba(255,252,245,0.97);
      border-bottom: 1px solid #d4a84b;
      z-index: 100;
      direction: ltr;
    }
    .close-btn {
      background: #c0392b; color: #fff; border: none; border-radius: 8px;
      padding: 7px 16px; font-size: 13px; font-weight: 700; cursor: pointer;
      font-family: Arial, sans-serif; letter-spacing: 0.3px;
    }
    .print-btn {
      background: #8b6914; color: #fff; border: none; border-radius: 8px;
      padding: 7px 16px; font-size: 13px; font-weight: 700; cursor: pointer;
      font-family: Arial, sans-serif; letter-spacing: 0.3px;
    }

    /* ── Page centrale ── */
    .page {
      max-width: 680px;
      margin: 60px auto 40px;
      background: #fffdf7;
      border: 1px solid #d4a84b;
      border-radius: 4px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(139,105,20,0.15);
    }

    /* ── Bordure géométrique du haut ── */
    .top-border {
      height: 8px;
      background: repeating-linear-gradient(
        90deg,
        #8b6914 0px, #8b6914 10px,
        #c9a84c 10px, #c9a84c 20px,
        #e8d5a3 20px, #e8d5a3 30px,
        #c9a84c 30px, #c9a84c 40px
      );
    }

    /* ── En-tête ── */
    /* 10/12 (Nadia) : en-tête plus doux, numéro À GAUCHE du nom arabe, nom français et versets aussi gros que l'arabe */
    .header {
      background: linear-gradient(160deg, #b07a1e 0%, #e2b866 45%, #b07a1e 100%);
      padding: 28px 24px 24px;
      text-align: center;
      direction: rtl;
    }
    .header-ornament {
      color: rgba(255,255,255,0.45);
      font-size: 11px;
      letter-spacing: 10px;
      margin-bottom: 14px;
      direction: ltr;
    }
    .titre-ligne {
      display: flex; align-items: center; justify-content: center; gap: 16px;
      direction: ltr; margin-bottom: 10px; flex-wrap: wrap;
    }
    .sourate-badge {
      display: inline-flex; align-items: center; justify-content: center;
      min-width: 58px; height: 58px; padding: 0 8px;
      border: 2.5px solid #fff; border-radius: 999px;
      background: rgba(255,255,255,0.18);
      color: #fff; font-size: 22px; font-weight: 800;
      font-family: Arial, sans-serif; flex-shrink: 0;
      box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    }
    .sourate-name-ar {
      font-size: clamp(30px, 8vw, 42px); color: #fff;
      text-shadow: 0 2px 6px rgba(0,0,0,0.25);
      line-height: 1.3; direction: rtl;
    }
    .sourate-name-fr {
      font-size: clamp(24px, 6.5vw, 36px); color: #fff; font-weight: bold;
      font-family: Georgia, serif; direction: ltr;
      margin-bottom: 6px; line-height: 1.2;
      text-shadow: 0 1px 4px rgba(0,0,0,0.2);
    }
    .sourate-meta {
      font-size: clamp(20px, 5.5vw, 30px); color: #fff8e6;
      font-family: Georgia, serif; direction: ltr; line-height: 1.25;
    }
    .header-ornament-bottom {
      color: rgba(255,255,255,0.35);
      font-size: 11px; letter-spacing: 10px;
      margin-top: 14px; direction: ltr;
    }

    /* ── Séparateur arabesque ── */
    .divider {
      display: flex; align-items: center; justify-content: center;
      gap: 8px; padding: 12px 20px;
      background: #fef9ec;
      border-bottom: 1px solid #e8d5a3;
      direction: ltr;
    }
    .divider-line {
      flex: 1; height: 1px; background: linear-gradient(90deg, transparent, #c9a84c, transparent);
    }
    .divider-gem { color: #c9a84c; font-size: 14px; }

    /* ── Contenu ── */
    .content {
      padding: 16px 12px 24px;
      background: #fffdf7;
      direction: rtl;
    }
    @font-face { font-family: 'Amiri Quran'; src: url('${window.location.origin}/fonts/amiri-quran.woff2') format('woff2'); }
    .tajwid {
      font-family: 'Amiri Quran', 'Traditional Arabic', serif;
      font-size: 30px; line-height: 2.3; text-align: justify; color: #1f1a14;
      direction: rtl; padding: 4px 6px;
    }
    .tajwid.basmala { text-align: center; margin-bottom: 6px; }
    .fin-verset { color: #a8803a; }
    .legende {
      list-style: none; direction: ltr; margin: 18px 4px 0; padding: 10px 12px;
      border: 1px solid #e8d5a3; border-radius: 12px; background: #fef9ec;
      font-family: Arial, sans-serif; font-size: 11px; color: #3d2a12;
      display: grid; grid-template-columns: 1fr 1fr; gap: 4px 14px;
    }
    .legende .pastille { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-right: 6px; vertical-align: middle; }
    @media print { .tajwid span, .legende .pastille { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
    .verse-img {
      display: block; width: 100%; max-width: 100%;
      margin: 1px auto;
    }

    /* ── Fallback ── */
    .fallback {
      text-align: center; color: #7a5510;
      padding: 40px 20px; line-height: 2.2;
      font-family: Arial, sans-serif; font-size: 14px; direction: ltr;
    }
    .fallback a { color: #c9963a; font-weight: bold; }

    /* ── Pied de page ── */
    .footer {
      text-align: center; padding: 14px;
      background: #fef9ec;
      border-top: 1px solid #e8d5a3;
      direction: rtl;
    }
    .footer-ar {
      font-size: 15px; color: #8b6914; letter-spacing: 2px;
    }
    .footer-sub {
      font-size: 10px; color: #b8956a;
      font-family: Arial, sans-serif; direction: ltr;
      margin-top: 4px; letter-spacing: 1px;
    }

    /* ── Bordure géométrique du bas ── */
    .bottom-border {
      height: 8px;
      background: repeating-linear-gradient(
        90deg,
        #e8d5a3 0px, #e8d5a3 10px,
        #c9a84c 10px, #c9a84c 20px,
        #8b6914 20px, #8b6914 30px,
        #c9a84c 30px, #c9a84c 40px
      );
    }

    @media print {
      .btn-bar { display: none; }
      body { background: white; }
      .page { box-shadow: none; margin: 0; max-width: 100%; border-radius: 0; border: none; }
      .top-border, .bottom-border { display: none; }
    }
  </style>
</head>
<body>

  <div class="btn-bar">
    <button class="close-btn" onclick="window.close()">✕ Fermer</button>
    <button class="print-btn" onclick="window.print()">🖨️ Imprimer / PDF</button>
  </div>

  <div class="page">
    <div class="top-border"></div>

    <div class="header">
      <div class="header-ornament">✦ &nbsp; ◆ &nbsp; ✦</div>
      <div class="titre-ligne">
        <div class="sourate-badge">${sourateNum}</div>
        <div class="sourate-name-ar">${sourate.name_arabic}</div>
      </div>
      <div class="sourate-name-fr">${sourate.name_french}</div>
      <div class="sourate-meta">${sourate.verses_count} versets · ${sourate.revelation_type}</div>
      <div class="header-ornament-bottom">✦ &nbsp; ◆ &nbsp; ✦</div>
    </div>

    <div class="divider">
      <div class="divider-line"></div>
      <span class="divider-gem">❖</span>
      <div class="divider-line"></div>
    </div>

    <div class="content">
      ${content}
    </div>

    <div class="footer">
      <div class="footer-ar">بِسْمِ اللهِ الرَّحْمَنِ الرَّحِيم</div>
      <div class="footer-sub">Dinislam · تعليم القرآن الكريم</div>
    </div>

    <div class="bottom-border"></div>
  </div>

</body>
</html>`);
    printWindow.document.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 overflow-hidden">
        <div ref={scrollRef} onScroll={handleScroll} className="max-h-[85vh] overflow-y-auto p-6 space-y-4">
        <DialogHeader className="pr-0">
          {/* 10/12 (Nadia) : plus de carré vert ✓ ni de « 8/8 validés » ; tout centré, plus gros et en couleurs pour les enfants.
              11/12 : SANS cadre ; « versets » et « Mecquoise » en simple texte (plus de pastilles : on croyait pouvoir les toucher) */}
          <DialogTitle asChild>
            <div className="mt-8 block w-full rounded-3xl bg-gradient-to-b from-[#dcefff] to-transparent px-3 pb-2 pt-3 text-center space-y-2 dark:from-sky-900/40">
              <p className="font-arabic text-4xl sm:text-5xl leading-relaxed text-emerald-700 dark:text-emerald-300 [overflow-wrap:anywhere]">{sourate.name_arabic}</p>
              <p className="text-lg sm:text-xl font-extrabold text-rose-700 dark:text-rose-300 [overflow-wrap:anywhere]">{sourate.name_french}</p>
              <p className="text-sm font-semibold text-muted-foreground">📖 {sourate.verses_count} versets · 🕋 {sourate.revelation_type}</p>
              {sourateProgress?.is_validated ? (
                <span className="inline-block rounded-xl bg-green-500 px-3 py-1.5 text-sm font-bold text-white shadow-sm">✅ Sourate validée</span>
              ) : needsRecitation && versePercentage >= 100 ? (
                <span className="inline-block rounded-xl bg-amber-100 dark:bg-amber-950/50 px-3 py-1.5 text-sm font-bold text-amber-900 dark:text-amber-200">🎙️ Envoie ta récitation ⬇️</span>
              ) : onValidateAll && (
                <button type="button" onClick={askValidateAll}
                  className="rounded-xl bg-rose-500 hover:bg-rose-600 px-3 py-1.5 text-sm font-bold text-white shadow-sm active:scale-95 transition-transform">
                  ✅ Clique ICI pour valider sourate entière
                </button>
              )}
            </div>
          </DialogTitle>
        </DialogHeader>

          {/* Tous les versets cochés, sourate pas encore validée : il reste la récitation */}
          {needsRecitation && versePercentage === 100 && !sourateProgress?.is_validated && (
            <div className="rounded-xl border-2 border-rose-300 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-100">
              🎉 Tous tes versets sont cochés ! Envoie maintenant ta récitation 🎙️ La sourate suivante s'ouvrira quand ton professeur l'aura validée ✨
            </div>
          )}

          {/* 👻 Mode fantôme (10/12) : l'enseignante valide / invalide la sourate à la place de l'élève */}
          {dbId && (
            <BoutonValiderFantome genre="sourate" id={dbId} valide={!!sourateProgress?.is_validated} libelle={sourate.name_french}
              cles={['sourate-progress', 'user-sourate-progress', 'user-progress', 'sourate-recitations']} />
          )}
          {/* 11/12 (Nadia, idée « A » + boutons de l'idée « D ») : 3 grosses icônes d'appli (14/12 : renommées « Enregistrement pendant le cours », « Envoyer ma récitation », « Sourate en PDF »).
              Cours et Réciter s'ouvrent dans une petite page (contenu inchangé : enregistrement du cours, récitation de la sourate) */}
          <div className="flex justify-center gap-2">
            {([
              ['cours', '🎧', 'Enregistrement pendant le cours', 'bg-[#ffd9a8]'],
              ...(dbId ? [['reciter', '🎙️', 'Envoyer ma récitation', 'bg-[#ffc2cf]']] : []),
              ['pdf', '📄', 'Sourate en PDF', 'bg-[#bfe9d4]'],
            ] as [string, string, string, string][]).map(([cle, icone, nom, fond]) => (
              <button key={cle} type="button" aria-label={nom}
                onClick={() => (cle === 'pdf' ? handlePrintSourate() : setTuile(cle as 'cours' | 'reciter'))}
                className="flex min-w-0 max-w-[104px] flex-1 flex-col items-center gap-1 active:scale-95 transition-transform">
                <span className={cn('relative grid h-[72px] w-[72px] place-items-center rounded-[22px] text-4xl shadow-sm', fond)} aria-hidden>
                  {icone}
                  {cle === 'cours' && persosNouveaux > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-red-600 px-1 text-xs font-extrabold text-white">{persosNouveaux}</span>
                  )}
                  {cle === 'reciter' && corrections > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-red-600 px-1 text-xs font-extrabold text-white">{corrections}</span>
                  )}
                </span>
                <span className="text-[12px] min-[360px]:text-[13px] font-extrabold leading-tight text-center text-foreground hyphens-none">{nom}</span>
              </button>
            ))}
          </div>
          {/* 🎙️ 15/12 (Nadia) : sous les 3 cartes, la récitation envoyée + « En attente de réponse de ton professeur » */}
          {dbId && <EnvoiSourateEnAttente sourateId={dbId} />}
          <Dialog open={tuile !== null} onOpenChange={(o) => { if (!o) setTuile(null); }}>
            <DialogContent className="max-w-md max-h-[88vh] overflow-y-auto p-4" level="nested">
              <DialogTitle className="text-center pe-6">{tuile === 'cours' ? '🎧 Enregistrement pendant le cours' : '🎙️ Envoyer ma récitation'} · {sourate.name_french.split(' (')[0]}</DialogTitle>
              <DialogDescription className="sr-only">{tuile === 'cours' ? 'Enregistrement du cours' : 'Envoyer ma récitation de la sourate'}</DialogDescription>
              {tuile === 'cours' && persos.length > 0 && (
                <section className="rounded-2xl border-2 border-violet-400 bg-violet-50 p-3 space-y-3 dark:border-violet-500 dark:bg-violet-950/40" aria-label="Ta vidéo du cours">
                  <p className="text-base font-extrabold text-violet-800 dark:text-violet-200 text-center">🎥 Ta vidéo du cours</p>
                  {persos.map(rendreContenu)}
                </section>
              )}
              {tuile === 'cours' && <EnregistrementCours sourateNumber={sourate.number} sourateName={sourate.name_french} />}
              {tuile === 'reciter' && dbId && <SourateRecitationPanel sourateId={dbId} sourateName={sourate.name_french} />}
            </DialogContent>
          </Dialog>

          {/* ✏️ Zones de contenu (texte, images, vidéos, PDF) — 2026-11-21 */}
          <ZonesContenu cible={`sourate:${sourate.number}`} isAdmin={estAdminZones} libelle={`Sourate ${sourate.number}`} />

          {/* 🎬 Vidéo « répétée 3 fois » (Nadia, 26/11) : remplace celle d'El Houssary quand elle existe */}
          {(() => {
            const repetee = getVideoRepeteeEmbedUrl(sourate.number);
            if (!repetee) return null;
            return (
              <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: '#fdf2f2', borderColor: '#f5c6c6' }}>
                <p className="text-sm font-semibold px-4 pt-3 pb-2 flex items-center gap-2" style={{ color: '#9f1d1d' }}>
                  🎬 Apprendre la sourate (chaque verset répété 3 fois)
                </p>
                <div className="aspect-video">
                  <SafeYoutubeEmbed embedUrl={repetee} title={`Apprendre ${sourate.name_french} (répétée 3 fois)`} className="w-full h-full relative overflow-hidden bg-black" />
                </div>
                {/* 🎯 Quiz automatique de la vidéo (règle du 22/11) */}
                <div className="p-2"><QuizVideo cible={`sourate-repetee:${sourate.number}`} sujet={`Sourate ${sourate.name_french}`} video={repetee} isAdmin={estAdminZones} /></div>
              </div>
            );
          })()}

          {/* Récitation complète — Sheikh El Houssary (seulement s'il n'y a pas de vidéo « répétée 3 fois ») */}
          {(() => {
            const houssaryUrl = getVideoRepeteeEmbedUrl(sourate.number) ? null : getHoussaryEmbedUrl(sourate.number);
            if (!houssaryUrl) return null;
            return (
              <div className="rounded-xl border overflow-hidden" style={{ backgroundColor: '#f5f3ff', borderColor: '#ddd6fe' }}>
                <p className="text-sm font-semibold px-4 pt-3 pb-2 flex items-center gap-2" style={{ color: '#6d28d9' }}>
                  🎙️ Récitation complète — Sheikh El Houssary
                </p>
                <div className="aspect-video">
                  <SafeYoutubeEmbed
                    embedUrl={houssaryUrl}
                    title={`Récitation El Houssary — ${sourate.name_french}`}
                    className="w-full h-full relative overflow-hidden bg-black"
                  />
                </div>
              </div>
            );
          })()}

          {/* Vidéo YouTube (admin) */}
          {videoUrl && (
            <LecteurVideoSourate videoUrl={videoUrl} />
          )}


          {communs.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Ressources</p>
              {communs.map(rendreContenu)}
            </div>
          )}

          {/* Verses */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Versets</p>
            {tajwid && <LegendeTajwid codes={reglesPresentes(sourate.number === 1000 ? [versetTajwid(tajwid, 1000, 255)] : tajwid)} />}
            <div className="grid grid-cols-1 gap-4">
              {NPM_VERSETS[sourate.number] ? (
                NPM_VERSETS[sourate.number].map(({ num, parts }) => {
                  // Bismillah (num=0) : même audio pour toutes les sourates — verset 1 de la Fatiha (CDN Alafasy)
                  if (num === 0) {
                    // Ayat al-Kursi : audio local (ligne 0 = début de l'ayah, pas un bismillah)
                    // Autres sourates : bismillah = verset 1 Al-Fatiha (CDN Alafasy)
                    const bismillahAudio = sourate.number === 1000
                      ? `/audio/ayat-al-kursi/002_e00.mp3`
                      : (sonVersetVideo(sourate.number, 0) ?? getCdnAudioUrl(1, 1));
                    return (
                      <CadreVerset key={0} titre={sourate.number === 1000 ? 'Début du verset' : 'Basmala'}>
                        {sourate.number !== 1000 && tajwid
                          ? <TexteTajwid bulle verset={BASMALA_TAJWID} className="text-center" />
                          : parts.map((part, i) => (
                            <img key={i} src={part.imageUrl} alt="Bismillah" className="w-full object-contain" style={{ maxHeight: '60px' }} />
                          ))}
                        {bismillahAudio && <LecteurVerset audioUrl={bismillahAudio} />}
                        {/* 🎙️ 11/12 (Nadia) : « M'enregistrer pour la basmala » (verset 0) ; pas pour Ayat al-Kursi (ligne 0 = début du verset) */}
                        {dbId && !estAdminZones && sourate.number !== 1000 && (
                          <SourateRecitationPanel compact sourateId={dbId} verset={0} sourateName={`${sourate.name_french}`} />
                        )}
                      </CadreVerset>
                    );
                  }

                  // Ayat al-Kursi : audio local hébergé dans /public/audio/ayat-al-kursi/
                  // Autres sourates : CDN Alafasy
                  const cdnAudio = sourate.number === 1000
                    ? `/audio/ayat-al-kursi/002_e${String(num).padStart(2, '0')}.mp3`
                    : sonVerset(sourate.number, num);
                  const covered = coveredBy(num);
                  const isVerseValidated = covered.every((n) => verseProgress.get(`${dbId}-${n}`));
                  const groupLabel = covered.length > 1 ? `Versets ${covered[0]} à ${covered[covered.length - 1]}` : `Verset ${num}`;
                  const coveredData = covered.map((n) => verses.find(v => v.id === n)).filter((v): v is NonNullable<typeof v> => !!v);
                  return (
                    <CadreVerset key={num} titre={groupLabel} valide={isVerseValidated}>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={isVerseValidated}
                        onCheckedChange={() => isVerseValidated ? onVerseToggle(dbId, covered, sourate.number, checkCount) : askValidation(covered.length > 1 ? 'Valider ces versets ?' : 'Valider ce verset ?', `${covered.length > 1 ? `Les ${groupLabel.toLowerCase()}` : `Le verset ${num}`} de la sourate ${sourate.name_french} ${covered.length > 1 ? 'seront marqués comme mémorisés' : 'sera marqué comme mémorisé'}.`, () => onVerseToggle(dbId, covered, sourate.number, checkCount))}
                        className={cn(
                          'h-5 w-5 rounded border-2 mt-1 shrink-0',
                          isVerseValidated ? 'border-green-500 bg-green-500 data-[state=checked]:bg-green-500' : 'border-gold'
                        )}
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        {/* 🎨 10/12 : tajwid en couleurs ; l'image du Mushaf reste le secours (jamais ouvert sans Internet, Ayat al-Kursi) */}
                        {sourate.number !== 1000 && tajwid && covered.every((n) => versetTajwid(tajwid, sourate.number, n))
                          ? covered.map((n) => <TexteTajwid key={n} bulle verset={versetTajwid(tajwid, sourate.number, n)!} numero={n} />)
                          : parts.map((part, i) => (
                            <img key={i} src={part.imageUrl} alt={`Verset ${num}`} className="w-full object-contain" style={{ maxHeight: '80px' }} />
                          ))}
                        {coveredData.map((verseData) => (
                          <PhonetiqueEtSens key={verseData.id} phonetique={verseData.transliteration} sens={verseData.translation_fr} />
                        ))}
                        {covered.length > 1
                          // même son pour 2 versets lus d'un trait → un seul lecteur
                          ? covered.filter((n, i) => i === 0 || sonVerset(sourate.number, n) !== sonVerset(sourate.number, covered[i - 1]))
                              .map((n) => <LecteurVerset key={n} audioUrl={sonVerset(sourate.number, n)} />)
                          : cdnAudio && <LecteurVerset audioUrl={cdnAudio} />}
                        {sourate.number !== 1000 && <NoteLusEnsemble sourate={sourate.number} verset={num} />}
                        {/* 🎙️ 10/12 (Nadia) : s'enregistrer pour CE verset → Corrections › Sourates (carte de l'élève) */}
                        {dbId && !estAdminZones && (
                          <SourateRecitationPanel compact sourateId={dbId} verset={num} sourateName={`${sourate.name_french}`} />
                        )}
                      </div>
                      {isVerseValidated && <Check className="h-4 w-4 text-green-500 shrink-0 mt-1" />}
                    </div>
                    </CadreVerset>
                  );
                })
              ) : versesLoading ? (
                Array.from({ length: Math.min(sourate.verses_count, 6) }).map((_, i) => (
                  <Skeleton key={i} className="h-20 rounded-lg" />
                ))
              ) : (
                // Sourates non couvertes par NPM : texte arabe API + audio CDN
                Array.from({ length: sourate.verses_count }, (_, i) => i + 1).map(verseNum => {
                  const isVerseValidated = verseProgress.get(`${dbId}-${verseNum}`) || false;
                  const verseData = verses.find(v => v.id === verseNum);
                  const cdnAudio = sonVerset(sourate.number, verseNum);
                  return (
                    <CadreVerset key={verseNum} titre={`Verset ${verseNum}`} valide={isVerseValidated}>
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={isVerseValidated}
                        onCheckedChange={() => isVerseValidated ? onVerseToggle(dbId, verseNum, sourate.number, checkCount) : askValidation('Valider ce verset ?', `Le verset ${verseNum} de la sourate ${sourate.name_french} sera marqué comme mémorisé.`, () => onVerseToggle(dbId, verseNum, sourate.number, checkCount))}
                        className={cn(
                          'h-5 w-5 rounded border-2 mt-1 shrink-0',
                          isVerseValidated ? 'border-green-500 bg-green-500 data-[state=checked]:bg-green-500' : 'border-gold'
                        )}
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        {versetTajwid(tajwid, sourate.number, verseNum) ? (
                          <TexteTajwid bulle verset={versetTajwid(tajwid, sourate.number, verseNum)!} numero={verseNum} />
                        ) : (
                          <p className={cn(
                            'font-arabic text-right text-base leading-relaxed',
                            isVerseValidated ? 'text-green-700 dark:text-green-300' : 'text-foreground'
                          )}>
                            {verseData?.text_arabic || `﴿ ${verseNum} ﴾`}
                          </p>
                        )}
                        <PhonetiqueEtSens phonetique={verseData?.transliteration} sens={verseData?.translation_fr} />
                        {cdnAudio && <LecteurVerset audioUrl={cdnAudio} />}
                        <NoteLusEnsemble sourate={sourate.number} verset={verseNum} />
                        {dbId && !estAdminZones && (
                          <SourateRecitationPanel compact sourateId={dbId} verset={verseNum} sourateName={`${sourate.name_french}`} />
                        )}
                      </div>
                      {isVerseValidated && <Check className="h-4 w-4 text-green-500 shrink-0 mt-1" />}
                    </div>
                    </CadreVerset>
                  );
                })
              )}
            </div>
          </div>

          {/* Memorization tips */}
          <div className="bg-muted/50 rounded-xl p-3 text-sm">
            <p className="font-medium text-foreground flex items-center gap-2 mb-1">
              <BookOpen className="h-4 w-4 text-gold" />
              Techniques de mémorisation
            </p>
            <ul className="text-muted-foreground text-xs space-y-1 ml-6">
              <li>• Écouter plusieurs fois</li>
              <li>• Répéter à voix haute</li>
              <li>• Réviser régulièrement</li>
            </ul>
          </div>
        </div>
        <ScrollButtons
          showTop={showTop}
          showBottom={showBottom}
          onScrollTop={scrollToTop}
          onScrollBottom={scrollToBottom}
          position="absolute"
        />
        {validationDialog}
      </DialogContent>
    </Dialog>
  );
};

export default SourateDetailDialog;
