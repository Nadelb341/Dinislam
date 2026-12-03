/**
 * 📿 Les tuiles de la page d'accueil de la carte Dhikr (Nadia, 03/12), dans l'ordre voulu par Nadia.
 * type : 'jour' = les 4 dhikr enchaînés (33 · 33 · 33 + 1, étapes « après la prière » en base) ; 'item' = un dhikr seul (dhikr_items.cle) ;
 * 'serie' = Dhikr du matin / du soir (5 gestes) ; 'moment' = une liste de dhikr (Pardon, Force), chacun avec son chapelet.
 */
export interface TuileDhikr {
  cle: string; titre: string; emoji: string; couleur: string; compte?: string;
  type: 'jour' | 'item' | 'serie' | 'moment';
  item?: string; serie?: 'matin' | 'soir'; moment?: string;
}

export const TUILES_ACCUEIL_DHIKR: TuileDhikr[] = [
  { cle: 'jour', titre: 'Dhikr du jour', emoji: '📿', type: 'jour', compte: '33 · 33 · 33 + 1', couleur: 'from-amber-100 to-amber-300' },
  { cle: 'astaghfirullah', titre: 'Astaghfirou-llâh', emoji: '🤲', type: 'item', item: 'astaghfirullah', compte: '100 fois', couleur: 'from-sky-100 to-sky-300' },
  { cle: 'matin', titre: 'Dhikr du matin', emoji: '☀️', type: 'serie', serie: 'matin', compte: '5 gestes', couleur: 'from-yellow-100 to-orange-200' },
  { cle: 'soir', titre: 'Dhikr du soir', emoji: '🌙', type: 'serie', serie: 'soir', compte: '5 gestes', couleur: 'from-indigo-100 to-violet-300' },
  { cle: 'wabihamdihi', titre: 'Soubhâna-llâhi wa bihamdihi', emoji: '✨', type: 'item', item: 'subhanallah_wabihamdihi', compte: '100 fois', couleur: 'from-emerald-100 to-emerald-300' },
  { cle: 'hawqala', titre: 'Lâ hawla wa lâ qouwwata illâ billâh', emoji: '💎', type: 'item', item: 'hawqala', compte: '33 fois', couleur: 'from-teal-100 to-cyan-300' },
  { cle: 'tahlil_100', titre: 'Lâ ilâha illa-llâh wahdahou… (100 fois)', emoji: '☝️', type: 'item', item: 'tahlil_100', compte: '100 fois', couleur: 'from-lime-100 to-green-300' },
  { cle: 'tahlil_10', titre: 'Lâ ilâha illa-llâh wahdahou… (10 fois)', emoji: '🔟', type: 'item', item: 'tahlil_10', compte: '10 fois', couleur: 'from-green-100 to-emerald-200' },
  { cle: 'sayyid', titre: 'Sayyid al-istighfâr', emoji: '👑', type: 'item', item: 'sayyid_istighfar', compte: '1 fois', couleur: 'from-rose-100 to-pink-300' },
  { cle: 'deux_paroles', titre: 'Les deux paroles légères', emoji: '⚖️', type: 'item', item: 'deux_paroles', compte: '33 fois', couleur: 'from-purple-100 to-fuchsia-200' },
  { cle: 'pardon', titre: 'Pardon', emoji: '🙏', type: 'moment', moment: 'pardon', couleur: 'from-blue-100 to-blue-300' },
  { cle: 'force', titre: 'Force', emoji: '💪', type: 'moment', moment: 'force', couleur: 'from-orange-100 to-red-200' },
];
