
CREATE OR REPLACE FUNCTION public.get_my_profile_flags()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, app_private
AS $function$
  SELECT jsonb_build_object(
    'account_roles', p.account_roles,
    'onboarding_completed', p.onboarding_completed,
    'identity_verified', EXISTS (
      SELECT 1 FROM app_private.user_identity ui WHERE ui.user_id = p.id
    )
  )
  FROM public.profiles AS p
  WHERE p.id = (SELECT auth.uid())
$function$;

REVOKE ALL ON FUNCTION public.get_my_profile_flags() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile_flags() TO authenticated;
