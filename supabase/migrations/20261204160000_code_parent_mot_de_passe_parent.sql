-- 04/12 (Nadia) : « pour les parents qui sont élèves et ont leur propre compte, le code de l'Espace parents doit être le même
-- que le mot de passe de leur propre compte (pour éviter d'avoir trop de codes à retenir) ».
-- parent_code_label (utilisée par TOUTES les vérifications du code : paramètres, signature du carnet, absence, devoirs des
-- enfants, bilans) accepte maintenant AUSSI le mot de passe du compte Dinislam d'un parent RELIÉ ET CONFIRMÉ de cet enfant.
-- Sécurité : seulement si la personne connectée est l'enfant lui-même ou ce parent (jamais par le lien public d'un bilan),
-- la fonction n'est pas appelable directement (droits retirés), et parent_code_check garde son frein de 0,5 s par erreur.
CREATE OR REPLACE FUNCTION public.parent_code_label(p_child uuid, p_code text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
  SELECT l FROM (
    SELECT label AS l, 1 AS rang FROM parent_codes WHERE child_id = p_child AND code_hash = extensions.crypt(p_code, code_hash)
    UNION ALL
    SELECT coalesce(nullif(split_part(trim(pr.full_name), ' ', 1), ''), 'Parent') AS l, 2 AS rang
      FROM parent_links pl
      JOIN auth.users u ON u.id = pl.parent_id
      LEFT JOIN profiles pr ON pr.user_id = pl.parent_id
     WHERE pl.child_id = p_child AND pl.confirme
       AND auth.uid() IS NOT NULL AND (auth.uid() = p_child OR auth.uid() = pl.parent_id)
       AND coalesce(p_code, '') <> '' AND u.encrypted_password IS NOT NULL AND u.encrypted_password <> ''
       AND u.encrypted_password = extensions.crypt(p_code, u.encrypted_password)
  ) x ORDER BY rang LIMIT 1;
$function$;
REVOKE ALL ON FUNCTION public.parent_code_label(uuid, text) FROM PUBLIC, anon, authenticated;
