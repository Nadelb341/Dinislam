import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { AdminTask, TodoGroup } from '@/lib/adminTasks';

/**
 * 📓 Lignes et groupes du Cahier de texte (enseignante). Mêmes clés de cache partout (carte « Cahier de texte » ET post-it
 * « Mémo » de l'accueil, 11/12) : une ligne ajoutée apparaît des deux côtés, et reste lisible sans réseau une fois vue.
 */
export function useTachesCahier(enabled = true) {
  return useQuery({
    queryKey: ['admin-tasks'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from('admin_tasks').select('*').order('position');
      if (error) throw error;
      return (data || []) as AdminTask[];
    },
  });
}

export function useGroupesCahier(enabled = true) {
  return useQuery({
    queryKey: ['admin-todo-groups'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_groups')
        .select('id, name, color, position, student_group_members ( user_id )')
        .order('position', { ascending: true, nullsFirst: false })
        .order('name');
      if (error) throw error;
      return (data || []).map((g): TodoGroup => ({
        id: g.id, name: g.name, color: g.color || 'bg-primary',
        memberIds: (g.student_group_members || []).map((m) => m.user_id),
      }));
    },
  });
}

/** Onglet « Mémo » d'un groupe = lignes pas faites qui ne sont ni « Prochain cours » ni « Devoirs à préparer » (comme la fenêtre du groupe) */
export const lignesMemo = (t: AdminTask[]) => t.filter((x) => !x.done && !x.next_course && !x.to_prepare);
export const lignesAPreparer = (t: AdminTask[]) => t.filter((x) => !x.done && x.to_prepare);
