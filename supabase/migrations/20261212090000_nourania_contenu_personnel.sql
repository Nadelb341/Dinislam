-- 🔒 12/12 (Nadia) : un contenu Nourania donné à UN élève (target_user_id) ne doit être lu que par lui (et l'admin).
-- Avant : « Anyone can view nourania content » = true → un élève pouvait lire, par l'API, la vidéo personnelle d'un autre.
-- Même règle que sourate_content (students_see_their_content).
drop policy if exists "Anyone can view nourania content" on public.nourania_lesson_content;
drop policy if exists students_see_their_nourania_content on public.nourania_lesson_content;
create policy students_see_their_nourania_content on public.nourania_lesson_content
  for select to authenticated
  using (target_user_id is null or target_user_id = auth.uid() or has_role(auth.uid(), 'admin'::app_role));
