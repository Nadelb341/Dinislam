-- 🤲 Carte Invocations en ONGLETS (Nadia, 10/12/2026)
-- Quotidien (toutes les invocations actuelles, ouvert par défaut) · Prophètes · Ramadan · Prière
-- L'enseignante ajoute / renomme / déplace / supprime des onglets ; l'ordre est le même pour tous les élèves.
create table if not exists public.invocation_onglets (
  id uuid primary key default gen_random_uuid(),
  cle text unique,                 -- 'quotidien' = l'onglet ouvert par défaut (jamais supprimable)
  titre text not null,
  ordre integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.invocation_onglets enable row level security;
drop policy if exists "invocation_onglets_lecture" on public.invocation_onglets;
create policy "invocation_onglets_lecture" on public.invocation_onglets for select to authenticated using (true);
drop policy if exists "invocation_onglets_admin" on public.invocation_onglets;
create policy "invocation_onglets_admin" on public.invocation_onglets for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));

insert into public.invocation_onglets (cle, titre, ordre) values
  ('quotidien', 'Quotidien', 0), ('prophetes', 'Prophètes', 1), ('ramadan', 'Ramadan', 2), ('priere', 'Prière', 3)
on conflict (cle) do nothing;

-- Chaque invocation appartient à un onglet ; les 16 actuelles → Quotidien.
-- Onglet supprimé (corbeille) → ses invocations ne disparaissent pas (l'écran les remet dans Quotidien).
alter table public.invocations add column if not exists onglet_id uuid references public.invocation_onglets(id) on delete set null;
update public.invocations set onglet_id = (select id from public.invocation_onglets where cle = 'quotidien') where onglet_id is null;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'invocation_onglets') then
    alter publication supabase_realtime add table public.invocation_onglets;
  end if;
end $$;
