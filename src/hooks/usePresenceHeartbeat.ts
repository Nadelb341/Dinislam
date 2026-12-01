import { useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { estEnModeFantome } from '@/lib/modeFantome';

/**
 * Sends a heartbeat every 60s to update last_seen in profiles.
 * Pauses when tab is hidden, resumes when visible.
 */
const usePresenceHeartbeat = () => {
  const { user } = useAuth();
  // 01/12 (vérification « l'appli bug ») : l'objet `user` change à chaque rafraîchissement de session (retour sur l'onglet…)
  // → la « connexion » était notée plusieurs fois par minute (jusqu'à 26 en 13 min pour un élève). On suit l'IDENTIFIANT.
  const userId = user?.id ?? null;
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const updatePresence = useCallback(async () => {
    if (!userId) return;
    await supabase
      .from('profiles')
      .update({ last_seen: new Date().toISOString() })
      .eq('user_id', userId);
  }, [userId]);

  const startHeartbeat = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    updatePresence();
    intervalRef.current = setInterval(updatePresence, 60_000);
  }, [updatePresence]);

  const stopHeartbeat = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    // 👻 Mode fantôme : ni « dernière connexion » ni journal de connexion au nom de l'élève
    if (!userId || estEnModeFantome()) return;

    // Initial heartbeat
    startHeartbeat();

    // Log connexion (once per session)
    supabase
      .from('connexion_logs')
      .insert({ user_id: userId, user_agent: navigator.userAgent.slice(0, 300) })
      .then(() => {});

    // Pause/resume on visibility change
    const handleVisibility = () => {
      if (document.hidden) {
        stopHeartbeat();
      } else {
        startHeartbeat();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Handle page unload — use sendBeacon for reliability
    const handleUnload = () => {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/profiles?user_id=eq.${userId}`;
      const headers = {
        'Content-Type': 'application/json',
        'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        'Authorization': `Bearer ${supabase.auth?.['currentSession']?.access_token || ''}`,
        'Prefer': 'return=minimal',
      };

      try {
        const body = JSON.stringify({ last_seen: new Date().toISOString() });
        fetch(url, {
          method: 'PATCH',
          headers,
          body,
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Silent fail on unload
      }
    };
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      stopHeartbeat();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleUnload);
    };
  }, [userId, startHeartbeat, stopHeartbeat]);
};

export default usePresenceHeartbeat;
