import { beforeEach, describe, expect, it, vi } from 'vitest';

// 02/12 (audit TAZ) : base simulée qu'on règle test par test
type Rep = { data?: unknown[] | null; error: { message: string } | null };
const etat = vi.hoisted(() => ({
  reponses: [] as { data?: unknown[] | null; error: { message: string } | null }[],
  existe: [] as unknown[],
  uid: 'u1' as string | null,
  refresh: true,
  appels: [] as string[],
}));
vi.mock('@/integrations/supabase/client', () => {
  const suivante = async (nom: string): Promise<Rep> => { etat.appels.push(nom); return etat.reponses.shift() ?? { data: [{ id: 'x' }], error: null }; };
  return {
    SESSION_RENOUVELEE_EVENT: 'test:session',
    supabase: {
      from: () => ({
        insert: () => suivante('insert'),
        upsert: () => suivante('upsert'),
        update: () => ({ eq: () => ({ select: () => suivante('update') }) }),
        delete: () => ({ eq: () => ({ select: () => suivante('delete') }) }),
        select: () => ({ eq: () => ({ limit: async () => { etat.appels.push('verif'); return { data: etat.existe, error: null }; } }) }),
      }),
      auth: {
        getSession: async () => ({ data: { session: etat.uid ? { user: { id: etat.uid } } : null } }),
        refreshSession: async () => { etat.appels.push('refresh'); return etat.refresh ? { data: { session: {} }, error: null } : { data: { session: null }, error: { message: 'non' } }; },
      },
    },
  };
});
vi.mock('@/lib/pushHelper', () => ({ sendPushNotification: vi.fn() }));
const toastError = vi.hoisted(() => vi.fn());
vi.mock('sonner', () => ({ toast: { error: toastError } }));

import { AUCUNE_LIGNE, ecrireOuGarder, estTemporaire, jetonExpire, lireRefusees, nbEnFile, raisonSimple, rejouerFile, texteAlerteRefus } from './fileHorsLigne';

const CLE = 'dinislam_file_hors_ligne';
const poser = (l: unknown[]) => localStorage.setItem(CLE, JSON.stringify(l));

describe('📡 file hors ligne — robustesse (audit TAZ 02/12)', () => {
  beforeEach(() => {
    localStorage.clear();
    etat.reponses = []; etat.existe = []; etat.uid = 'u1'; etat.refresh = true; etat.appels = [];
    toastError.mockClear();
  });

  it('jeton expiré = erreur passagère, pas un refus', () => {
    expect(jetonExpire('JWT expired')).toBe(true);
    expect(estTemporaire('JWT expired')).toBe(true);
    expect(estTemporaire('new row violates row-level security policy')).toBe(false);
  });

  it('update qui ne touche aucune ligne = refus (erreur levée), plus jamais « ok » en silence', async () => {
    etat.reponses = [{ data: [], error: null }];
    await expect(ecrireOuGarder({ table: 't', op: 'update', id: '1', values: { a: 1 } })).rejects.toThrow(AUCUNE_LIGNE);
    expect(nbEnFile()).toBe(0);
  });

  it('delete : 0 ligne mais la ligne n\'existe déjà plus = ok ; toujours là = refus', async () => {
    etat.reponses = [{ data: [], error: null }];
    expect(await ecrireOuGarder({ table: 't', op: 'delete', id: '1' })).toBe('ok');
    etat.reponses = [{ data: [], error: null }];
    etat.existe = [{ id: '1' }];
    await expect(ecrireOuGarder({ table: 't', op: 'delete', id: '1' })).rejects.toThrow(AUCUNE_LIGNE);
  });

  it('jeton expiré : on renouvelle la session et on réessaie tout de suite', async () => {
    etat.reponses = [{ error: { message: 'JWT expired' } }, { data: [{ id: 'x' }], error: null }];
    expect(await ecrireOuGarder({ table: 't', op: 'insert', rows: [{}] })).toBe('ok');
    expect(etat.appels).toEqual(['insert', 'refresh', 'insert']);
  });

  it('jeton expiré et renouvellement impossible : l\'écriture est GARDÉE (pas jetée)', async () => {
    etat.refresh = false;
    etat.reponses = [{ error: { message: 'JWT expired' } }];
    expect(await ecrireOuGarder({ table: 't', op: 'insert', rows: [{}] })).toBe('en_attente');
    expect(nbEnFile()).toBe(1);
  });

  it('rejeu : écriture refusée → gardée dans « refusées » + UN seul message, pas de boucle', async () => {
    poser([{ table: 't', op: 'insert', rows: [{ a: 1 }] }, { table: 't', op: 'update', id: '9', values: { b: 2 } }, { table: 't', op: 'insert', rows: [{ c: 3 }] }]);
    etat.reponses = [
      { error: { message: 'new row violates row-level security policy' } },
      { data: [], error: null }, // update : 0 ligne
      { data: [{}], error: null },
    ];
    expect(await rejouerFile()).toBe(1);
    expect(nbEnFile()).toBe(0); // rien ne reste dans la file → pas de nouvel essai en boucle
    const ref = lireRefusees();
    expect(ref).toHaveLength(2);
    expect(ref[0].op).toEqual({ table: 't', op: 'insert', rows: [{ a: 1 }] });
    expect(toastError).toHaveBeenCalledTimes(1);
    expect(toastError.mock.calls[0][0]).toMatch(/^⚠️ 2 modifications faites sans Internet n'ont pas pu être enregistrées : accès refusé/);
    // 2e rejeu : rien à faire, aucun nouveau message
    expect(await rejouerFile()).toBe(0);
    expect(toastError).toHaveBeenCalledTimes(1);
  });

  it('rejeu : coupure réseau → on s\'arrête et on garde la suite, dans l\'ordre', async () => {
    poser([{ table: 't', op: 'insert', rows: [{ a: 1 }] }, { table: 't', op: 'insert', rows: [{ a: 2 }] }, { table: 't', op: 'insert', rows: [{ a: 3 }] }]);
    etat.reponses = [{ data: [{}], error: null }, { error: { message: 'Failed to fetch' } }];
    expect(await rejouerFile()).toBe(1);
    const reste = JSON.parse(localStorage.getItem(CLE) || '[]') as { rows: { a: number }[] }[];
    expect(reste.map((o) => o.rows[0].a)).toEqual([2, 3]);
    expect(toastError).not.toHaveBeenCalled();
  });

  it('rejeu : jeton expiré → renouvellement puis réessai ; sinon gardé', async () => {
    poser([{ table: 't', op: 'insert', rows: [{ a: 1 }] }]);
    etat.reponses = [{ error: { message: 'JWT expired' } }, { data: [{}], error: null }];
    expect(await rejouerFile()).toBe(1);
    expect(nbEnFile()).toBe(0);
    poser([{ table: 't', op: 'insert', rows: [{ a: 1 }] }]);
    etat.refresh = false;
    etat.reponses = [{ error: { message: 'JWT expired' } }];
    expect(await rejouerFile()).toBe(0);
    expect(nbEnFile()).toBe(1);
    expect(lireRefusees()).toHaveLength(0);
  });

  it('rejeu : personne connectée → rien n\'est rejoué ni perdu ; écriture d\'un autre compte jamais rejouée', async () => {
    poser([{ table: 't', op: 'insert', rows: [{ a: 1 }] }]);
    etat.uid = null;
    expect(await rejouerFile()).toBe(0);
    expect(nbEnFile()).toBe(1);
    expect(etat.appels).toEqual([]);
    etat.uid = 'u2';
    poser([{ table: 't', op: 'insert', rows: [{ a: 1 }], _uid: 'u1' }, { table: 't', op: 'insert', rows: [{ a: 2 }], _uid: 'u2' }]);
    expect(await rejouerFile()).toBe(1);
    const reste = JSON.parse(localStorage.getItem(CLE) || '[]') as { _uid: string }[];
    expect(reste.map((o) => o._uid)).toEqual(['u1']);
  });

  it('une écriture gardée retient la personne connectée', async () => {
    etat.reponses = [{ error: { message: 'Failed to fetch' } }];
    await ecrireOuGarder({ table: 't', op: 'insert', rows: [{}] });
    expect(JSON.parse(localStorage.getItem(CLE) || '[]')[0]._uid).toBe('u1');
  });

  it('textes du message en français simple', () => {
    expect(raisonSimple(AUCUNE_LIGNE)).toMatch(/n'existe plus/);
    expect(texteAlerteRefus([{ op: { table: 't', op: 'delete', id: '1' }, erreur: 'duplicate key value', le: '' }]))
      .toBe('⚠️ Une modification faite sans Internet n\'a pas pu être enregistrée : cet élément existe déjà');
  });
});
