import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { BookOpen } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useVillePriere } from '@/hooks/useVillePriere';
import { usePrayerTimesCity, getSavedMethod } from '@/hooks/usePrayerTimesCity';
import { useMaintenant, noterDhikr } from '@/hooks/useDhikr';
import { BadgeSource } from '@/components/shared/DegreAuthenticite';
import { QuizVideo } from '@/components/shared/QuizVideo';
import { ZonesContenu } from '@/components/shared/ZonesContenu';
import { heureExaucee, hhmm, hcourt, joursAvantVendredi, momentVendredi, AVANT_PRIERE_MIN, type MomentVendredi } from '@/lib/joumoua';
import { ecrireLocal, lireLocal } from '@/lib/dhikr';
import { cn } from '@/lib/utils';
import { Chapelet, type EtapeChapelet } from './Chapelet';
import { BoutonRecitation, RappelIstiadha } from './BoutonRecitation';
import { TitreDhikr } from './TitreDhikr';
import type { Couleurs } from './Ambiance';

/**
 * 🕌 La tuile « Jour du Vendredi (Joumou'a) » de la carte Dhikr (Nadia, 04/12, https://claude.ai/artifact/P4d7xjo1sXdEoNehbDVmuY) :
 * présentation C = la journée du vendredi heure par heure (le moment présent brille, horaires de la ville de l'élève) ;
 * idées gardées : 2 rappel du vendredi matin, 3 chapelet de la prière sur le Prophète ﷺ (objectif 100, on peut continuer),
 * 4 Al-Kahf → carte Coran, 5 l'heure exaucée (compte à rebours), 6 tuile qui brille le vendredi, 7 quiz (brouillon),
 * 9 Al-Jumu'a 62:9-11 récitée par Al-'Afâsî. Retiré à la demande de Nadia : « Ne pas délaisser la Joumou'a » (peut perturber des enfants).
 * Contenu religieux écrit en dur (relu, sources + degré) ; ✏️ zones libres en bas pour l'enseignante.
 */

type Bloc = { titre: string; texte: string; source: string; degre: 'sahih' | 'hasan' | 'coran'; malikite?: string; divergence?: string };

const CONTENU: Bloc[] = [
  { titre: '⭐ Le meilleur des jours', texte: '« Le meilleur jour sur lequel le soleil se soit levé est le vendredi : ce jour-là Adam a été créé, ce jour-là il est entré au Paradis, ce jour-là il en est sorti, et l\'Heure n\'aura lieu qu\'un vendredi. »', source: 'Mouslim 854', degre: 'sahih' },
  { titre: '📖 L\'ordre d\'Allah : aller à la prière du vendredi', texte: '« Ô vous qui avez cru ! Quand on appelle à la prière du vendredi, accourez à l\'évocation d\'Allah et laissez le commerce. »', source: 'Sourate Al-Jumu\'a 62:9', degre: 'coran' },
  { titre: '🚿 Le grand lavage (ghousl), le siwâk, le parfum', texte: 'Le Prophète ﷺ a demandé le ghousl du vendredi, le siwâk et un peu de parfum si on en a.', source: 'Boukhari 879, 880 ; Mouslim 846', degre: 'sahih', malikite: 'Avis malikite : le ghousl du vendredi est une Sunna très recommandée ; l\'imam Mâlik demande qu\'il soit fait juste avant de partir à la mosquée.' },
  { titre: '🕌 Partir tôt', texte: 'Celui qui part à la première heure, c\'est comme s\'il offrait un chameau ; à la deuxième, une vache ; à la troisième, un bélier ; à la quatrième, une poule ; à la cinquième, un œuf. Quand l\'imam sort, les anges viennent écouter le rappel.', source: 'Boukhari 881 ; Mouslim 850', degre: 'sahih' },
  { titre: '🤫 Le sermon (khoutba) : écouter en silence', texte: '« Si tu dis à ton voisin “Tais-toi !” pendant que l\'imam fait le sermon, tu as parlé pour rien. »', source: 'Boukhari 934 ; Mouslim 851', degre: 'sahih', malikite: 'Avis malikite : celui qui arrive pendant le sermon s\'assoit et écoute, sans faire de prière en entrant.' },
  { titre: '🌿 Le pardon jusqu\'au vendredi suivant', texte: 'Celui qui fait le ghousl, vient à la Joumou\'a, prie ce qui lui est possible, puis écoute en silence jusqu\'à la fin du sermon et prie avec l\'imam : ses péchés entre ce vendredi et le suivant lui sont pardonnés, avec trois jours de plus.', source: 'Mouslim 857', degre: 'sahih' },
  { titre: '🤲 Prier beaucoup sur le Prophète ﷺ', texte: '« Le meilleur de vos jours est le vendredi… Priez beaucoup sur moi ce jour-là, car votre prière m\'est présentée. » Pas de nombre fixé : autant qu\'on veut.', source: 'Abou Dâwoud 1047 ; An-Nasâ\'î 1374 (Al-Albânî)', degre: 'sahih' },
  { titre: '📖 La sourate Al-Kahf', texte: '« Celui qui lit la sourate Al-Kahf le vendredi, une lumière l\'éclaire d\'un vendredi à l\'autre. »', source: 'Al-Hâkim, Al-Bayhaqî (Al-Albânî, Sahîh al-Jâmi\' 6470)', degre: 'sahih', divergence: 'Avis divergents : certains savants y voient une parole d\'Abou Sa\'îd al-Khoudrî.' },
  { titre: '⏳ L\'heure exaucée', texte: 'Il y a le vendredi un moment où le musulman qui prie et demande un bien à Allah, Allah le lui donne.', source: 'Boukhari 935 ; Mouslim 852', degre: 'sahih' },
  { titre: '👧 Pour les filles', texte: 'La prière du vendredi n\'est pas obligatoire pour les femmes (elles prient le Dhohr), mais elles peuvent y assister. Avis des 4 écoles.', source: 'Abou Dâwoud 1067 (Al-Albânî)', degre: 'sahih' },
];

const MOMENTS: { cle: MomentVendredi; emoji: string; nom: string }[] = [
  { cle: 'matin', emoji: '🌅', nom: 'Matin' },
  { cle: 'avant', emoji: '🚿', nom: 'Avant la prière' },
  { cle: 'priere', emoji: '🕌', nom: 'La prière' },
  { cle: 'apres', emoji: '⏳', nom: 'Après le \'Asr' },
];

/** Ce qu'il faut faire à chaque moment (avec la source) */
const A_FAIRE: Record<MomentVendredi, { texte: string; source: string; degre: 'sahih' | 'coran' }[]> = {
  matin: [
    { texte: 'Lis la sourate Al-Kahf (jusqu\'au Maghrib).', source: 'Al-Hâkim, Al-Bayhaqî (Al-Albânî, Sahîh al-Jâmi\' 6470)', degre: 'sahih' },
    { texte: 'Prie beaucoup sur le Prophète ﷺ, toute la journée.', source: 'Abou Dâwoud 1047', degre: 'sahih' },
  ],
  avant: [
    { texte: 'Le ghousl, juste avant de partir (avis malikite), le siwâk, de beaux habits, du parfum (pour les garçons).', source: 'Boukhari 879, 880 ; Mouslim 846', degre: 'sahih' },
    { texte: 'Puis pars tôt à la mosquée.', source: 'Boukhari 881 ; Mouslim 850', degre: 'sahih' },
  ],
  priere: [
    { texte: 'Écoute le sermon en silence, puis prie avec l\'imam.', source: 'Boukhari 934 ; Mouslim 851, 857', degre: 'sahih' },
    { texte: 'Après la prière : « dispersez-vous sur terre… et invoquez beaucoup Allah ».', source: 'Sourate Al-Jumu\'a 62:10', degre: 'coran' },
  ],
  apres: [
    { texte: 'L\'heure exaucée : invoque Allah, demande-Lui du bien.', source: 'Boukhari 935 ; Mouslim 852', degre: 'sahih' },
    { texte: 'Continue la prière sur le Prophète ﷺ et finis Al-Kahf avant le Maghrib.', source: 'Abou Dâwoud 1047', degre: 'sahih' },
  ],
};

const SALAWAT: EtapeChapelet = {
  titre: 'Prière sur le Prophète ﷺ', arabe: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', phonetique: 'Allâhoumma salli \'alâ Mouhammad.',
  sens: 'Ô Allah, prie sur Mouhammad.', nombre: 100, cle: 'salawat_vendredi',
};

/** Al-Jumu'a 62:9-11 (texte : Coran, écriture ʿuthmânî ; sens : d'après Hamidullah), UN VERSET PAR PART de perle (comme Al-Baqara 285-286) */
const AR_62 = [
  'يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِذَا نُودِىَ لِلصَّلَوٰةِ مِن يَوْمِ ٱلْجُمُعَةِ فَٱسْعَوْا۟ إِلَىٰ ذِكْرِ ٱللَّهِ وَذَرُوا۟ ٱلْبَيْعَ ۚ ذَٰلِكُمْ خَيْرٌۭ لَّكُمْ إِن كُنتُمْ تَعْلَمُونَ ﴿٩﴾',
  'فَإِذَا قُضِيَتِ ٱلصَّلَوٰةُ فَٱنتَشِرُوا۟ فِى ٱلْأَرْضِ وَٱبْتَغُوا۟ مِن فَضْلِ ٱللَّهِ وَٱذْكُرُوا۟ ٱللَّهَ كَثِيرًۭا لَّعَلَّكُمْ تُفْلِحُونَ ﴿١٠﴾',
  'وَإِذَا رَأَوْا۟ تِجَٰرَةً أَوْ لَهْوًا ٱنفَضُّوٓا۟ إِلَيْهَا وَتَرَكُوكَ قَآئِمًۭا ۚ قُلْ مَا عِندَ ٱللَّهِ خَيْرٌۭ مِّنَ ٱللَّهْوِ وَمِنَ ٱلتِّجَٰرَةِ ۚ وَٱللَّهُ خَيْرُ ٱلرَّٰزِقِينَ ﴿١١﴾',
];
const PH_62 = [
  'Yâ ayyouha-lladhîna âmanoû idhâ noûdiya li-s-salâti min yawmi-l-joumou\'ati fa-s\'aw ilâ dhikri-llâhi wa dharou-l-bay\'. Dhâlikoum khayroul-lakoum in kountoum ta\'lamoûn.',
  'Fa-idhâ qoudiyati-s-salâtou fa-ntachiroû fi-l-ardi wa-btaghoû min fadli-llâhi wa-dhkourou-llâha kathîran la\'allakoum touflihoûn.',
  'Wa idhâ ra-aw tijâratan aw lahwani-nfaddoû ilayhâ wa tarakoûka qâ-imâ. Qoul mâ \'inda-llâhi khayroum-mina-l-lahwi wa mina-t-tijârah. Wa-llâhou khayrou-r-râziqîn.',
];
const FR_62 = [
  'Ô vous qui avez cru ! Quand on appelle à la prière du jour du vendredi, accourez à l\'évocation d\'Allah et laissez le commerce. Cela est bien meilleur pour vous, si vous saviez !',
  'Puis quand la prière est achevée, dispersez-vous sur terre, recherchez la grâce d\'Allah et évoquez beaucoup Allah afin que vous réussissiez.',
  'Quand ils voient un commerce ou un divertissement, ils s\'y précipitent et te laissent debout. Dis : « Ce qui est auprès d\'Allah est bien meilleur que le divertissement et le commerce, et Allah est le Meilleur des pourvoyeurs. »',
];
const DUREES_62 = [25_400, 14_900, 27_000];
const JOUMOUA_62: EtapeChapelet[] = [0, 1, 2].map((i) => ({
  titre: `Verset ${9 + i}`, arabe: AR_62[i], phonetique: PH_62[i], sens: FR_62[i], nombre: 1, cle: 'joumoua_62',
  recitation: [`0620${String(9 + i).padStart(2, '0')}`], dureeAuto: DUREES_62[i],
}));

const cleTotal = (uid: string | undefined, d: Date) => `dinislam_salawat_${uid ?? 'anonyme'}_${d.toISOString().slice(0, 10)}`;

export function Joumoua({ ambiance, isAdmin }: { ambiance: Couleurs; isAdmin: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const maintenant = useMaintenant();
  const { ville } = useVillePriere();
  const { prayerTimes } = usePrayerTimesCity(ville, getSavedMethod());
  const horaires = prayerTimes ? { fajr: prayerTimes.fajrDate, dhuhr: prayerTimes.dhuhrDate, asr: prayerTimes.asrDate, maghrib: prayerTimes.maghribDate } : null;
  const present = momentVendredi(maintenant, horaires);
  const [choisi, setChoisi] = useState<MomentVendredi | null>(null);
  const vu: MomentVendredi = choisi ?? present ?? 'matin';
  const exaucee = heureExaucee(maintenant, horaires?.maghrib ?? null);
  const jours = joursAvantVendredi(maintenant);

  // 🤲 Total de prières sur le Prophète ﷺ aujourd'hui (gardé sur l'appareil)
  const [total, setTotal] = useState<number>(() => lireLocal<number>(cleTotal(user?.id, new Date())) ?? 0);
  const ajouter = (n: number) => {
    const t = (lireLocal<number>(cleTotal(user?.id, new Date())) ?? 0) + n;
    ecrireLocal(cleTotal(user?.id, new Date()), t); setTotal(t);
    void noterDhikr(user?.id, { moment: 'libre', nombre: n, dhikr: { cle: 'salawat_vendredi', titre: 'Prière sur le Prophète ﷺ' } });
  };

  const plage = (m: MomentVendredi) => {
    if (!horaires) return '';
    const avant = new Date(horaires.dhuhr.getTime() - AVANT_PRIERE_MIN * 60_000);
    if (m === 'matin') return `${hcourt(horaires.fajr)}–${hcourt(avant)}`;
    if (m === 'avant') return `${hcourt(avant)}–${hcourt(horaires.dhuhr)}`;
    if (m === 'priere') return `${hcourt(horaires.dhuhr)}–${hcourt(horaires.asr)}`;
    return `${hcourt(horaires.asr)}–${hcourt(horaires.maghrib)}`;
  };
  const carte = 'rounded-3xl border-2 border-[#ecd6aa] bg-[#fff8ec]/95 p-3 text-[#2b1630] shadow-sm space-y-2';
  const etapesSalawat = useMemo(() => [SALAWAT], []);
  const etapesJoumoua = JOUMOUA_62;

  return (
    <div className="space-y-4">
      {/* 🕰️ La frise du vendredi */}
      <section className={carte} aria-label="La journée du vendredi">
        <p className="text-center text-sm font-extrabold">
          {present ? '✨ C\'est vendredi ! Voici ce que tu peux faire maintenant :' : jours === 0 ? '🕌 C\'est vendredi ! Touche un moment de la journée :' : `📅 Prochain vendredi : ${jours === 1 ? 'demain' : `dans ${jours} jours`}. Prépare-toi :`}
        </p>
        <div className="grid grid-cols-4 gap-1">
          {MOMENTS.map((m) => (
            <button key={m.cle} type="button" onClick={() => setChoisi(m.cle)} aria-pressed={vu === m.cle}
              className={cn('min-w-0 rounded-2xl border-2 px-0.5 py-1.5 text-center leading-tight transition active:scale-95',
                present === m.cle ? 'dhk-clignote border-[#e3b341]' : vu === m.cle ? 'border-[#e3b341] bg-[#fdebc2]' : 'border-[#ecd6aa] bg-white/80')}>
              <span className="block text-xl" aria-hidden>{m.emoji}</span>
              <span className="block text-[11px] sm:text-sm font-black [hyphens:none]">{m.nom}</span>
              {horaires && <span className="block text-[9px] sm:text-[11px] font-bold opacity-75 tabular-nums whitespace-pre-line">{plage(m.cle).replace('–', '\n')}</span>}
            </button>
          ))}
        </div>
        <ul className="space-y-1.5">
          {A_FAIRE[vu].map((a) => (
            <li key={a.texte} className="rounded-2xl border border-[#e3cfa6] bg-[#f6ecd9] px-3 py-2 text-sm font-bold space-y-1">
              <p className="[overflow-wrap:anywhere]">{present === vu ? '👉 ' : '• '}{a.texte}</p>
              <BadgeSource source={a.source} degre={a.degre} />
            </li>
          ))}
        </ul>
        {/* ⏳ L'heure exaucée (idée 5) */}
        <div className={cn('rounded-2xl border-2 px-3 py-2 text-sm space-y-1', exaucee?.resteMin ? 'dhk-clignote border-[#e3b341]' : 'border-[#ecd6aa] bg-white/80')}>
          <p className="font-black">⏳ L'heure exaucée</p>
          {exaucee?.resteMin
            ? <p className="font-extrabold">C'est maintenant ! Encore {exaucee.resteMin} min avant le Maghrib : invoque Allah 🤲</p>
            : exaucee && <p className="font-bold">Avis le plus connu : la dernière heure avant le Maghrib, de {hhmm(exaucee.debut)} à {hhmm(exaucee.fin)} ({ville.label}).</p>}
          <p className="text-xs font-semibold">⚖️ 2 avis : entre le moment où l'imam s'assoit et la fin de la prière (Mouslim 853) ; ou la dernière heure après le 'Asr (Abou Dâwoud 1048, sahih selon Al-Albânî).</p>
        </div>
      </section>

      {/* 🤲 Le chapelet de la prière sur le Prophète ﷺ (idée 3) */}
      <section className="space-y-2" aria-label="Prière sur le Prophète">
        <TitreDhikr niveau={3} arabe="الصَّلَاةُ عَلَى النَّبِيِّ ﷺ">🤲 Prière sur le Prophète ﷺ</TitreDhikr>
        <p className="mx-auto max-w-xl rounded-2xl bg-[#fff8ec]/90 px-3 py-1.5 text-center text-xs sm:text-sm font-bold text-[#2b1630]">
          Le hadith dit « beaucoup », sans nombre fixé : 100 est seulement un objectif. Tu peux continuer autant que tu veux avec « 🔁 Encore un tour ».
          {total > 0 && <span className="block text-[#8a5300]">✨ Aujourd'hui : {total} prière{total > 1 ? 's' : ''} sur le Prophète ﷺ</span>}
        </p>
        <Chapelet etapes={etapesSalawat} ambiance={ambiance} onFini={ajouter}
          merite="« Celui qui prie sur moi une fois, Allah prie sur lui dix fois. » Et le vendredi : « Priez beaucoup sur moi ce jour-là, car votre prière m'est présentée. »"
          source="Mouslim 408 ; Abou Dâwoud 1047" degre="sahih" />
      </section>

      {/* 📖 Al-Kahf (idée 4) */}
      <section className={carte} aria-label="Sourate Al-Kahf">
        <TitreDhikr niveau={3} arabe="سُورَةُ الْكَهْفِ">📖 La sourate Al-Kahf</TitreDhikr>
        <p className="text-center text-sm font-bold">« Celui qui lit la sourate Al-Kahf le vendredi, une lumière l'éclaire d'un vendredi à l'autre. »</p>
        <div className="flex justify-center"><BadgeSource source="Al-Hâkim, Al-Bayhaqî (Al-Albânî, Sahîh al-Jâmi' 6470)" degre="sahih" divergence="Certains savants y voient une parole d'Abou Sa'îd al-Khoudrî." /></div>
        <div className="flex justify-center">
          <button type="button" onClick={() => navigate('/coran?item=293')}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-b from-[#f9dc85] to-[#d29a2a] px-4 py-2 text-sm sm:text-base font-black text-[#3d2500] shadow active:scale-95">
            <BookOpen className="h-5 w-5" /> Lire Al-Kahf (carte Coran)
          </button>
        </div>
      </section>

      {/* 📖 Al-Jumu'a 62:9-11, récitée par Al-'Afâsî (idée 9), comme les sourates des séries */}
      <section className="space-y-2" aria-label="Sourate Al-Jumu'a">
        <TitreDhikr niveau={3} arabe="سُورَةُ الْجُمُعَةِ">📖 Sourate Al-Jumu'a (62:9-11)</TitreDhikr>
        <RappelIstiadha />
        <Chapelet etapes={etapesJoumoua} ambiance={ambiance} perles source="Sourate Al-Jumu'a 62:9-11" degre="coran"
          choixDhikr={<BoutonRecitation cle="joumoua_62" rappel={false} />} />
      </section>

      {/* 📚 Ce que disent le Coran et la Sunna */}
      <section className={carte} aria-label="Ce que disent le Coran et la Sunna">
        <h3 className="text-center text-base sm:text-lg font-black">📚 Ce que disent le Coran et la Sunna</h3>
        {CONTENU.map((b) => (
          <details key={b.titre} className="rounded-2xl border border-[#e3cfa6] bg-[#f6ecd9] px-3 py-2">
            <summary className="cursor-pointer text-sm font-black [overflow-wrap:anywhere]">{b.titre}</summary>
            <div className="mt-1.5 space-y-1.5 text-sm font-semibold">
              <p className="[overflow-wrap:anywhere]">{b.texte}</p>
              <BadgeSource source={b.source} degre={b.degre} divergence={b.divergence} />
              {b.malikite && <p className="rounded-xl bg-white/70 px-2 py-1 text-xs font-bold">🕌 {b.malikite}</p>}
              {b.divergence && <p className="text-xs font-bold">⚖️ {b.divergence}</p>}
            </div>
          </details>
        ))}
      </section>

      {/* 🎯 Le quiz du vendredi (idée 7) : brouillon tant que l'enseignante ne le montre pas */}
      <QuizVideo cible="dhikr:joumoua" sujet="Le jour du vendredi (Joumou'a)" isAdmin={isAdmin} titre="🕌 Le quiz du vendredi" />

      {/* ✏️ Zones libres de la tuile (texte, images, vidéos, PDF, audio) */}
      <div className="rounded-3xl text-slate-900">
        <ZonesContenu cible="dhikr:joumoua" isAdmin={isAdmin} libelle="Jour du Vendredi" />
      </div>
    </div>
  );
}
