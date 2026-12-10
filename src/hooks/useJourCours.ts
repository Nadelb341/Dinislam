import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { WEEKDAYS } from '@/lib/groupCourse';

/**
 * 📅 Jour(s) de cours d'un élève (Nadia, 10/12/2026 : « Enregistrement de mercredi » si l'élève a cours le mercredi,
 * « … de dimanche » si c'est le dimanche). Groupes de l'élève → horaires des groupes (`group_schedules.weekday`, 1 = lundi).
 */
export function titreEnregistrement(weekdays: number[]): string {
  const jours = [...new Set(weekdays.filter((w) => w >= 1 && w <= 7))].sort((a, b) => a - b).map((w) => WEEKDAYS[w - 1]);
  if (!jours.length) return 'Enregistrement du cours';
  if (jours.length === 1) return `Enregistrement de ${jours[0]}`;
  return `Enregistrement de ${jours.slice(0, -1).join(', ')} et ${jours.at(-1)}`;
}

export function useJoursCours(userId: string | null | undefined) {
  return useQuery({
    queryKey: ['jours-cours', userId ?? null],
    enabled: !!userId,
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const { data: g, error } = await supabase.from('student_group_members').select('group_id').eq('user_id', userId!);
      if (error) throw error;
      const ids = (g || []).map((x) => x.group_id);
      if (!ids.length) return [] as number[];
      const { data: s, error: e2 } = await supabase.from('group_schedules').select('weekday').in('group_id', ids);
      if (e2) throw e2;
      return (s || []).map((x) => x.weekday);
    },
  });
}
