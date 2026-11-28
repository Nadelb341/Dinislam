-- 📿 Carte Dhikr OUVERTE à tous les élèves (Nadia, 28/11 : « 2 : oui »). Même résultat que « 🌍 Tout le monde » dans l'appli
-- (versBase : is_active = true + visibilité 'all' sans liste). Avant : 1 seul élève. À appliquer avec `supabase db query --linked -f`.
update public.learning_modules set is_active = true where builtin_path = '/module/dhikr';
update public.module_visibility v set visibility_type = 'all', user_ids = '{}', group_ids = '{}'
  from public.learning_modules m where v.module_id = m.id and m.builtin_path = '/module/dhikr';
select m.is_active, v.visibility_type from public.learning_modules m left join public.module_visibility v on v.module_id = m.id
where m.builtin_path = '/module/dhikr';
