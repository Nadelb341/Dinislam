-- 🏅 17/12 (Nadia) : « Note pour évaluation », 2ᵉ version
-- 1) un ou plusieurs élèves choisis (pas seulement un groupe) ; 2) critères choisis élève par élève ;
-- 3) message vocal du professeur, rangé dans le dossier de L'ÉLÈVE (lu par lui seul et l'enseignante).
alter table public.evaluations add column if not exists eleves uuid[] not null default '{}';
alter table public.evaluation_notes add column if not exists criteres_actifs text[];
alter table public.evaluation_notes add column if not exists audio_url text;

-- L'enseignante peut déposer / remplacer un vocal dans le dossier d'un élève (espace messages-audio)
drop policy if exists admin_ecrit_messages_audio on storage.objects;
create policy admin_ecrit_messages_audio on storage.objects for insert to authenticated
  with check (bucket_id = 'messages-audio' and public.has_role(auth.uid(), 'admin'::app_role));
