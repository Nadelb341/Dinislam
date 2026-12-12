/** 📌 Mémos perso (12/12) : pas faits d'abord (dans l'ordre), puis faits en bas (les plus récents en premier). */
type M = { fait: boolean; fait_le: string | null; position: number; created_at: string };

export function memosRanges<T extends M>(l: T[]): T[] {
  const aFaire = l.filter((m) => !m.fait).sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));
  const faits = l.filter((m) => m.fait).sort((a, b) => (b.fait_le ?? '').localeCompare(a.fait_le ?? ''));
  return [...aFaire, ...faits];
}

/** Cochés depuis plus d'un mois → à mettre à la corbeille (règle « coché = en bas 1 mois, puis corbeille ») */
export function memosAJeter<T extends M>(l: T[], maintenant: Date): T[] {
  const limite = maintenant.getTime() - 30 * 24 * 3600 * 1000;
  return l.filter((m) => m.fait && m.fait_le && new Date(m.fait_le).getTime() < limite);
}
