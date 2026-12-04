import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { parisNow, sendPushInternal } from "../_shared/parisTime.ts";
import { datesRetenues } from "../_shared/ramadanDates.ts";

/**
 * ⏰ Tâches automatiques (2026-11-12), toutes les 15 min (pg_cron « dinislam-taches-automatiques ») :
 * 📒 Carnet de liaison
 *  - message programmé : à l'heure choisie, notification aux élèves visés + à leurs parents reliés (une seule fois : notifie_le) ;
 *  - relance : 2 jours après l'envoi, ceux qui n'ont pas touché « J'ai lu » reçoivent un petit rappel (une seule fois : relance_le).
 * ⏳ Gagner du temps (choix de Nadia du 11/11)
 *  - le MARDI à partir de 18 h : « 🤖 Les devoirs de la semaine sont prêts » (pré-remplis élève par élève, à relire puis donner).
 *  - les tâches « À faire » cochées depuis plus de 30 jours → corbeille de Paramètres (règle « coché en bas 1 mois ») ;
 *  Une seule fois par semaine : table taches_auto_journal.
 * 🔄 Le 2 janvier et le 2 juin (dès 9 h) : rappel à l'enseignante « Mise à jour de janvier / juin » (2026-11-26).
 * 📿 Rappels doux de la carte Dhikr (2026-11-27) : matin / soir / avant de dormir, à l'heure de Paris choisie par l'enseignante
 *    (réglage `dhikr_rappels`, ÉTEINT au départ), une fois par jour ; la série déjà faite (dhikr_series_faites) = pas de rappel.
 */
serve(async () => {
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const bilan: Record<string, unknown> = {};
    const maintenant = new Date().toISOString();

    const [{ data: membres }, { data: roles }, { data: liens }, { data: admins }] = await Promise.all([
      supabase.from('student_group_members').select('user_id, group_id'),
      supabase.from('user_roles').select('user_id').eq('role', 'student'),
      supabase.from('parent_links').select('parent_id, child_id'),
      supabase.from('user_roles').select('user_id').eq('role', 'admin'),
    ]);
    const eleves = [...new Set((roles || []).map((r) => r.user_id))];
    const vises = (m: { cible: string; group_ids: string[]; student_ids: string[] }) =>
      m.cible === 'tous' ? eleves
        : m.cible === 'groupes' ? eleves.filter((id) => (membres || []).some((x) => x.user_id === id && m.group_ids.includes(x.group_id)))
        : eleves.filter((id) => m.student_ids.includes(id));
    const avecParents = (ids: string[]) => [...new Set([...ids, ...(liens || []).filter((l) => ids.includes(l.child_id)).map((l) => l.parent_id)])];

    // 📒 Messages programmés arrivés à l'heure
    const { data: aEnvoyer } = await supabase.from('carnet_messages').select('*').is('notifie_le', null).lte('envoyer_le', maintenant);
    let envoyes = 0;
    for (const m of aEnvoyer || []) {
      // On réserve d'abord (deux passages en même temps n'envoient jamais deux fois)
      const { data: ok } = await supabase.from('carnet_messages').update({ notifie_le: maintenant }).eq('id', m.id).is('notifie_le', null).select('id');
      if (!ok?.length) continue;
      const ids = avecParents(vises(m));
      if (ids.length) await sendPushInternal({ userIds: ids, category: 'sched', title: `📒 Carnet de liaison : ${m.emoji} ${m.titre}`, body: (m.texte || '').slice(0, 140) || 'Un nouveau message de ton professeur', data: { url: '/?carnet=1' } }).catch((e) => console.error('carnet push', e));
      envoyes++;
    }
    bilan.carnet_programmes = envoyes;

    // 🔔 Relance au bout de 2 jours
    const ilYa2j = new Date(Date.now() - 2 * 86400000).toISOString();
    const { data: aRelancer } = await supabase.from('carnet_messages').select('*').eq('relance', true).is('relance_le', null).not('notifie_le', 'is', null).lte('envoyer_le', ilYa2j);
    let relances = 0;
    for (const m of aRelancer || []) {
      const { data: ok } = await supabase.from('carnet_messages').update({ relance_le: maintenant }).eq('id', m.id).is('relance_le', null).select('id');
      if (!ok?.length) continue;
      const { data: lects } = await supabase.from('carnet_lectures').select('user_id').eq('message_id', m.id);
      const ontLu = new Set((lects || []).map((l) => l.user_id));
      const pasLu = vises(m).filter((id) => !ontLu.has(id) && !(liens || []).some((l) => l.child_id === id && ontLu.has(l.parent_id)));
      if (pasLu.length) await sendPushInternal({ userIds: avecParents(pasLu), category: 'sched', title: '📒 Un message t\'attend dans le carnet', body: `${m.emoji} ${m.titre} : touche « J'ai lu » quand tu l'as lu 🙂`, data: { url: '/?carnet=1' } }).catch((e) => console.error('carnet relance', e));
      relances += pasLu.length;
    }
    bilan.carnet_relances = relances;

    // 🗂️ Historique du carnet : au bout de 14 mois, le message part dans la corbeille de Paramètres de l'enseignante
    // (copie complète d'abord, jamais d'effacement direct ; la corbeille de l'admin n'est jamais vidée toute seule)
    const il14mois = new Date(Date.now() - 14 * 30.44 * 86400000).toISOString();
    const premierAdmin = (admins || [])[0]?.user_id;
    let ranges = 0;
    if (premierAdmin) {
      const { data: vieux } = await supabase.from('carnet_messages').select('*').eq('epingle', false).lt('envoyer_le', il14mois).limit(50);
      for (const m of vieux || []) {
        const { error: eT } = await supabase.from('trash_items').insert({ user_id: premierAdmin, item_type: 'carnet_message', original_id: m.id, label: `📒 ${m.emoji} ${m.titre} (plus de 14 mois)`, item_data: m });
        if (eT) { console.error('carnet corbeille', eT); continue; }
        const { error: eD } = await supabase.from('carnet_messages').delete().eq('id', m.id);
        if (eD) console.error('carnet effacement', eD); else ranges++;
      }
    }
    bilan.carnet_corbeille_14_mois = ranges;

    // ✅⬇️ Règle commune « coché = en bas 1 mois, puis corbeille » (2026-11-12, appliquée à Dinislam le 2026-11-18) :
    // une tâche « À faire » de l'enseignante cochée depuis plus de 30 jours part dans la corbeille de Paramètres (copie complète,
    // restaurable). Les lignes Nourania et les étapes des devoirs restent : c'est l'historique de l'élève (choix de Nadia).
    const il30jours = new Date(Date.now() - 30 * 86400000).toISOString();
    let tachesRangees = 0;
    if (premierAdmin) {
      const { data: faites } = await supabase.from('admin_tasks').select('*').eq('done', true).lt('done_at', il30jours).limit(50);
      for (const t of faites || []) {
        const { error: eT } = await supabase.from('trash_items').insert({ user_id: t.created_by || premierAdmin, item_type: 'admin_task', original_id: t.id, label: `✅ ${t.title} (cochée il y a plus d'un mois)`, item_data: t });
        if (eT) { console.error('tâche corbeille', eT); continue; }
        const { error: eD } = await supabase.from('admin_tasks').delete().eq('id', t.id);
        if (eD) console.error('tâche effacement', eD); else tachesRangees++;
      }
    }
    bilan.taches_cochees_corbeille = tachesRangees;

    // ⏳ Les rendez-vous du mardi (une fois par semaine)
    const p = parisNow();
    const estMardi = new Date(`${p.day}T12:00:00Z`).getUTCDay() === 2;
    const adminIds = (admins || []).map((a) => a.user_id);
    const uneFois = async (cle: string) => {
      const { error } = await supabase.from('taches_auto_journal').insert({ cle });
      return !error; // déjà fait cette semaine = clé déjà là
    };
    // (« Bilan de la semaine » du mardi 16 h SUPPRIMÉ le 2026-11-18 à la demande de Nadia : seul le bilan avant chaque vacances reste)
    if (estMardi && p.hour >= 18 && adminIds.length && await uneFois(`devoirs-prets-${p.day}`)) {
      await sendPushInternal({ userIds: adminIds, title: '🤖 Les devoirs de la semaine sont prêts', body: 'Pré-remplis pour chaque élève, selon où il en est. Relis, puis donne-les au groupe en 1 appui.', data: { url: '/?open=todo&cahier=1&donnerGroupe=1' } }).catch((e) => console.error(e));
      bilan.devoirs_prets = 'proposé';
    }
    // 🎉 Aïd el-Fitr / Aïd el-Adha (Nadia, 2026-11-15) : le matin de l'Aïd (dès 8 h), une notification à tous les élèves, une seule fois.
    // Dates : celles écrites par Nadia (bouclier › Décorations saisons › 🌙 Ramadan), sinon le calcul (même règle que l'appli).
    if (p.hour >= 8) {
      const { data: ap } = await supabase.from('app_appearance').select('value').eq('key', 'saisons').maybeSingle();
      const reglages = (ap?.value ?? {}) as { neutre?: boolean; ramadanDabord?: boolean; ramadan?: { notifAid?: boolean; aidFitr?: boolean; aidAdha?: boolean }; ramadanDates?: Record<string, string> };
      const ram = reglages.ramadan ?? {};
      const d = datesRetenues(reglages.ramadanDates, new Date(`${p.day}T12:00:00`));
      const aid = p.day === d.aidFitr && ram.aidFitr !== false ? 'fitr' : p.day === d.aidAdha && ram.aidAdha !== false ? 'adha' : null;
      if (aid && ram.notifAid !== false && reglages.neutre !== true && await uneFois(`aid-${aid}-${p.day}`)) {
        const { data: roles } = await supabase.from('user_roles').select('user_id').eq('role', 'student');
        const { data: ok } = await supabase.from('profiles').select('user_id').eq('is_approved', true);
        const approuves = new Set((ok || []).map((x) => x.user_id));
        const eleves = (roles || []).map((x) => x.user_id).filter((id) => approuves.has(id));
        if (eleves.length) await sendPushInternal({ userIds: eleves, category: 'act', title: '🎉 Aïd Moubarak Saïd !', body: 'Connecte-toi à l\'application, car Dinislam aussi est en fête !', data: { url: '/' } }).catch((e) => console.error('aid', e));
        bilan.aid = `${aid} : ${eleves.length} élèves`;
      }
    }
    // 🔄 2026-11-26 (Nadia : mises à jour de janvier et de juin, M1) : le 2 janvier et le 2 juin, dès 9 h (heure de Paris),
    // UNE notification à l'enseignante (admin) pour relire la liste « 🔄 À revoir chaque semestre » (bouclier). Anti-doublon : taches_auto_journal.
    const moisJour = p.day.slice(5);
    if ((moisJour === '01-02' || moisJour === '06-02') && p.hour >= 9 && adminIds.length && await uneFois(`revue-semestre-${p.day}`)) {
      const saison = moisJour === '01-02' ? 'janvier' : 'juin';
      await sendPushInternal({ userIds: adminIds, title: `🔄 Mise à jour de ${saison}`,
        body: 'C\'est le moment de relire la liste « À revoir chaque semestre » : vacances, dates du Ramadan, horaires, vidéos, forfaits gratuits…',
        data: { url: '/admin?section=revue-semestre' } }).catch((e) => console.error('revue-semestre', e));
      bilan.revue_semestre = saison;
    }
    // 📿 Rappels doux du Dhikr (Nadia, 27/11, idée 1). Chaque élève peut couper le sien (Paramètres › Notifications).
    {
      const { data: rg } = await supabase.from('reglages_appli').select('valeur').eq('cle', 'dhikr_rappels').maybeSingle();
      const r = (rg?.valeur ?? {}) as { matin?: boolean; soir?: boolean; nuit?: boolean; vendredi?: boolean; heure_matin?: number; heure_soir?: number; heure_nuit?: number; heure_vendredi?: number };
      // 🕌 04/12 (Nadia, carte Joumou'a idée 2) : le vendredi matin seulement
      const vendredi = new Date(`${p.day}T12:00:00Z`).getUTCDay() === 5;
      const rappels = [
        { cle: 'matin', on: r.matin, h: r.heure_matin ?? 8, serie: 'matin', titre: '📿 La série du matin t\'attend', corps: 'Quelques minutes pour bien commencer la journée, in shâ\' Allah 🤍', url: '/module/dhikr?onglet=series&serie=matin' },
        { cle: 'soir', on: r.soir, h: r.heure_soir ?? 18, serie: null, titre: '🌇 Un petit dhikr avant la nuit ?', corps: '33 Soubhâna-llâh, 33 Al-hamdou lillâh, 33 Allâhou akbar : ton chapelet t\'attend.', url: '/module/dhikr?onglet=apres' },
        { cle: 'vendredi', on: r.vendredi && vendredi, h: r.heure_vendredi ?? 9, serie: null, titre: '🕌 C\'est vendredi !', corps: 'N\'oublie pas la sourate Al-Kahf, le ghousl et de prier beaucoup sur le Prophète ﷺ.', url: '/module/dhikr?onglet=tuile&t=vendredi' },
        { cle: 'nuit', on: r.nuit, h: r.heure_nuit ?? 21, serie: 'soir', titre: '🌙 Avant de dormir', corps: 'La série du soir : 5 gestes, et tu dors protégé, in shâ\' Allah.', url: '/module/dhikr?onglet=series&serie=soir' },
      ];
      for (const x of rappels) {
        if (!x.on || p.hour < x.h || p.hour > x.h + 1 || !(await uneFois(`dhikr-${x.cle}-${p.day}`))) continue;
        const { data: ok } = await supabase.from('profiles').select('user_id').eq('is_approved', true);
        const approuves = new Set((ok || []).map((y) => y.user_id));
        let cibles = eleves.filter((id) => approuves.has(id));
        if (x.serie) {
          const { data: faites } = await supabase.from('dhikr_series_faites').select('user_id').eq('serie', x.serie).eq('jour', p.day);
          const deja = new Set((faites || []).map((y) => y.user_id));
          cibles = cibles.filter((id) => !deja.has(id));
        }
        if (cibles.length) await sendPushInternal({ userIds: cibles, category: `dhikr_${x.cle}`, title: x.titre, body: x.corps, data: { url: x.url } }).catch((e) => console.error('dhikr', e));
        bilan[`dhikr_${x.cle}`] = cibles.length;
      }
    }
    return Response.json({ success: true, bilan });
  } catch (e) {
    console.error('taches-automatiques', e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
});
