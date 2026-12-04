import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SafeYoutubeEmbed } from '@/components/SafeYoutubeEmbed';
import { QuizVideo } from '@/components/shared/QuizVideo';
import { useAuth } from '@/contexts/AuthContext';

/**
 * ✋ « Compter sur ses doigts » (Nadia, 29/11) : petit bouton sous le chapelet (image de la main), qui ouvre l'image en grand
 * et un bouton « Vidéo » (YouTube Short choisi par Nadia, lu dans `SafeYoutubeEmbed` : aucune sortie vers YouTube).
 * Règle du 22/11 : toute vidéo a son quiz (`QuizVideo`, brouillon préparé par l'enseignante, caché aux élèves tant qu'il
 * n'est pas montré). Image dans public/ = gardée hors ligne ; la vidéo a besoin d'Internet.
 */
const IMAGE = '/images/dhikr/main-compter.jpg';
const VIDEO = 'aW5kbj370UU';

export function BoutonMainDhikr() {
  const { isAdmin } = useAuth();
  const [ouvert, setOuvert] = useState(false);
  const [video, setVideo] = useState(false);
  return (
    <>
      {/* 04/12 (Nadia) : 2 fois plus petite (33 px), à droite du bouton « ×1 ». 01/12 : 1,5 fois plus grand (44 → 66 px, Nadia : « pour qu'elle se voie mieux »). Contour « J » choisi par Nadia (29/11) : carré arrondi, de l'or (plus lumineux, à sa demande) vers le bleu nuit */}
      <button type="button" onClick={() => { setVideo(false); setOuvert(true); }} aria-label="Comment compter le dhikr avec sa main"
        className="h-[33px] w-[33px] shrink-0 rounded-[30%] p-[2px] active:scale-95"
        style={{
          background: 'linear-gradient(135deg, #fffbe0 0%, #ffe36e 18%, #ffc928 38%, #e8a514 52%, #24397a 78%, #0f1d44 100%)',
          boxShadow: '0 0 10px 2px rgba(255, 205, 60, .75), 0 0 0 1px rgba(255, 240, 180, .9) inset, 0 3px 8px rgba(15, 29, 68, .35)',
        }}>
        <img src={IMAGE} alt="" className="h-full w-full rounded-[26%] object-cover" />
      </button>
      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogContent className="max-w-md max-h-[92dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>✋ Compter le dhikr avec sa main</DialogTitle>
            {/* 01/12 (Nadia) : phrase « Chaque phalange compte pour un dhikr. » retirée de l'écran (gardée pour les lecteurs d'écran) */}
            <DialogDescription className="sr-only">Chaque phalange compte pour un dhikr.</DialogDescription>
          </DialogHeader>
          <img src={IMAGE} alt="Une main : chaque phalange porte un numéro pour compter le dhikr" className="w-full rounded-2xl" />
          <button type="button" onClick={() => setVideo((v) => !v)}
            className="w-full rounded-full bg-gradient-to-b from-[#ffc164] to-[#e2861f] py-2.5 font-black text-[#3d1f00] shadow active:scale-[0.98]">
            {video ? '✕ Fermer la vidéo' : '▶ Vidéo'}
          </button>
          {video && (
            <div className="space-y-2">
              <SafeYoutubeEmbed videoId={VIDEO} title="Compter le dhikr sur ses doigts" />
              <p className="text-xs text-muted-foreground">📡 La vidéo a besoin d'Internet.</p>
              <QuizVideo cible="dhikr:main-compter" sujet="Compter le dhikr sur ses doigts" video={VIDEO} isAdmin={isAdmin} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
