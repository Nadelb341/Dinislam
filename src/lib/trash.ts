import { untypedDb as untypedDbTrash } from "@/lib/untypedDb";
import { supabase } from "@/integrations/supabase/client";
import { brouillonDe, enregistrerBrouillon, lireBrouillons } from "@/lib/devoirsEleve";
import { loadDraft, saveDraft } from "@/hooks/useDraftRecovery";
import { untypedDb } from "@/lib/untypedDb";
import type { Json } from '@/integrations/supabase/types';
import { remettreCompteEnregistre } from "@/lib/comptesEnregistres";

export type TrashItemType =
  | "learning_module" | "module_content" | "prayer_card_content" | "sourate_content" | "alphabet_content"
  | "allah_name" | "allah_name_media" | "invocation" | "invocation_content" | "devoir"
  | "nourania_lesson_content" | "ramadan_day_video" | "ramadan_quiz" | "ramadan_day_activity"
  | "module_card" | "flashcard" | "admin_conversation"
  | "student_group" | "scheduled_notification"
  | "sourate_verset_audio" | "attendance_day" | "registration" | "draft" | "sourate_recitation" | "alphabet_letter_audio" | "admin_task" | "alphabet_line_model" | "admin_task_template" | "school_holiday" | "sourate_admin_unlock" | "coran_progress" | "sourate_story" | "admin_task_attachment" | "coran_note" | "convocation_modele" | "convocation_programmation" | "carnet_message" | "carnet_modele" | "fiche_attente" | "parent_code" | "parent_link" | "absence_justification" | "app_logs" | "connexion_logs" | "notification_history"
  | "devoir_piece_jointe" | "devoir_ligne" | "devoir_modele" | "allah_name_progress" | "cahier_carte" | "nourania_lignes" | "invocation_texte"
  | "alphabet_particularite" | "alphabet_particularite_bloc" | "alphabet_petits_video" | "carte_image" | "zone_contenu" | "hadith_du_jour" | "prayer_card" | "alphabet_mot" | "alphabet_quiz_question" | "alphabet_commentaire" | "petits_fiche" | "petits_quiz" | "histoire_video" | "quiz_video"
  | "coran_vocabulaire" | "coran_vocabulaire_pdf" | "devoir_libre_piece"
  | "besoin_allah" | "besoin_allah_nom" | "allah_name_partie"
  | "dhikr_item" | "dhikr_geste" | "dhikr_question"
  | "compte_enregistre" | "sourate_audio_complet"
  | "invocation_onglet" | "memo_perso" | "evaluation" | "evaluation_vocal";

export interface TrashItem {
  id: string;
  user_id: string;
  item_type: string;
  item_data: Json;
  original_id: string;
  label: string;
  deleted_at: string;
}

const TABLE_BY_TYPE: Record<Exclude<TrashItemType, "draft" | "alphabet_letter_audio" | "alphabet_line_model" | "admin_task_attachment" | "coran_note" | "devoir_piece_jointe" | "devoir_ligne" | "cahier_carte" | "nourania_lignes" | "invocation_texte" | "carte_image" | "coran_vocabulaire_pdf" | "devoir_libre_piece" | "allah_name_partie" | "compte_enregistre" | "sourate_audio_complet" | "evaluation_vocal">, string> = {
  convocation_modele: "convocation_modeles",
  convocation_programmation: "convocation_programmations",
  carnet_message: "carnet_messages",
  carnet_modele: "carnet_modeles",
  fiche_attente: "fiches_attente",
  learning_module: "learning_modules",
  module_content: "module_card_content",
  prayer_card_content: "prayer_card_content",
  sourate_content: "sourate_content",
  // 📌 Mémos perso du post-it (12/12)
  memo_perso: "memos_perso",
  // 🏅 Note pour évaluation (16/12) : part avec toutes ses notes (__children)
  evaluation: "evaluations",
  alphabet_content: "alphabet_content",
  alphabet_particularite: "alphabet_particularites",
  alphabet_particularite_bloc: "alphabet_particularite_blocs",
  alphabet_petits_video: "alphabet_petits_videos",
  zone_contenu: "zones_contenu",
  prayer_card: "prayer_cards",
  alphabet_mot: "alphabet_mots",
  alphabet_quiz_question: "alphabet_quiz_questions",
  alphabet_commentaire: "alphabet_commentaires",
  // 🧸 Accueil du Groupe 0 (2026-11-22)
  petits_fiche: "petits_fiches",
  petits_quiz: "petits_quiz",
  histoire_video: "histoires_videos",
  quiz_video: "quiz_videos",
  // 📖 Coran › Vocabulaire du Coran (2026-11-26) : sous-carte ou partie (+ ses parties et zones gardées avec elle)
  coran_vocabulaire: "coran_vocabulaire",
  // 📿 Carte Dhikr (2026-11-27) : un dhikr, un geste d'une série, une question du quiz, un défi (avec tous ses ajouts)
  dhikr_item: "dhikr_items",
  dhikr_geste: "dhikr_gestes",
  dhikr_question: "dhikr_quiz",
  // 🕊️ Hadith du jour de l'accueil (2026-11-21)
  hadith_du_jour: "hadiths_du_jour",
  allah_name: "allah_names",
  // 🤲 Besoin d'Allah (2026-11-27) : une émotion part avec ses noms (__children), ou un nom seul
  besoin_allah: "besoins_allah",
  besoin_allah_nom: "besoins_allah_noms",
  allah_name_media: "allah_name_media",
  invocation: "invocations",
  // 🤲 Onglet de la carte Invocations (10/12) : part avec ses zones de contenu (__children)
  invocation_onglet: "invocation_onglets",
  invocation_content: "invocation_content",
  devoir: "devoirs",
  nourania_lesson_content: "nourania_lesson_content",
  ramadan_day_video: "ramadan_day_videos",
  ramadan_quiz: "ramadan_quizzes",
  ramadan_day_activity: "ramadan_day_activities",
  module_card: "module_cards",
  flashcard: "module_flashcards",
  admin_conversation: "admin_conversations",
  student_group: "student_groups",
  scheduled_notification: "scheduled_notifications",
  sourate_verset_audio: "sourate_versets_audio",
  attendance_day: "attendance_records",
  registration: "profiles",
  sourate_recitation: "sourate_recitations",
  admin_task: "admin_tasks",
  admin_task_template: "admin_task_templates",
  school_holiday: "school_holidays",
  sourate_admin_unlock: "sourate_admin_unlocks",
  coran_progress: "coran_progress",
  sourate_story: "sourate_stories",
  parent_code: "parent_codes",
  parent_link: "parent_links",
  absence_justification: "absence_justifications",
  // Journaux du Monitoring vidés d'un coup (2026-11-02) : item_data = toutes les lignes, remises telles quelles
  app_logs: "app_logs",
  // 🧹 Historiques de plus de 13 mois rangés chaque nuit par nettoyage_historiques() (2026-11-07, idée 20)
  connexion_logs: "connexion_logs",
  notification_history: "notification_history",
  // 📓 Modèle de devoir (2026-11-04, idée 6)
  devoir_modele: "devoir_modeles",
  // 🌟 Progression des 99 Noms d'un élève remise à zéro (2026-11-04, demande de Nadia) : toutes ses lignes, remises telles quelles
  allah_name_progress: "user_allah_name_progress",
};

export async function moveToTrash(userId: string, type: TrashItemType, originalId: string, label: string, data: unknown) {
  const { error } = await supabase
    .from("trash_items")
    .insert({ user_id: userId, item_type: type, original_id: originalId, label, item_data: data as Json });
  return !error;
}

/** Éléments liés qui disparaîtraient avec l'élément (suppression en cascade) : gardés avec lui dans la corbeille. */
export type TrashChildren = { table: string; rows: Record<string, unknown>[]; relink?: string }[];

/** Lit les lignes liées d'une table (ex. réponses d'un quiz) pour les garder dans la corbeille. */
export async function collectChildren(table: string, column: string, ids: string[], relink?: boolean): Promise<TrashChildren[number]> {
  if (!ids.length) return { table, rows: [] };
  const { data, error } = await untypedDb.from(table).select("*").in(column, ids);
  if (error) throw new Error("Lecture des éléments liés impossible : rien n'a été supprimé");
  return { table, rows: (data || []) as Record<string, unknown>[], ...(relink ? { relink: column } : {}) };
}

/**
 * Règle « ne jamais rien perdre » (2026-10-19) : la copie dans la corbeille est faite AVANT la suppression.
 * Copie impossible → rien n'est supprimé. Suppression impossible → la copie est retirée (pas de doublon).
 */
export async function trashThenDelete(opts: {
  userId: string; type: TrashItemType; id: string; label: string; data: unknown;
  children?: TrashChildren;
  remove: () => PromiseLike<{ error: unknown }>;
}) {
  const children = (opts.children || []).filter((c) => c.rows.length);
  const payload = children.length ? { ...(opts.data as object), __children: children } : opts.data;
  const { data: saved, error } = await supabase.from("trash_items")
    .insert({ user_id: opts.userId, item_type: opts.type, original_id: opts.id, label: opts.label, item_data: payload as Json })
    .select("id").single();
  if (error || !saved) throw new Error("Mise en corbeille impossible : rien n'a été supprimé");
  const { error: delErr } = await opts.remove();
  if (delErr) {
    await supabase.from("trash_items").delete().eq("id", saved.id);
    throw delErr instanceof Error ? delErr : new Error("Suppression impossible");
  }
}

/** ⚠️ 2026-11-07 (audit DETTE) : une lecture ratée (réseau) lève une erreur au lieu d'afficher une corbeille VIDE. */
export async function fetchTrash(userId: string): Promise<TrashItem[]> {
  const { data, error } = await supabase
    .from("trash_items")
    .select("*")
    .eq("user_id", userId)
    .order("deleted_at", { ascending: false });
  if (error) throw new Error("Corbeille illisible pour l'instant (réseau ?)");
  return (data as unknown as TrashItem[]) || [];
}

export async function restoreTrashItem(item: TrashItem): Promise<boolean> {
  // Brouillon : on le remet sur l'appareil, il sera reproposé à la prochaine ouverture de l'appli
  if (item.item_type === "draft") {
    const d = item.item_data as { key?: string; data?: unknown } | null;
    if (!d?.key) return false;
    saveDraft(d.key, d.data);
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 👥 03/12 (Nadia) : compte retiré de « Changer de compte » → on le remet dans la liste de CET appareil
  if (item.item_type === "compte_enregistre") {
    const d = item.item_data as { email?: unknown; nom?: unknown } | null;
    if (!d || typeof d.email !== "string" || !d.email) return false;
    remettreCompteEnregistre({ email: d.email, ...(typeof d.nom === "string" && d.nom ? { nom: d.nom } : {}) });
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 🏅🎙️ 17/12 : message vocal d'une évaluation retiré ou remplacé → on le remet ; celui en place part à son tour dans la corbeille
  if (item.item_type === "evaluation_vocal") {
    const d = item.item_data as { note_id?: string; audio_url?: string } | null;
    if (!d?.note_id || !d.audio_url) return false;
    const { data: n } = await untypedDbTrash.from("evaluation_notes").select("id, audio_url").eq("id", d.note_id).maybeSingle();
    if (!n) return false;
    if (n.audio_url && n.audio_url !== d.audio_url) {
      const ok = await moveToTrash(item.user_id, "evaluation_vocal", n.id, item.label, { note_id: n.id, audio_url: n.audio_url });
      if (!ok) return false;
    }
    const { error } = await untypedDbTrash.from("evaluation_notes").update({ audio_url: d.audio_url }).eq("id", d.note_id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 🎵 03/12 (Nadia) : audio complet d'une sourate retiré → on le remet ; celui en place (s'il y en a un autre) part à son tour dans la corbeille
  if (item.item_type === "sourate_audio_complet") {
    const d = item.item_data as { sourate_id?: string; audio_complet_url?: string; audio_complet_path?: string | null } | null;
    if (!d?.sourate_id || !d.audio_complet_url) return false;
    const { data: sourate } = await supabase.from("sourates").select("id, name_french, audio_complet_url, audio_complet_path").eq("id", d.sourate_id).maybeSingle();
    if (!sourate) return false;
    if (sourate.audio_complet_url && sourate.audio_complet_url !== d.audio_complet_url) {
      const ok = await moveToTrash(item.user_id, "sourate_audio_complet", sourate.id, `Audio complet · ${sourate.name_french || "Sourate"}`,
        { sourate_id: sourate.id, audio_complet_url: sourate.audio_complet_url, audio_complet_path: sourate.audio_complet_path });
      if (!ok) return false;
    }
    const { error } = await supabase.from("sourates").update({ audio_complet_url: d.audio_complet_url, audio_complet_path: d.audio_complet_path ?? null }).eq("id", d.sourate_id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // Audio d'une lettre remplacé : on remet l'ancien, et celui en place part à son tour dans la corbeille
  if (item.item_type === "alphabet_letter_audio") {
    const d = item.item_data as { letter_id?: number; field?: "audio_url" | "audio_vowels_url"; audio_url?: string } | null;
    if (!d?.letter_id || !d.audio_url) return false;
    const field = d.field === "audio_vowels_url" ? "audio_vowels_url" : "audio_url";
    const { data: letter } = await supabase.from("alphabet_letters").select("*").eq("id", d.letter_id).maybeSingle();
    if (!letter) return false;
    const current = letter[field];
    if (current && current !== d.audio_url) {
      const ok = await moveToTrash(item.user_id, "alphabet_letter_audio", String(d.letter_id), item.label, { ...d, audio_url: current });
      if (!ok) return false;
    }
    const { error } = await supabase.from("alphabet_letters").update(field === "audio_vowels_url" ? { audio_vowels_url: d.audio_url } : { audio_url: d.audio_url }).eq("id", d.letter_id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 🖼️ Image d'une carte de l'accueil remplacée ou retirée (2026-11-21) : on la remet, celle en place part à son tour dans la corbeille
  if (item.item_type === "carte_image") {
    const d = item.item_data as { module_id?: string; image_url?: string; image_cadrage?: Json } | null;
    if (!d?.module_id || !d.image_url) return false;
    const { data: carte } = await supabase.from("learning_modules").select("title, image_url").eq("id", d.module_id).maybeSingle();
    if (!carte) return false;
    if (carte.image_url && carte.image_url !== d.image_url) {
      const ok = await moveToTrash(item.user_id, "carte_image", d.module_id, item.label, { module_id: d.module_id, image_url: carte.image_url, image_cadrage: null });
      if (!ok) return false;
    }
    const { error } = await supabase.from("learning_modules").update({ image_url: d.image_url, image_cadrage: d.image_cadrage ?? null } as never).eq("id", d.module_id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // Modèle audio d'une ligne remplacé : on remet l'ancien, celui en place part à son tour dans la corbeille
  if (item.item_type === "alphabet_line_model") {
    const d = item.item_data as { letter_id?: number; line_key?: string; audio_url?: string } | null;
    if (!d?.letter_id || !d.line_key || !d.audio_url) return false;
    const { data: current } = await supabase.from("alphabet_line_models").select("audio_url")
      .eq("letter_id", d.letter_id).eq("line_key", d.line_key).maybeSingle();
    if (current?.audio_url && current.audio_url !== d.audio_url) {
      const ok = await moveToTrash(item.user_id, "alphabet_line_model", item.original_id, item.label, { ...d, audio_url: current.audio_url });
      if (!ok) return false;
    }
    const { error } = await supabase.from("alphabet_line_models")
      .upsert({ letter_id: d.letter_id, line_key: d.line_key, audio_url: d.audio_url, updated_at: new Date().toISOString() }, { onConflict: "letter_id,line_key" });
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // Note d'un marque-page du Coran : remise sur son marque-page (recréé en « À apprendre » s'il a été retiré)
  if (item.item_type === "coran_note") {
    const d = item.item_data as { index?: number; note?: { id: string; text: string; date: string } } | null;
    if (!d?.index || !d.note) return false;
    const { data: row, error: lectureErr } = await supabase.from("coran_progress").select("data").eq("user_id", item.user_id).eq("kind", "lecture").eq("key", "main").maybeSingle();
    if (lectureErr) return false; // jamais écrire « page 1 sans marque-page » par-dessus la vraie lecture
    const lecture = ((row?.data as { index?: number; bookmarks?: { index: number; color: string; label: string; notes?: { id: string }[] }[] } | null) || { index: 1, bookmarks: [] });
    const bms = lecture.bookmarks || [];
    const found = bms.find((b) => b.index === d.index);
    const next = found
      ? bms.map((b) => (b.index === d.index ? { ...b, notes: [...(b.notes || []).filter((n) => n.id !== d.note!.id), d.note!] } : b))
      : [...bms, { index: d.index, color: "or", label: "À apprendre", notes: [d.note] }];
    const { error } = await supabase.from("coran_progress")
      .upsert({ user_id: item.user_id, kind: "lecture", key: "main", data: { ...lecture, bookmarks: next } as unknown as Json, updated_at: new Date().toISOString() }, { onConflict: "user_id,kind,key" });
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 📎 Fichier / consigne audio retiré du formulaire d'un nouveau devoir (2026-11-04) : remis dans le brouillon de L'ÉLÈVE
  // (2026-11-11 : un brouillon par élève, clé « <élève>|<ligne> »)
  if (item.item_type === "devoir_piece_jointe") {
    const d = item.item_data as { key?: string; attachment?: { path: string; name: string; type: string } | null; audio_url?: string | null } | null;
    if (!d?.key || !d.key.includes("|")) return false;
    const [eleveId, ligne] = d.key.split("|");
    const f = brouillonDe(eleveId);
    const pj = { ...f.pj };
    if (d.attachment) pj[ligne] = [...(pj[ligne] || []).filter((x) => x.path !== d.attachment!.path), d.attachment];
    const consignes = { ...f.consignes };
    if (d.audio_url) consignes[ligne] = d.audio_url;
    enregistrerBrouillon(eleveId, lireBrouillons().parEleve[eleveId]?.nom || "Élève", { ...f, pj, consignes });
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 📝 Fichier / consigne audio retiré d'un devoir libre (2026-11-26) : remis sur TOUTES les copies du devoir s'il est
  // déjà donné (`lot`), sinon dans le brouillon du formulaire du groupe (`cle`)
  if (item.item_type === "devoir_libre_piece") {
    const d = item.item_data as { lot?: string | null; cle?: string; attachment?: { path: string; name: string; type: string } | null; audio_url?: string | null } | null;
    if (!d) return false;
    if (d.lot) {
      const { data: copies, error: lErr } = await supabase.from("devoirs").select("id, pieces_jointes").eq("libre_lot", d.lot);
      if (lErr) return false;
      if (copies?.length) {
        for (const c of copies) {
          const pj = Array.isArray(c.pieces_jointes) ? (c.pieces_jointes as { path: string }[]) : [];
          const maj: Record<string, unknown> = {};
          if (d.attachment) maj.pieces_jointes = [...pj.filter((x) => x?.path !== d.attachment!.path), d.attachment];
          if (d.audio_url) maj.consigne_audio_url = d.audio_url;
          const { error } = await supabase.from("devoirs").update(maj as never).eq("id", c.id);
          if (error) return false;
        }
        await supabase.from("trash_items").delete().eq("id", item.id);
        return true;
      }
    }
    if (!d.cle) return false;
    const f = (loadDraft<Record<string, unknown>>(d.cle) ?? {}) as { pj?: { path: string }[]; consigne_audio_url?: string | null } & Record<string, unknown>;
    if (!Object.keys(f).length) return false; // plus de brouillon ni de devoir : rien où le remettre
    saveDraft(d.cle, {
      ...f,
      ...(d.attachment ? { pj: [...(f.pj || []).filter((x) => x.path !== d.attachment!.path), d.attachment] } : {}),
      ...(d.audio_url ? { consigne_audio_url: d.audio_url } : {}),
    });
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 🤲 Texte d'une invocation supprimé par l'enseignante (2026-11-08) : il revient tel quel dans sa carte
  if (item.item_type === "invocation_texte") {
    const d = item.item_data as { invocation_id?: number; bloc?: "principal" | "autre"; valeurs?: Record<string, string | null> } | null;
    if (!d?.invocation_id || !d.bloc || !d.valeurs) return false;
    const v = d.valeurs;
    const maj = d.bloc === "principal"
      ? { content_arabic: v.arabe ?? null, content_prononciation: v.prononciation ?? null, content_french: v.traduction ?? null, content_source: v.source ?? null, texte_principal_masque: false,
          // 🕌 27/11 : le degré revient aussi (seulement pour une copie faite après l'ajout des colonnes)
          ...("degre" in v ? { content_degre: v.degre ?? null, content_degre_divergence: v.divergence ?? null } : {}) }
      : { autre_arabe: v.arabe ?? null, autre_prononciation: v.prononciation ?? null, autre_traduction: v.traduction ?? null, autre_source: v.source ?? null,
          ...("degre" in v ? { autre_degre: v.degre ?? null, autre_degre_divergence: v.divergence ?? null } : {}) };
    const { error } = await supabase.from("invocations").update(maj).eq("id", d.invocation_id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 🌟 Partie vidée d'une fiche des 99 noms (2026-11-27) : l'ancienne version revient telle quelle dans la fiche
  if (item.item_type === "allah_name_partie") {
    const d = item.item_data as { name_id?: number; valeurs?: Record<string, string | boolean | null> } | null;
    if (!d?.name_id || !d.valeurs) return false;
    const permis = Object.fromEntries(Object.entries(d.valeurs).filter(([k]) => /^(fiche_[a-z_]+|name_arabic|name_french|transliteration)$/.test(k)));
    if (!Object.keys(permis).length) return false;
    const { error } = await untypedDb.from("allah_names").update(permis).eq("id", d.name_id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 🗂️ Carte d'un groupe du Cahier de texte supprimée (2026-11-05) : elle réapparaît à sa place
  if (item.item_type === "cahier_carte") {
    const cle = (item.item_data as { cle?: string } | null)?.cle;
    if (!cle) return false;
    const { data: row, error: lectureErr } = await supabase.from("app_appearance").select("value").eq("key", "cartes_cahier").maybeSingle();
    if (lectureErr) return false; // sinon les réglages des cartes (communs à tous les groupes) seraient écrasés
    const v = (row?.value ?? {}) as { ordre?: string[]; cartes?: unknown; supprimees?: string[] };
    const { error } = await supabase.from("app_appearance").upsert({ key: "cartes_cahier", value: { ...v, supprimees: (v.supprimees ?? []).filter((k) => k !== cle) } as unknown as Json, updated_at: new Date().toISOString() });
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // ⚙️ Ligne personnelle d'un groupe retirée (2026-11-04) : remise à la fin des lignes du groupe
  if (item.item_type === "devoir_ligne") {
    const d = item.item_data as { group_id?: string; ligne?: { key: string } } | null;
    if (!d?.group_id || !d.ligne) return false;
    const { data: row, error: lectureErr } = await supabase.from("group_devoir_settings").select("lignes, max_devoirs").eq("group_id", d.group_id).maybeSingle();
    if (lectureErr) return false; // sinon les autres lignes du groupe seraient effacées
    const list = Array.isArray(row?.lignes) ? (row!.lignes as { key: string }[]) : [];
    if (!list.some((l) => l.key === d.ligne!.key)) {
      const { error } = await supabase.from("group_devoir_settings").upsert({ group_id: d.group_id, max_devoirs: row?.max_devoirs ?? null, lignes: [...list, d.ligne] as unknown as Json });
      if (error) return false;
    }
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // Fichier retiré d'une ligne « À FAIRE » : on le remet sur sa ligne (le fichier est resté dans le stockage)
  if (item.item_type === "admin_task_attachment") {
    const d = item.item_data as { task_id?: string; attachment?: { path: string; name: string; type: string } } | null;
    if (!d?.task_id || !d.attachment) return false;
    const { data: task } = await supabase.from("admin_tasks").select("attachments").eq("id", d.task_id).maybeSingle();
    if (!task) return false;
    const list = Array.isArray(task.attachments) ? (task.attachments as { path: string }[]) : [];
    if (!list.some((a) => a.path === d.attachment!.path)) {
      const { error } = await supabase.from("admin_tasks").update({ attachments: [...list, d.attachment] as unknown as Json }).eq("id", d.task_id);
      if (error) return false;
    }
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 📖 PDF d'une carte du Vocabulaire du Coran remplacé (2026-11-26) : on remet l'ancien, celui en place part à son tour dans la corbeille
  if (item.item_type === "coran_vocabulaire_pdf") {
    const d = item.item_data as { id?: string; pdf_url?: string | null } | null;
    if (!d?.id) return false;
    const { data: row, error: lectureErr } = await untypedDb.from("coran_vocabulaire").select("pdf_url").eq("id", d.id).maybeSingle();
    if (lectureErr || !row) return false;
    const actuel = (row as { pdf_url: string | null }).pdf_url;
    if (actuel && actuel !== (d.pdf_url ?? null)) {
      const ok = await moveToTrash(item.user_id, "coran_vocabulaire_pdf", d.id, item.label, { id: d.id, pdf_url: actuel });
      if (!ok) return false;
    }
    const { error } = await untypedDb.from("coran_vocabulaire").update({ pdf_url: d.pdf_url ?? null, updated_at: new Date().toISOString() }).eq("id", d.id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // 🔢 Réglage des lignes d'une leçon Nourania remplacé (2026-11-05) : on remet l'ancien, celui en place part à son tour dans la corbeille
  if (item.item_type === "nourania_lignes") {
    const d = item.item_data as { content_id?: string; lignes?: Json } | null;
    if (!d?.content_id) return false;
    const { data: row } = await supabase.from("nourania_lesson_content").select("lignes").eq("id", d.content_id).maybeSingle();
    if (!row) return false;
    if (row.lignes && JSON.stringify(row.lignes) !== JSON.stringify(d.lignes ?? null)) {
      const ok = await moveToTrash(item.user_id, "nourania_lignes", d.content_id, item.label, { content_id: d.content_id, lignes: row.lignes });
      if (!ok) return false;
    }
    const { error } = await supabase.from("nourania_lesson_content").update({ lignes: d.lignes ?? null }).eq("id", d.content_id);
    if (error) return false;
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  // Séance de présence : on recrée la date (même sans aucune présence notée) puis les présences
  if (item.item_type === "attendance_day") {
    const rows = Array.isArray(item.item_data) ? item.item_data : [];
    const { error: sErr } = await supabase.from("attendance_sessions").upsert({ date: item.original_id }, { onConflict: "date", ignoreDuplicates: true });
    if (sErr) return false;
    if (rows.length) {
      const { error } = await untypedDb.from("attendance_records").insert(rows);
      if (error) return false;
    }
    await supabase.from("trash_items").delete().eq("id", item.id);
    return true;
  }
  const table = TABLE_BY_TYPE[item.item_type as Exclude<TrashItemType, "draft" | "alphabet_letter_audio" | "alphabet_line_model" | "admin_task_attachment" | "coran_note">];
  if (!table) return false;
  const { __children, ...row } = (item.item_data || {}) as { __children?: TrashChildren } & Record<string, unknown>;
  const { error } = await untypedDb.from(table).insert((__children ? row : item.item_data) as Record<string, unknown>);
  if (error) return false;
  // Éléments liés gardés avec lui (réponses, membres, flashcards...) : remis dans l'ordre où ils ont été copiés
  for (const c of __children || []) {
    if (c.relink) {
      const ids = c.rows.map((r) => r.id).filter(Boolean);
      if (ids.length) await untypedDb.from(c.table).update({ [c.relink]: item.original_id }).in("id", ids);
    } else if (c.rows.length) {
      await untypedDb.from(c.table).upsert(c.rows, { ignoreDuplicates: true });
    }
  }
  await supabase.from("trash_items").delete().eq("id", item.id);
  return true;
}

/** Élèves : un élément reste 2 mois dans la corbeille, puis il est vidé automatiquement (fonction trash-maintenance). */
export const STUDENT_TRASH_DAYS = 61;

/** Fichier audio d'une récitation mise à la corbeille (gardé pour pouvoir la restaurer) */
function recitationFilePath(item: TrashItem): string | null {
  if (item.item_type !== "sourate_recitation") return null;
  const url: string = (item.item_data as { audio_url?: string } | null)?.audio_url || "";
  const m = url.match(/\/storage\/v1\/object\/(?:public|sign)\/recitations\/(.+?)(?:\?|$)/);
  return m ? decodeURIComponent(m[1]) : null;
}

async function removeFiles(items: TrashItem[]) {
  const paths = items.map(recitationFilePath).filter((p): p is string => !!p);
  if (paths.length) await supabase.storage.from("recitations").remove(paths);
}

/** Ligne effacée D'ABORD (vérifiée), fichier ensuite : jamais un élément resté dans la corbeille sans son audio. */
export async function permanentlyDeleteTrashItem(id: string): Promise<boolean> {
  const { data, error: lErr } = await supabase.from("trash_items").select("*").eq("id", id).maybeSingle();
  if (lErr) return false;
  const { error } = await supabase.from("trash_items").delete().eq("id", id);
  if (error) return false;
  if (data) await removeFiles([data as unknown as TrashItem]).catch(() => { /* fichier orphelin : sans gêne */ });
  return true;
}

export async function emptyTrash(userId: string) {
  const items = await fetchTrash(userId);
  const { error } = await supabase.from("trash_items").delete().eq("user_id", userId);
  if (error) return false;
  await removeFiles(items).catch(() => { /* fichiers orphelins : sans gêne */ });
  return true;
}
