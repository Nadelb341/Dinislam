import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { noterDhikr, useDhikrGestes, useDhikrItems } from '@/hooks/useDhikr';
import { COULEURS_DHIKR, StylesDhikr } from './Ambiance';
import { Chapelet } from './Chapelet';
import { TitreDhikr } from './TitreDhikr';
import { TexteDhikr } from './Series';
import { MessageApresPriere, messageApresAMontrer } from './MessageApresPriere';
import { CHAMPS_GESTE, EditeurFiche } from './EditeurDhikr';
import { PastilleSource } from '@/components/shared/DegreAuthenticite';
import type { DhikrGeste } from '@/data/dhikrContenu';

/**
 * 🕌 « Après la prière » : le tasbih d'après la prière (33 · 33 · 33 + Lâ ilâha illa-llâh) et l'istighfâr juste après le salâm.
 * 02/12 (Nadia) : déplacé de la carte Dhikr (ancien onglet) vers la carte Prière, partie « Modules de prière »
 * (lien direct : /priere?apres=1 ; l'ancien lien /module/dhikr?onglet=apres y renvoie).
 * Contenu inchangé : étapes en base (dhikr_gestes, série apres_priere), ✏️ pour l'enseignante.
 */
export function ApresLaPriere() {
  const { user, isAdmin } = useAuth();
  const { gestes } = useDhikrGestes();
  const { items } = useDhikrItems();
  const apres = gestes.find((g) => g.serie === 'apres_priere' && g.genre === 'geste' && g.visible && g.compteur?.length);
  const intro = gestes.find((g) => g.serie === 'apres_priere' && g.genre === 'intro');
  const istighfar = items.find((i) => i.cle === 'istighfar_apres_priere' && i.visible);
  const [edition, setEdition] = useState<DhikrGeste | null>(null);
  // Message éphémère : les 2 premières fois sur l'appareil, puis plus jamais
  const [message, setMessage] = useState(false);
  const vu = useRef(false);
  useEffect(() => { if (vu.current) return; vu.current = true; if (messageApresAMontrer()) setMessage(true); }, []);
  const fermerMessage = useCallback(() => setMessage(false), []);
  const ambiance = COULEURS_DHIKR;

  return (
    <div className="space-y-2 text-[#2b1630]">
      <StylesDhikr />
      {/* 04/12 (Nadia) : même titre que la carte Dhikr (cartouche crème + arabe doré au-dessus), consigne dessous */}
      <TitreDhikr arabe="التَّسْبِيحُ بَعْدَ الصَّلَاةِ">{intro?.titre ?? 'Après la prière'}</TitreDhikr>
      {intro?.consigne && <p className="text-center text-sm font-semibold">{intro.consigne}</p>}
      {apres ? (
        <Chapelet key={apres.id} etapes={apres.compteur!} merite={apres.merite} source={apres.source} degre={apres.degre} divergence={apres.degre_divergence} ambiance={ambiance}
          onFini={(n) => void noterDhikr(user?.id, { moment: 'apres_priere', nombre: n, journee: 'quotidien:apres_priere', dhikr: { cle: 'apres_priere', titre: 'Après la prière' } })} />
      ) : <p className="font-bold">🛠️ En cours de mise à jour</p>}
      {isAdmin && apres && <button type="button" onClick={() => setEdition(apres)} className="text-sm font-bold underline">✏️ Modifier les étapes</button>}
      {/* 📜 11/12 (Nadia : image #472 « écris-la en texte ») : le hadith en entier, corrigé — Sahih (pas « Hasan Sahih »),
          source écrite (Mouslim 597), « après chaque prière », « Dis » (pas « Il faut dire » : ce n'est pas une obligation) */}
      <div className="rounded-2xl border border-[#ecd6aa] bg-[#fff8ec]/90 p-3 text-sm leading-relaxed">
        <p className="text-center font-extrabold">📜 Dis après chaque prière</p>
        <ul className="mt-1 space-y-0.5 text-center font-semibold">
          <li>33 fois <b>Soubhâna-llâh</b></li>
          <li>33 fois <b>Al-hamdou lillâh</b></li>
          <li>33 fois <b>Allâhou akbar</b></li>
          <li>puis 1 fois, pour faire 100 : <b>Lâ ilâha illa-llâhou wahdahou lâ charîka lah, lahou-l-moulkou wa lahou-l-hamdou wa houwa &lsquo;alâ koulli chay&rsquo;in qadîr</b></li>
        </ul>
        <p className="mt-2 [overflow-wrap:anywhere]">Le Prophète ﷺ a dit : « Celui qui fait cela après chaque prière, ses péchés lui sont pardonnés, même s&rsquo;ils étaient aussi nombreux que l&rsquo;écume de la mer. »</p>
        <p className="mt-1 text-xs text-center">Rapporté par Abou Hourayra — <b>Mouslim 597</b> <PastilleSource source="Mouslim 597" degre="sahih" compact /></p>
      </div>
      {istighfar && (
        <details className="rounded-2xl border border-[#ecd6aa] bg-[#fff8ec]/90 p-2"><summary className="cursor-pointer text-sm font-bold">🤲 Juste après le salâm</summary>
          <TexteDhikr arabe={istighfar.arabe} phonetique={istighfar.phonetique} sens={istighfar.sens} ambiance={{ ...ambiance, texte: '#13254a' }} />
          <p className="text-xs text-center mt-1">{istighfar.merite} — <b>{istighfar.source}</b> <PastilleSource source={istighfar.source} degre={istighfar.degre} divergence={istighfar.degre_divergence} compact /></p>
        </details>
      )}
      {message && <MessageApresPriere onFermer={fermerMessage} />}
      {edition && (
        <EditeurFiche ouvert titre="Modifier le geste" table="dhikr_gestes" ligne={edition as unknown as Record<string, unknown>} defaut={{}} champs={CHAMPS_GESTE}
          corbeille="dhikr_geste" userId={user?.id ?? null} onFermer={() => setEdition(null)} libelle={(l) => String(l.titre ?? 'Dhikr')} />
      )}
    </div>
  );
}
