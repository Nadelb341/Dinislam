import { describe, it, expect } from 'vitest';
import { clesEnDirect, creerQueryClient, DELAI_FRAICHEUR_MS } from './reglagesRequetes';
import { REALTIME_TABLE_QUERY_KEYS } from './realtimeSync';

// ⚡ 03/12 (audit de fluidité) : 30 s de fraîcheur SEULEMENT pour les données rafraîchies par le direct
describe('reglagesRequetes', () => {
  const client = creerQueryClient();
  const delai = (cle: unknown[]) => client.defaultQueryOptions({ queryKey: cle }).staleTime;

  it('chaque donnée du direct garde 30 s de fraîcheur (avec ou sans précision dans la clé)', () => {
    const cles = clesEnDirect();
    expect(cles.length).toBeGreaterThan(50);
    for (const k of Object.values(REALTIME_TABLE_QUERY_KEYS).flat()) {
      expect(delai([k])).toBe(DELAI_FRAICHEUR_MS);
      expect(delai([k, 'un-id', true])).toBe(DELAI_FRAICHEUR_MS);
    }
  });

  it('les données hors direct restent rechargées comme avant (aucun retard)', () => {
    for (const k of ['user-messages', 'unread-messages-count', 'profile', 'allah-names', 'learning-modules-nav', 'cle-inventee']) {
      expect(clesEnDirect()).not.toContain(k);
      expect(delai([k, 'x'])).toBe(0);
    }
  });
});
