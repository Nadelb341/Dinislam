import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/**
 * 🎓 03/12 (Nadia) : les élèves de 16 ans et plus n'ont PLUS AUCUN JEU dans les décors de saison.
 * Pour eux on garde seulement la cheminée (et son bruit) et les flocons / feuilles qui tombent (sans pouvoir les attraper).
 * - Moins de 16 ans : tout reste comme avant.
 * - Âge inconnu (pas de date de naissance ni d'âge) : comme avant (les jeux restent).
 * - L'enseignante (admin) garde tout pour voir… sauf en 👻 mode fantôme : la session est alors celle de l'élève
 *   (isAdmin = faux, âge = celui de l'élève), donc elle voit exactement comme lui.
 * 📡 Hors ligne : la dernière réponse connue est gardée sur l'appareil (sinon un grand élève reverrait les jeux sans réseau).
 */
export const AGE_SANS_JEUX = 16;

/** Règle pure (testée) : vrai = on retire les jeux */
export function estSansJeux(age: number | null | undefined, isAdmin: boolean): boolean {
  if (isAdmin) return false;
  if (age === null || age === undefined || !Number.isFinite(age)) return false;
  return age >= AGE_SANS_JEUX;
}

/** Âge à partir de la fiche (date de naissance en priorité, sinon âge saisi) ; null s'il est inconnu */
export function ageDepuisFiche(fiche: { age: number | null; date_of_birth: string | null } | null, aujourdhui = new Date()): number | null {
  if (!fiche) return null;
  if (fiche.date_of_birth) {
    const dob = new Date(fiche.date_of_birth);
    if (!Number.isNaN(dob.getTime())) {
      return aujourdhui.getFullYear() - dob.getFullYear()
        - (aujourdhui < new Date(aujourdhui.getFullYear(), dob.getMonth(), dob.getDate()) ? 1 : 0);
    }
  }
  return fiche.age ?? null;
}

const cleMemoire = (userId: string) => `dinislam_sans_jeux_${userId}`;
const lireMemoire = (userId: string | undefined): boolean => {
  if (!userId) return false;
  try { return localStorage.getItem(cleMemoire(userId)) === '1'; } catch { return false; }
};

export function useSansJeux(): boolean {
  const { user, isAdmin } = useAuth();
  const userId = user?.id;
  const { data: age, isSuccess } = useQuery({
    queryKey: ['age-sans-jeux', userId],
    enabled: !!userId,
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('age, date_of_birth').eq('user_id', userId!).maybeSingle();
      if (error) throw error;
      return ageDepuisFiche(data);
    },
  });
  // Réponse reçue : on la garde sur l'appareil ; sinon (chargement, hors ligne) : la dernière connue
  const sansJeux = isSuccess ? estSansJeux(age ?? null, isAdmin) : (!isAdmin && lireMemoire(userId));
  useEffect(() => {
    if (!userId || !isSuccess) return;
    try { localStorage.setItem(cleMemoire(userId), sansJeux ? '1' : '0'); } catch { /* stockage indisponible */ }
  }, [userId, isSuccess, sansJeux]);
  return sansJeux;
}
