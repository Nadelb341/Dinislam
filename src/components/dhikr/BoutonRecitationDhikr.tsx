import { Volume2 } from 'lucide-react';
import { jouerFichier } from '@/lib/voixFabriquees';
import { cn } from '@/lib/utils';
import { DHIKR_ITEMS_SECOURS } from '@/data/dhikrContenu';
import { VOIX_GESTE } from '@/lib/gestesSeries';

/**
 * 🔊 « Prononciation » du dhikr (Nadia, 28/11 ; s'appelait « Récitation » jusqu'au 01/12) : pour les élèves qui ne le connaissent pas. Le dhikr est dit UNE fois ;
 * chaque appui le fait réentendre. Voix choisie par Nadia : Gemini, fabriquée UNE fois et gardée dans l'appli
 * (`public/sons/voix/dhikr/<clé>.m4a`, listés dans `DHIKR_AVEC_VOIX`, gardés hors ligne dès la 1ʳᵉ écoute) ; un dhikr ajouté
 * plus tard sans son fabriqué n'a PAS de bouton (la voix du téléphone, jugée « vraiment mauvaise » par Nadia le 29/11, est retirée).
 * Jamais de voix de synthèse pour un texte du Coran : « Hasbouna-llâhou wa ni'ma-l-wakîl » (3:173) et l'invocation de Yoûnous
 * (21:87) n'ont pas ce bouton (à enregistrer par Nadia ou à prendre chez un récitateur).
 */
// 29/11 : 17 sons fabriqués avec Gemini ; 02/12 : + bismillah_ladhi, radi, cote_droit ; 10/12 : + salawat_vendredi (prière sur le Prophète ﷺ, carte Vendredi) (même voix, accord de Nadia) (voix « Charon », modèles TTS gratuits ; fonction temporaire supprimée juste après)
export const DHIKR_AVEC_VOIX = new Set<string>(['salawat_vendredi', 'bismillah_ladhi', 'radi', 'cote_droit', 'alhamdulillah', 'allahuakbar', 'apres_priere', 'astaghfirullah', 'bismika', 'bismillah_repas', 'deux_paroles', 'hamdulillah_repas', 'hawqala', 'istighfar_apres_priere', 'juwayriya', 'reveil', 'sayyid_istighfar', 'subhanallah', 'subhanallah_wabihamdihi', 'tahlil_10', 'tahlil_100']);
const TEXTES_DU_CORAN = new Set(['hasbunallah', 'doua_karb']);

/** Arabe sans voyelles ni ponctuation (pour reconnaître un dhikr quel que soit l'endroit d'où il vient) */
const nu = (t: string) => t.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[^\u0621-\u064A]+/g, ' ').trim();
/** arabe → clé du son (le 1er dhikr de la liste qui a ce texte et un son) */
const PAR_ARABE = new Map<string, string>();
for (const it of DHIKR_ITEMS_SECOURS) {
  if (it.cle && it.arabe && DHIKR_AVEC_VOIX.has(it.cle) && !PAR_ARABE.has(nu(it.arabe))) PAR_ARABE.set(nu(it.arabe), it.cle);
}

/**
 * 🐛 01/12 (Nadia : « pourquoi je n'ai plus Récitation dans la carte Dhikr ? ») : les étapes des SÉRIES et du tasbih
 * « Après la prière » viennent de la base SANS clé → le bouton ne s'affichait pas. Maintenant le dhikr est aussi
 * reconnu par son texte arabe : Soubhâna-llâh, Al-hamdou lillâh, Allâhou akbar, Lâ ilâha illa-llâh… ont leur Récitation partout.
 */
export function cleVoixDhikr(cle: string | null | undefined, arabe: string): string | null {
  if (cle && TEXTES_DU_CORAN.has(cle)) return null;
  if (cle && DHIKR_AVEC_VOIX.has(cle)) return cle;
  // 01/12 : les gestes des séries du matin / du soir qui ont leur propre son (texte coupé « … » dans le chapelet)
  if (cle && VOIX_GESTE[cle] && DHIKR_AVEC_VOIX.has(VOIX_GESTE[cle])) return VOIX_GESTE[cle];
  const k = arabe ? PAR_ARABE.get(nu(arabe)) ?? null : null;
  return k && !TEXTES_DU_CORAN.has(k) ? k : null;
}

export function BoutonRecitationDhikr({ cle: cleDonnee, arabe, className }: { cle: string | null | undefined; arabe: string; className?: string }) {
  const cle = cleVoixDhikr(cleDonnee, arabe);
  if (!arabe || !cle) return null;
  // Hors ligne et jamais écouté : rien à jouer (pas de voix du téléphone, trop mauvaise)
  const ecouter = () => jouerFichier(`/sons/voix/dhikr/${cle}.m4a`, () => {});
  return (
    <button type="button" onClick={ecouter} aria-label="Écouter la prononciation de ce dhikr"
      className={cn('inline-flex items-center gap-1.5 rounded-full border-2 border-[#d8b46a] bg-[#fffaf1] px-3 py-1.5 text-sm font-extrabold text-[#6b4200] shadow-sm active:scale-95', className)}>
      <Volume2 className="h-4 w-4" /> Prononciation
    </button>
  );
}
