-- 🎙️ « M'enregistrer pour ce verset » (Nadia, 10/12/2026) : une récitation peut viser UN verset de la sourate.
-- Vide = la sourate entière (comme avant). Valider la récitation d'un verset ne valide PAS la sourate entière.
alter table public.sourate_recitations add column if not exists verset integer check (verset is null or verset >= 1);
