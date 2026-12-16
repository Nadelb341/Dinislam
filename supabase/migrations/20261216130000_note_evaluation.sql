-- 🏅 16/12 (Nadia) : « Note pour évaluation ». L'enseignante crée une évaluation (matière, date, groupe, critères
-- modifiables), met à chaque élève des points par critère (ou une note /20) et un commentaire, puis PUBLIE.
-- Lecture : l'élève (ses parents utilisent son compte), un parent relié, l'admin — et seulement une fois publiée.
create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  matiere text not null,
  date_eval date not null default current_date,
  group_id uuid references public.student_groups(id) on delete set null,
  criteres jsonb not null default '[{"id":"memo","nom":"Mémorisation","max":8},{"id":"tajwid","nom":"Tajwid","max":6},{"id":"prono","nom":"Prononciation","max":6}]'::jsonb,
  publie boolean not null default false,
  publie_le timestamptz,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.evaluation_notes (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations(id) on delete cascade,
  eleve_id uuid not null,
  absent boolean not null default false,
  points jsonb not null default '{}'::jsonb,
  note numeric(4,2) check (note is null or (note >= 0 and note <= 20)),
  commentaire text check (commentaire is null or length(commentaire) <= 2000),
  updated_at timestamptz not null default now(),
  unique (evaluation_id, eleve_id)
);
create index if not exists evaluation_notes_eleve on public.evaluation_notes (eleve_id);
alter table public.evaluations enable row level security;
alter table public.evaluation_notes enable row level security;

drop policy if exists evaluations_admin on public.evaluations;
create policy evaluations_admin on public.evaluations for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role)) with check (public.has_role(auth.uid(), 'admin'::public.app_role));
drop policy if exists evaluation_notes_admin on public.evaluation_notes;
create policy evaluation_notes_admin on public.evaluation_notes for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role)) with check (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Fonctions « sûres » (sans boucle entre les 2 règles de lecture)
create or replace function public.evaluation_publiee(p_eval uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from evaluations where id = p_eval and publie);
$$;
create or replace function public.evaluation_me_concerne(p_eval uuid) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from evaluation_notes where evaluation_id = p_eval and public.can_act_for_child(eleve_id));
$$;

-- Élève / parent : SA note seulement, et seulement quand l'évaluation est publiée
drop policy if exists evaluation_notes_lecture on public.evaluation_notes;
create policy evaluation_notes_lecture on public.evaluation_notes for select to authenticated
  using (public.can_act_for_child(eleve_id) and public.evaluation_publiee(evaluation_id));
drop policy if exists evaluations_lecture on public.evaluations;
create policy evaluations_lecture on public.evaluations for select to authenticated
  using (publie and public.evaluation_me_concerne(id));

-- 🔔 2 interrupteurs (élève : « Résultat d'évaluation » ; parent : « Résultat d'évaluation de mon enfant »)
alter table public.notification_preferences add column if not exists notif_eval boolean default true;
alter table public.notification_preferences add column if not exists notif_par_eval boolean default true;

do $$ begin alter publication supabase_realtime add table public.evaluations; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.evaluation_notes; exception when duplicate_object then null; end $$;
