import { AVANCES_RAPPEL, champsVillePriere, villePriereDeLAppareil } from '@/lib/rappelsPriere';
import { useEffect, useState } from 'react';
import { useRealtimeVersion } from '@/hooks/useRealtimeRefresh';
import { Users, Bell, BookOpen, GraduationCap, MessageCircle, Megaphone, Moon, Shield, Sparkles } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import type { TablesInsert } from '@/integrations/supabase/types';
import { toast } from 'sonner';

/**
 * Carte « Notifications » de Paramètres — piste B choisie par Nadia le 2026-09-30 :
 * une carte de couleur par famille, un interrupteur pour toute la famille, et « Détails »
 * pour allumer / éteindre chaque notification séparément. + « Mode calme » (21 h – 8 h).
 * Chaque changement est enregistré tout de suite (table notification_preferences) ;
 * le filtrage se fait côté serveur dans send-push-notification (champ `category`).
 * ⚠️ Toute NOUVELLE notification automatique doit recevoir une `category` et une ligne ici.
 */

type PrefKey =
  | 'notif_msg' | 'notif_coran' | 'notif_prog_eve' | 'notif_cours_prep' | 'notif_adm_bilan' | 'notif_hw_new' | 'notif_hw_rem' | 'notif_hw_res' | 'notif_rec' | 'notif_lesson'
  | 'notif_eval' | 'notif_par_eval' | 'notif_par_bilan' | 'notif_par_abs' | 'notif_par_dev' | 'notif_par_rap' | 'notif_adm_abs' | 'notif_adm_par'
  | 'notif_act' | 'notif_sched' | 'notif_adm_msg' | 'notif_adm_hw' | 'notif_adm_valid' | 'notif_adm_reg' | 'notif_adm_task' | 'notif_prog_week' | 'notif_adm_recap' | 'notif_adm_crash'
  | 'fajr_reminder' | 'dhuhr_reminder' | 'asr_reminder' | 'maghrib_reminder' | 'isha_reminder' | 'ramadan_activities'
  | 'notif_dhikr_matin' | 'notif_dhikr_soir' | 'notif_dhikr_nuit' | 'notif_dhikr_vendredi';

interface Family {
  id: string;
  title: string;
  icon: typeof Bell;
  /** classes de couleur : fond clair, bordure, texte, pastille */
  soft: string; border: string; ink: string; chip: string;
  adminOnly?: boolean;
  items: { key: PrefKey; label: string; hint?: string }[];
}

const FAMILIES: Family[] = [
  {
    id: 'msg', title: 'Messages', icon: MessageCircle,
    soft: 'bg-blue-50', border: 'border-blue-200', ink: 'text-blue-900', chip: 'bg-blue-600',
    items: [{ key: 'notif_msg', label: 'Messages du professeur', hint: 'Texte ou message audio' }],
  },
  {
    id: 'hw', title: 'Devoirs', icon: BookOpen,
    soft: 'bg-orange-50', border: 'border-orange-200', ink: 'text-orange-900', chip: 'bg-orange-600',
    items: [
      { key: 'notif_hw_new', label: 'Nouveau devoir' },
      { key: 'notif_hw_rem', label: 'Rappel de devoir', hint: 'Chaque jour à 18 h, et la veille de la date limite' },
      { key: 'notif_hw_res', label: 'Devoir corrigé', hint: 'Validé ou à refaire' },
      { key: 'notif_prog_week', label: 'Mon chemin de la semaine 💎', hint: 'Chaque mercredi à 21 h' },
      { key: 'notif_prog_eve', label: 'Rappel la veille du cours 💎', hint: 'Mardi à 18 h, s\'il reste des diamants à faire briller' },
      { key: 'notif_cours_prep', label: 'Mon cours commence dans 2 h 🎒', hint: '2 h avant ton cours, pour cocher « Je suis prêt »' },
    ],
  },
  {
    id: 'prog', title: 'Progression', icon: GraduationCap,
    soft: 'bg-emerald-50', border: 'border-emerald-200', ink: 'text-emerald-900', chip: 'bg-emerald-700',
    items: [
      { key: 'notif_rec', label: 'Résultat de récitation', hint: 'Sourates, Nourania, invocations' },
      { key: 'notif_eval', label: 'Résultat d’évaluation 🏅', hint: 'Ta note et le mot de ta maîtresse' },
      { key: 'notif_lesson', label: "Note de l'enseignante", hint: 'Et nouvelle leçon débloquée' },
      { key: 'notif_coran', label: 'Mon programme de lecture du Coran 📖', hint: 'À 20 h, si la lecture du jour n\'est pas faite' },
    ],
  },
  {
    id: 'ann', title: 'Annonces', icon: Megaphone,
    soft: 'bg-violet-50', border: 'border-violet-200', ink: 'text-violet-900', chip: 'bg-violet-600',
    items: [
      { key: 'notif_act', label: 'Nouvelle activité', hint: 'Une nouvelle carte s\'ouvre pour toi' },
      { key: 'notif_sched', label: 'Annonces programmées', hint: "Messages prévus par l'enseignante" },
    ],
  },
  {
    id: 'par', title: 'Espace parents', icon: Users,
    soft: 'bg-fuchsia-50', border: 'border-fuchsia-200', ink: 'text-fuchsia-900', chip: 'bg-fuchsia-700',
    items: [
      { key: 'notif_par_bilan', label: 'Nouveau bilan du trimestre 📊', hint: 'Avant chaque vacances scolaires' },
      { key: 'notif_par_abs', label: 'Enfant absent au cours ⚠️', hint: "15 min après le début du cours, si l'absence n'a pas été signalée" },
      { key: 'notif_par_eval', label: 'Résultat d’évaluation de mon enfant 🏅', hint: 'Dès que la note est publiée' },
      { key: 'notif_par_dev', label: 'Nouveaux devoirs de mon enfant 📓', hint: 'Avec son prénom, à part de tes propres devoirs' },
      { key: 'notif_par_rap', label: 'Rappel la veille 👪', hint: "À 18 h, si un devoir de ton enfant n'est pas encore fait" },
    ],
  },
  {
    id: 'pri', title: 'Prière et Ramadan', icon: Moon,
    soft: 'bg-teal-50', border: 'border-teal-200', ink: 'text-teal-900', chip: 'bg-teal-700',
    items: [
      { key: 'fajr_reminder', label: 'Rappel Fajr' },
      { key: 'dhuhr_reminder', label: 'Rappel Dohr' },
      { key: 'asr_reminder', label: 'Rappel Asr' },
      { key: 'maghrib_reminder', label: 'Rappel Maghrib' },
      { key: 'isha_reminder', label: 'Rappel Icha' },
      { key: 'ramadan_activities', label: 'Activités du Ramadan', hint: 'Pendant le mois de Ramadan' },
    ],
  },
  {
    // 📿 Carte Dhikr (2026-11-27, idée 1) : rappels doux. L'enseignante les allume pour tous dans la carte Dhikr › ⚙️ Réglages ;
    // ici, chacun peut les couper pour lui seul (catégories dhikr_matin / dhikr_soir / dhikr_nuit de send-push-notification).
    id: 'dhikr', title: 'Dhikr', icon: Sparkles,
    soft: 'bg-amber-50', border: 'border-amber-200', ink: 'text-amber-900', chip: 'bg-amber-600',
    items: [
      { key: 'notif_dhikr_matin', label: 'Rappel du matin 📿', hint: 'La série du matin, si elle n\'est pas faite' },
      { key: 'notif_dhikr_soir', label: 'Rappel du soir 🌇', hint: 'Un petit dhikr avant la nuit' },
      { key: 'notif_dhikr_nuit', label: 'Avant de dormir 🌙', hint: 'La série du soir, si elle n\'est pas faite' },
      { key: 'notif_dhikr_vendredi', label: 'Le vendredi matin 🕌', hint: 'Al-Kahf, le ghousl, la prière sur le Prophète ﷺ' },
    ],
  },
  {
    id: 'adm', title: 'Espace enseignante', icon: Shield, adminOnly: true,
    soft: 'bg-amber-50', border: 'border-amber-200', ink: 'text-amber-900', chip: 'bg-amber-600',
    items: [
      { key: 'notif_adm_msg', label: "Nouveau message d'un élève" },
      { key: 'notif_adm_hw', label: 'Devoir rendu' },
      { key: 'notif_adm_valid', label: 'Demande de validation' },
      { key: 'notif_adm_reg', label: 'Nouvelle inscription' },
      { key: 'notif_adm_task', label: 'Rappel d\'une ligne du « Cahier de texte »' },
      { key: 'notif_adm_bilan', label: 'Bilans à envoyer avant les vacances 📊', hint: '7 jours puis 3 jours avant chaque vacances, à 10 h' },
      { key: 'notif_adm_abs', label: 'Absence signalée par des parents 🙋' },
      { key: 'notif_adm_par', label: "Un parent s'est relié à ses enfants 👨‍👩‍👧" },
      { key: 'notif_adm_recap', label: 'Récap du lundi 💎', hint: 'Qui a fait briller ses diamants la semaine passée' },
      { key: 'notif_adm_crash', label: 'Plantage chez un élève 😿', hint: 'Revient toutes les heures tant que ce n\'est pas résolu (réglable dans Monitoring)' },
    ],
  },
];

const PRAYER_KEYS: PrefKey[] = ['fajr_reminder', 'dhuhr_reminder', 'asr_reminder', 'maghrib_reminder', 'isha_reminder'];

type Prefs = Partial<Record<PrefKey | 'quiet_mode' | 'notif_silent', boolean>> & { quiet_start?: number; quiet_end?: number; priere_avance?: number; priere_ville?: string | null };

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const hourLabel = (h: number) => `${h} h`;

/** student = Paramètres (tout le monde) ; teacher = bouclier › Notifs (alertes de l'enseignante) ;
 *  priere = Paramètres de l'enseignante : seulement « Prière et Ramadan » (l'admin est aussi une utilisatrice, 2026-11-09) */
const NotificationFamilies = ({ variant = 'student' }: { variant?: 'student' | 'teacher' | 'priere' }) => {
  const { user, isAdmin } = useAuth();
  const [prefs, setPrefs] = useState<Prefs>({});
  // Carte « Mes rappels de prière » : dépliée d'office (demande de Nadia, 2026-11-09)
  const [open, setOpen] = useState<Record<string, boolean>>(variant === 'priere' ? { pri: true } : {});
  // 🔄 En direct : réglage changé sur un autre appareil (interrupteurs enregistrés tout de suite, pas de saisie à perdre)
  const prefsVersion = useRealtimeVersion(['notification_preferences'], !!user);

  useEffect(() => {
    if (!user) return;
    supabase.from('notification_preferences').select('*').eq('user_id', user.id).maybeSingle()
      .then(({ data }: { data: Prefs | null }) => { if (data) setPrefs(data); });
  }, [user, prefsVersion]);

  // Absent = activé (tout est activé par défaut), sauf le mode calme et les rappels de prière :
  // ceux-ci sont ÉTEINTS au départ (choix de Nadia du 2026-11-09), comme en base — l'écran ne doit jamais dire « allumé » à tort
  const isOn = (k: PrefKey) => (PRAYER_KEYS.includes(k) ? prefs[k] === true : prefs[k] !== false);

  const save = async (changes: Prefs) => {
    if (!user) return;
    const next = { ...prefs, ...changes };
    setPrefs(next);
    const row: TablesInsert<'notification_preferences'> = { user_id: user.id, ...changes };
    // Rappels de prière envoyés par le serveur (2026-11-09) : il lui faut la ville et la méthode de cet appareil
    if (PRAYER_KEYS.some(k => k in changes)) {
      row.prayer_reminders = PRAYER_KEYS.some(k => next[k] === true);
      Object.assign(row, champsVillePriere());
    }
    const ecrire = () => supabase.from('notification_preferences').upsert(row, { onConflict: 'user_id' });
    let { error } = await ecrire();
    // Connexion expirée (page restée ouverte longtemps) : on la renouvelle et on réessaie une fois, sans rien demander
    if (error && (error.code === 'PGRST301' || error.code === 'PGRST303' || /jwt|token/i.test(error.message))) {
      await supabase.auth.refreshSession().catch(() => {});
      ({ error } = await ecrire());
    }
    if (error) {
      setPrefs(prefs);
      // Erreur exacte gardée dans le Monitoring (2026-11-09 : « Réglage non enregistré » chez Nadia, cause invisible)
      supabase.from('app_logs').insert({ user_id: user.id, level: 'error', action: 'Réglage de notification non enregistré',
        details: { code: error.code, message: error.message, details: error.details, hint: error.hint, cles: Object.keys(changes) } }).then(() => {}, () => {});
      toast.error(`Réglage non enregistré, réessaie (${error.code || error.message})`);
    }
  };

  const families = FAMILIES.filter(f => (variant === 'teacher' ? f.adminOnly && isAdmin : variant === 'priere' ? f.id === 'pri' : !f.adminOnly));

  return (
    <div className="space-y-3">
      {families.map(f => {
        const Icon = f.icon;
        const onCount = f.items.filter(it => isOn(it.key)).length;
        const anyOn = onCount > 0;
        const expanded = !!open[f.id];
        const summary = onCount === f.items.length ? 'Tout est activé' : onCount === 0 ? 'Tout est coupé' : `${onCount} sur ${f.items.length} activées`;
        return (
          <div key={f.id} className={`rounded-2xl border-2 ${f.border} bg-background overflow-hidden`}>
            <div className={`flex items-center gap-3 p-3 ${f.soft}`}>
              <div className={`h-10 w-10 shrink-0 rounded-xl ${f.chip} flex items-center justify-center`}>
                <Icon className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`font-bold [overflow-wrap:anywhere] ${f.ink}`}>{f.title}</p>
                <p className="text-sm text-muted-foreground">{summary}</p>
              </div>
              <Switch
                aria-label={`${f.title} : tout activer ou tout couper`}
                checked={anyOn}
                onCheckedChange={(v) => save(Object.fromEntries(f.items.map(it => [it.key, v])) as Prefs)}
              />
            </div>
            <button
              type="button"
              onClick={() => setOpen(o => ({ ...o, [f.id]: !expanded }))}
              className={`w-full min-h-11 px-4 py-2 text-left text-sm font-medium ${f.ink}`}
              aria-expanded={expanded}
            >
              {expanded ? 'Masquer les détails' : `Détails (${f.items.length})`}
            </button>
            {expanded && (
              <div className="px-4 pb-2">
                {f.id === 'pri' && (
                  <div className="py-2.5 border-t border-border space-y-2">
                    <p className="text-sm font-medium">🕌 Moment du rappel de prière</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {AVANCES_RAPPEL.map((a) => (
                        <button key={a.valeur} type="button" onClick={() => save({ priere_avance: a.valeur })}
                          className={`min-h-10 rounded-lg border px-2 text-xs font-semibold transition-colors ${(prefs.priere_avance ?? 0) === a.valeur ? 'bg-teal-700 text-white border-teal-700' : 'bg-background text-teal-900 border-teal-200 hover:bg-teal-50'}`}>
                          {a.label}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
                      📍 Heures de {prefs.priere_ville ?? villePriereDeLAppareil().label} — la ville se change dans la page Prière.
                    </p>
                  </div>
                )}
                {f.items.map(it => (
                  <div key={it.key} className="flex items-center gap-3 py-2.5 border-t border-border">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium [overflow-wrap:anywhere]">{it.label}</p>
                      {it.hint && <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{it.hint}</p>}
                    </div>
                    <Switch aria-label={it.label} checked={isOn(it.key)} onCheckedChange={(v) => save({ [it.key]: v } as Prefs)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {variant === 'student' && (
        <>
          {/* Mode calme, heures réglables (idée validée par Nadia le 2026-09-30) */}
          <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-3 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-indigo-700 flex items-center justify-center">
                <Moon className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-indigo-900">Mode calme</p>
                <p className="text-sm text-muted-foreground">
                  Aucune notification de {hourLabel(prefs.quiet_start ?? 21)} à {hourLabel(prefs.quiet_end ?? 8)} (les rappels de prière restent actifs)
                </p>
              </div>
              <Switch aria-label="Mode calme" checked={prefs.quiet_mode === true} onCheckedChange={(v) => save({ quiet_mode: v })} />
            </div>
            {prefs.quiet_mode === true && (
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-sm text-indigo-900">
                  De
                  <select
                    className="min-h-11 rounded-xl border border-indigo-200 bg-background px-3"
                    value={prefs.quiet_start ?? 21}
                    onChange={(e) => save({ quiet_start: Number(e.target.value) })}
                  >
                    {HOURS.map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm text-indigo-900">
                  À
                  <select
                    className="min-h-11 rounded-xl border border-indigo-200 bg-background px-3"
                    value={prefs.quiet_end ?? 8}
                    onChange={(e) => save({ quiet_end: Number(e.target.value) })}
                  >
                    {HOURS.map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}
                  </select>
                </label>
              </div>
            )}
          </div>

          {/* Son des notifications */}
          <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-3 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 rounded-xl bg-sky-700 flex items-center justify-center">
                <Bell className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sky-900">Son des notifications</p>
                <p className="text-sm text-muted-foreground">Le son est celui choisi dans les réglages du téléphone</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Son des notifications">
              {[{ v: false, label: '🔔 Avec son' }, { v: true, label: '📳 Silencieux (vibration)' }].map(o => {
                const active = (prefs.notif_silent === true) === o.v;
                return (
                  <button
                    key={String(o.v)}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => save({ notif_silent: o.v })}
                    className={`min-h-11 rounded-xl border-2 px-2 py-2 text-sm font-medium [overflow-wrap:anywhere] ${active ? 'border-sky-700 bg-sky-700 text-white' : 'border-sky-200 bg-background text-sky-900'}`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationFamilies;
