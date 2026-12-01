-- 🔒 02/12/2026 (audit TAZ, accord de Nadia : « vérifie que tout va bien et répare ») :
-- 1) can_act_for_child renvoyait NULL (ni oui ni non) pour un visiteur SANS compte → les fonctions parents
--    (« IF NOT can_act_for_child … THEN Accès refusé ») le laissaient passer : on pouvait créer le code parents d'un élève
--    et devenir « parent confirmé » d'un camarade. Maintenant : toujours vrai OU faux, et faux sans compte.
create or replace function public.can_act_for_child(p_child uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select auth.uid() is not null and coalesce(
    auth.uid() = p_child or public.is_parent_of(auth.uid(), p_child) or public.has_role(auth.uid(), 'admin'::public.app_role),
    false);
$function$;

-- 2) get_pending_registrations : lisible par n'importe qui sur Internet (e-mail, nom, date de naissance des inscriptions
--    en attente) et utilisée nulle part dans l'appli → plus appelable que par le serveur.
revoke execute on function public.get_pending_registrations() from public, anon, authenticated;
