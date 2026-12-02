import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {}, AUTH_STORAGE_KEY: 'test-auth' }));

import { MAX_PAR_SESSION, estBenigne, passerPlafond, type EtatPlafond } from './ecouteErreurs';
import { ajouterNote, MAX_NOTES_GARDEES } from './crashLog';

// 02/12 (audit TAZ) : le journal des plantages ne doit jamais inonder la base
describe('🩺 écoute des erreurs : plafond du journal', () => {
  it('5 messages au plus par session, jamais deux fois le même', () => {
    let e: EtatPlafond = { n: 0, messages: [] };
    const notes: string[] = [];
    for (const m of ['a', 'a', 'b', 'c', 'b', 'd', 'e', 'f', 'g']) {
      const r = passerPlafond(e, m);
      e = r.etat;
      if (r.ok) notes.push(m);
    }
    expect(notes).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(e.n).toBe(MAX_PAR_SESSION);
  });

  it('erreurs bénignes jamais notées (mise en ligne, réseau, sans contenu)', () => {
    expect(estBenigne('Failed to fetch dynamically imported module: /assets/x.js')).toBe(true);
    expect(estBenigne('TypeError: Failed to fetch')).toBe(true);
    expect(estBenigne('Script error.')).toBe(true);
    expect(estBenigne('')).toBe(true);
    expect(estBenigne('ResizeObserver loop completed with undelivered notifications.')).toBe(true);
    expect(estBenigne("Cannot read properties of undefined (reading 'map')")).toBe(false);
  });

  it('notes gardées sur l\'appareil : 20 au plus, les plus anciennes partent', () => {
    let l: number[] = [];
    for (let i = 1; i <= 25; i++) l = ajouterNote(l, i);
    expect(l).toHaveLength(MAX_NOTES_GARDEES);
    expect(l[0]).toBe(6);
    expect(l.at(-1)).toBe(25);
  });
});
