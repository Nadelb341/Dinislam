import { QueryClient } from '@tanstack/react-query';
import { REALTIME_TABLE_QUERY_KEYS } from '@/lib/realtimeSync';

/**
 * ⚡ 03/12 (audit de fluidité) : réglages des données chargées (react-query).
 *
 * Avant : chaque donnée était rechargée à CHAQUE ouverture d'écran et à CHAQUE retour dans l'appli, même si elle
 * venait d'arriver (beaucoup d'appels réseau et de calculs sur les vieux téléphones).
 *
 * Maintenant :
 * - les données « EN DIRECT » (celles que `RealtimeSync` rafraîchit dès qu'une table change, liste
 *   `REALTIME_TABLE_QUERY_KEYS` de src/lib/realtimeSync.ts) restent fraîches 30 s : pas de rechargement si elles ont
 *   moins de 30 s. Un changement en base les rafraîchit quand même TOUT DE SUITE (le direct passe avant le délai) ;
 *   au retour dans l'appli, elles sont rechargées si elles ont plus de 30 s (comme avant au-delà).
 * - TOUTES les autres données gardent l'ancien comportement (rechargées à chaque ouverture / retour) : elles ne sont pas
 *   prévenues par le direct, donc on ne prend AUCUN retard sur elles (« partagé = instantané » reste vrai).
 * La liste se met à jour toute seule : une clé ajoutée au direct profite du délai, une nouvelle donnée hors direct non.
 */
export const DELAI_FRAICHEUR_MS = 30_000;

/** Débuts de clé rafraîchis par le direct (calculés depuis la liste du direct, jamais recopiés à la main) */
export function clesEnDirect(): string[] {
  return [...new Set(Object.values(REALTIME_TABLE_QUERY_KEYS).flat())].sort();
}

export function creerQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: {
      // Hors direct : comportement d'avant (staleTime 0 = rechargé à l'ouverture d'un écran et au retour dans l'appli)
      queries: { staleTime: 0 },
    },
  });
  for (const cle of clesEnDirect()) client.setQueryDefaults([cle], { staleTime: DELAI_FRAICHEUR_MS });
  return client;
}
