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
      <button type="button" onClick={() => { setVideo(false); setOuvert(true); }} aria-label="Comment compter le dhikr avec sa main"
        className="grid h-10 w-10 place-items-center overflow-hidden rounded-full border-2 border-[#d8b46a] bg-white shadow-sm active:scale-95">
        <img src={IMAGE} alt="" className="h-full w-full object-cover" />
      </button>
      <Dialog open={ouvert} onOpenChange={setOuvert}>
        <DialogContent className="max-w-md max-h-[92dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>✋ Compter le dhikr avec sa main</DialogTitle>
            <DialogDescription>Chaque phalange compte pour un dhikr.</DialogDescription>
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
