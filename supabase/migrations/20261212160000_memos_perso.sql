-- 📌 12/12 (Nadia) : « Mémos perso » du post-it de l'accueil. Visibles par LEUR AUTRICE SEULE (même pas un autre admin).
create table if not exists public.memos_perso (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  texte text not null check (length(btrim(texte)) between 1 and 2000),
  fait boolean not null default false,
  fait_le timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.memos_perso enable row level security;
drop policy if exists memos_perso_proprietaire on public.memos_perso;
create policy memos_perso_proprietaire on public.memos_perso for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists memos_perso_owner on public.memos_perso (owner_id, position);
do $$ begin
  alter publication supabase_realtime add table public.memos_perso;
exception when duplicate_object then null; end $$;
