/**
 * 🔒 Enregistrements PERSONNELS (règle de Nadia, 2026-12-12) : une récitation, une voix ou une vidéo d'élève
 * ne va qu'à CET élève. Incident : la vidéo de Norah (Al-Masad) et celle de Mélina (An-Nas) avaient été données
 * aussi à d'autres comptes en avril. Avant d'envoyer un contenu, on regarde s'il est déjà la vidéo personnelle
 * d'un AUTRE élève ; si oui, l'enseignante est prévenue et doit confirmer (elle peut le faire exprès).
 */
export type ContenuCible = { file_url: string | null; target_user_id: string | null };

/** Élèves (autres que `pour`) à qui ce même fichier est déjà donné personnellement. `pour` vide = « tous les élèves ». */
export function dejaPersonnelPour(contenus: ContenuCible[], url: string, pour?: string | null): string[] {
  const propre = url.trim();
  const ids = contenus
    .filter((c) => c.target_user_id && (c.file_url ?? '').trim() === propre && c.target_user_id !== (pour || null))
    .map((c) => c.target_user_id as string);
  return [...new Set(ids)];
}
