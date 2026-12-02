import { editDraftKey } from '@/lib/pendingDrafts';

/**
 * ⚙️ Les écrans de gestion de chaque carte (menu ⋮ de l'enseignante), sur l'accueil ET dans le menu du bas (02/12).
 * `manage` / `progress` = écran du Tableau de bord (ouvert par /admin?section=…), ou une adresse complète (« / » au début).
 */
export const ADMIN_SCREENS: Record<string, { manage: string; progress?: string; extra?: { emoji: string; label: string; target: string }[] }> = {
  // Suivi des quiz : écran qui n'était relié à rien (idée C de Nadia, 2026-10-27)
  '/ramadan': { manage: 'ramadan-manage', progress: 'ramadan', extra: [{ emoji: '📝', label: 'Suivi des quiz', target: 'ramadan-quiz-tracking' }] },
  '/nourania': { manage: 'nourania-manage', progress: 'nourania' },
  // Alphabet : la nouvelle carte garde ses outils (📎 ressources dans la fiche de chaque lettre, déblocage, modèles audio)
  '/alphabet': { manage: '/alphabet', progress: 'alphabet' },
  '/invocations': { manage: 'invocations-manage', progress: 'invocations' },
  '/sourates': { manage: 'sourates-manage', progress: 'sourates' },
  '/priere': { manage: 'prayer-manage', progress: 'prayer' },
  '/grammaire': { manage: 'grammaire-manage' },
  '/allah-names': { manage: 'allah-names-manage' },
  '/coran': { manage: 'coran-manage' },
  '/module/vocabulaire': { manage: 'vocabulaire-manage' },
  '/module/lecture-coran': { manage: 'lecture-coran-manage' },
  '/module/darija': { manage: 'darija-manage' },
  '/module/dictionnaire': { manage: 'dictionnaire-manage' },
  // 📿 Dhikr (27/11) : la carte gère son contenu elle-même (✏️ partout + onglet ⚙️ Réglages)
  '/module/dhikr': { manage: '/module/dhikr?onglet=reglages' },
  '/module/hadiths': { manage: 'hadiths-manage' },
};
/** 📝 Brouillons pas terminés à l'intérieur de « Gérer le contenu » d'une carte (idée B, 2026-10-27) */
export const manageDraftKeys = (mod: { id: string; builtin_path: string | null }): string[] => {
  const withEdits = (k: string) => [k, editDraftKey(k, '')];
  switch (mod.builtin_path) {
    case '/ramadan': return ['dinislam_ramadan_quiz_'];
    case '/invocations': return withEdits('dinislam_invocation');
    case '/allah-names': return withEdits('dinislam_allah_name');
    case '/coran': return ['dinislam_sourate_story'];
    case '/nourania': case '/sourates': case '/priere': case '/alphabet': return [];
    default: return withEdits(`dinislam_module_card_${mod.id}`);
  }
};
export const adminScreenUrl = (target: string) => (target.startsWith('/') ? target : `/admin?section=${target}`);
