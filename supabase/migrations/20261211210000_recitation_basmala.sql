-- 🎙️ « M'enregistrer pour la basmala » (Nadia, 11/12/2026) : verset 0 = la basmala en tête de la sourate.
-- Vide = la sourate entière (comme avant) ; 0 = basmala ; 1, 2… = un verset. Ni la basmala ni un verset ne valident la sourate.
alter table public.sourate_recitations drop constraint if exists sourate_recitations_verset_check;
alter table public.sourate_recitations add constraint sourate_recitations_verset_check check (verset is null or verset >= 0);
