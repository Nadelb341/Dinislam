// 👥 03/12 (Nadia) : comptes enregistrés sur l'appareil pour « Changer de compte ».
// Chaque compte garde son adresse e-mail et, dès qu'il a été connecté une fois ici, le nom de l'élève (prénom + nom).
// Un compte retiré de la liste passe par la corbeille de Paramètres (type « compte_enregistre ») et peut y être remis.

export const COMPTES_ENREGISTRES_CLE = 'dini_saved_accounts';

export interface CompteEnregistre {
  email: string;
  nom?: string;
}

export function lireComptesEnregistres(): CompteEnregistre[] {
  try {
    const raw = localStorage.getItem(COMPTES_ENREGISTRES_CLE);
    const liste: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(liste)) return [];
    return liste
      .filter((a): a is CompteEnregistre => !!a && typeof (a as CompteEnregistre).email === 'string')
      .map((a) => (typeof a.nom === 'string' && a.nom.trim() ? { email: a.email, nom: a.nom.trim() } : { email: a.email }));
  } catch {
    return [];
  }
}

export function ecrireComptesEnregistres(comptes: CompteEnregistre[]): void {
  try { localStorage.setItem(COMPTES_ENREGISTRES_CLE, JSON.stringify(comptes)); } catch { /* mémoire de l'appareil indisponible */ }
}

/** Remet un compte retiré (depuis la corbeille) dans la liste de l'appareil, sans doublon. */
export function remettreCompteEnregistre(compte: CompteEnregistre): void {
  const liste = lireComptesEnregistres();
  const email = compte.email.toLowerCase();
  if (liste.some((a) => a.email.toLowerCase() === email)) return;
  ecrireComptesEnregistres([...liste, compte.nom ? { email: compte.email, nom: compte.nom } : { email: compte.email }]);
}
