import { avecSessionEnseignante, estEnModeFantome, lireFantome } from '@/lib/modeFantome';

/**
 * 👻 Mode fantôme : valider / dé-valider À LA PLACE de l'élève, avec la VRAIE session de l'enseignante (Nadia, 10/12/2026 :
 * « tout ce qui peut se valider ou invalider dans l'appli »). Dans le compte de l'élève, la base refuse qu'un moins de 20 ans
 * se valide lui-même (`garde_validation`, RLS de l'alphabet) : on écrit donc avec la session gardée de côté, comme
 * « ✅ Valider pour un élève » (ValiderPourEleve) — vraie validation, points recalculés par la base, demande en attente acceptée.
 * Dé-valider = sans confirmation (règle « dévalider jamais »).
 */
export type GenreFantome = 'nourania' | 'invocation' | 'alphabet' | 'sourate' | 'nom_allah';

type Conf = {
  table: string; cle: string;
  valide: (t: string) => Record<string, unknown>; annule: Record<string, unknown>;
  extra?: Record<string, unknown>; conflit?: string;
  demandes?: { table: string; eleve: string; accepte: string; final?: boolean; parAdmin?: boolean }[];
};

export const CONF_FANTOME: Record<GenreFantome, Conf> = {
  nourania: {
    table: 'user_nourania_progress', cle: 'lesson_id',
    valide: (t) => ({ is_validated: true, is_completed: true, progress_percentage: 100, completed_at: t }), annule: { is_validated: false },
    demandes: [{ table: 'nourania_validation_requests', eleve: 'user_id', accepte: 'approved', parAdmin: true }],
  },
  invocation: {
    table: 'user_invocation_progress', cle: 'invocation_id',
    valide: (t) => ({ is_validated: true, is_memorized: true, is_completed: true, completed_at: t }), annule: { is_validated: false, is_memorized: false },
    demandes: [{ table: 'invocation_validation_requests', eleve: 'user_id', accepte: 'approved', parAdmin: true }],
  },
  alphabet: {
    table: 'user_alphabet_progress', cle: 'letter_id',
    valide: (t) => ({ is_validated: true, is_completed: true, completed_at: t }), annule: { is_validated: false, is_completed: false },
    demandes: [{ table: 'alphabet_submissions', eleve: 'student_id', accepte: 'validated', final: true }],
  },
  sourate: {
    table: 'user_sourate_progress', cle: 'sourate_id', extra: { context: 'sourates' }, conflit: 'user_id,sourate_id,context',
    valide: (t) => ({ is_validated: true, is_memorized: true, progress_percentage: 100, validated_at: t }), annule: { is_validated: false },
    demandes: [
      { table: 'sourate_validation_requests', eleve: 'user_id', accepte: 'approved', parAdmin: true },
      { table: 'sourate_recitations', eleve: 'student_id', accepte: 'validated' },
    ],
  },
  nom_allah: {
    table: 'user_allah_name_progress', cle: 'name_id', conflit: 'user_id,name_id',
    valide: (t) => ({ is_validated: true, validated_at: t }), annule: { is_validated: false },
    demandes: [{ table: 'sourate_recitations', eleve: 'student_id', accepte: 'validated' }],
  },
};

/** Clé de la demande d'enregistrement : la colonne s'appelle `allah_name_id` dans `sourate_recitations` */
const cleDemande = (genre: GenreFantome, table: string, cle: string) => (genre === 'nom_allah' && table === 'sourate_recitations' ? 'allah_name_id' : cle);

export const fantomeActif = estEnModeFantome;

/** Valide (`valider` = true) ou dé-valide l'élément pour l'élève dont on a ouvert le compte. Lève une erreur claire sinon. */
export async function validerEnFantome(genre: GenreFantome, elementId: string | number, valider: boolean): Promise<void> {
  const f = lireFantome();
  if (!f) throw new Error('Tu n\'es pas en mode fantôme.');
  if (!navigator.onLine) throw new Error('📡 Nécessite Internet');
  const c = CONF_FANTOME[genre];
  await avecSessionEnseignante(async (client) => {
    const db = client as unknown as { from: (t: string) => ReturnType<typeof client.from> };
    const maintenant = new Date().toISOString();
    if (!valider) {
      let q = db.from(c.table).update(c.annule as never).eq('user_id', f.eleveId).eq(c.cle, elementId);
      if (c.extra?.context) q = q.eq('context', c.extra.context as string);
      const { error } = await q;
      if (error) throw new Error(error.message);
      return;
    }
    const { data: moi } = await client.auth.getUser();
    const ligne = { user_id: f.eleveId, [c.cle]: elementId, ...(c.extra ?? {}), ...c.valide(maintenant) };
    if (c.conflit) {
      const { error } = await db.from(c.table).upsert(ligne as never, { onConflict: c.conflit });
      if (error) throw new Error(error.message);
    } else {
      const { data: deja } = await db.from(c.table).select('id').eq('user_id', f.eleveId).eq(c.cle, elementId).maybeSingle();
      const id = (deja as { id?: string } | null)?.id;
      const { error } = id
        ? await db.from(c.table).update(c.valide(maintenant) as never).eq('id', id)
        : await db.from(c.table).insert(ligne as never);
      if (error) throw new Error(error.message);
    }
    // Les demandes encore en attente pour cet élément passent « acceptées » (elles ne restent pas dans Corrections)
    for (const d of c.demandes ?? []) {
      let q = db.from(d.table).update({ status: d.accepte, ...(d.parAdmin ? { reviewed_by: moi.user?.id ?? null, reviewed_at: maintenant } : {}) } as never)
        .eq(d.eleve, f.eleveId).eq(cleDemande(genre, d.table, c.cle), elementId).eq('status', 'pending');
      if (d.final) q = q.eq('kind', 'final');
      await q;
    }
  });
}
