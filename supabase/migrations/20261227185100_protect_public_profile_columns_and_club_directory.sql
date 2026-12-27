
-- Keep public profile discovery, but never expose private/internal profile fields through the Data API.
REVOKE SELECT ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT (
  id, full_name, username, avatar_url, bio, city, state, country,
  is_verified, created_at, updated_at
) ON TABLE public.profiles TO anon, authenticated;

-- Private onboarding/account flags are returned only for the current authenticated user.
CREATE OR REPLACE FUNCTION public.get_my_profile_flags()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
  SELECT jsonb_build_object(
    'account_roles', p.account_roles,
    'onboarding_completed', p.onboarding_completed
  )
  FROM public.profiles AS p
  WHERE p.id = (SELECT auth.uid())
$function$;

REVOKE ALL ON FUNCTION public.get_my_profile_flags() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile_flags() TO authenticated;

-- The public club member directory contains public-facing profile data only.
-- Do not expose this SECURITY DEFINER endpoint to anonymous visitors.
REVOKE EXECUTE ON FUNCTION public.swapstay_public_club_room_members(uuid) FROM PUBLIC, anon;
ALTER FUNCTION public.swapstay_public_club_room_members(uuid)
  SET search_path = pg_catalog, public;
GRANT EXECUTE ON FUNCTION public.swapstay_public_club_room_members(uuid) TO authenticated;
