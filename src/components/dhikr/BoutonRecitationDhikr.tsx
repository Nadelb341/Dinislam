import { Volume2 } from 'lucide-react';
import { jouerFichier } from '@/lib/voixFabriquees';
import { cn } from '@/lib/utils';

/**
 * 🔊 « Récitation » du dhikr (Nadia, 28/11) : pour les élèves qui ne le connaissent pas. Le dhikr est dit UNE fois ;
 * chaque appui le fait réentendre. Voix choisie par Nadia : Gemini, fabriquée UNE fois et gardée dans l'appli
 * (`public/sons/voix/dhikr/<clé>.m4a`, listés dans `DHIKR_AVEC_VOIX`, gardés hors ligne dès la 1ʳᵉ écoute) ; un dhikr ajouté
 * plus tard sans son fabriqué n'a PAS de bouton (la voix du téléphone, jugée « vraiment mauvaise » par Nadia le 29/11, est retirée).
 * Jamais de voix de synthèse pour un texte du Coran : « Hasbouna-llâhou wa ni'ma-l-wakîl » (3:173) et l'invocation de Yoûnous
 * (21:87) n'ont pas ce bouton (à enregistrer par Nadia ou à prendre chez un récitateur).
 */
// 29/11 : les 17 sons fabriqués avec Gemini (voix « Charon », modèles TTS gratuits ; fonction temporaire supprimée juste après)
export const DHIKR_AVEC_VOIX = new Set<string>(['alhamdulillah', 'allahuakbar', 'apres_priere', 'astaghfirullah', 'bismika', 'bismillah_repas', 'deux_paroles', 'hamdulillah_repas', 'hawqala', 'istighfar_apres_priere', 'juwayriya', 'reveil', 'sayyid_istighfar', 'subhanallah', 'subhanallah_wabihamdihi', 'tahlil_10', 'tahlil_100']);
const TEXTES_DU_CORAN = new Set(['hasbunallah', 'doua_karb']);

export function BoutonRecitationDhikr({ cle, arabe, className }: { cle: string | null | undefined; arabe: string; className?: string }) {
  if (!arabe || !cle || TEXTES_DU_CORAN.has(cle) || !DHIKR_AVEC_VOIX.has(cle)) return null;
  // Hors ligne et jamais écouté : rien à jouer (pas de voix du téléphone, trop mauvaise)
  const ecouter = () => jouerFichier(`/sons/voix/dhikr/${cle}.m4a`, () => {});
  return (
    <button type="button" onClick={ecouter} aria-label="Écouter la récitation de ce dhikr"
      className={cn('inline-flex items-center gap-1.5 rounded-full border-2 border-[#d8b46a] bg-[#fffaf1] px-3 py-1.5 text-sm font-extrabold text-[#6b4200] shadow-sm active:scale-95', className)}>
      <Volume2 className="h-4 w-4" /> Récitation
    </button>
  );
}
