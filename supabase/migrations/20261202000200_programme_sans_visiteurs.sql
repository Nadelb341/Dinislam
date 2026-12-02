-- 🔒 02/12/2026 (audit TAZ, Nadia : « corrige tout ce qu'il faut corriger ») : ces 3 fonctions renvoyaient les devoirs / le
-- travail / la série d'un élève à n'importe quel visiteur SANS compte (il suffisait de l'identifiant de l'élève).
-- Elles ne servent qu'aux comptes connectés (élève, parent, enseignante) et aux autres fonctions du serveur : on retire
-- seulement le droit des visiteurs sans compte.
revoke execute on function public.program_items(uuid, date, jsonb) from public, anon;
revoke execute on function public.devoir_travail(uuid, text) from public, anon;
revoke execute on function public.program_streak(uuid) from public, anon;
grant execute on function public.program_items(uuid, date, jsonb) to authenticated, service_role;
grant execute on function public.devoir_travail(uuid, text) to authenticated, service_role;
grant execute on function public.program_streak(uuid) to authenticated, service_role;
