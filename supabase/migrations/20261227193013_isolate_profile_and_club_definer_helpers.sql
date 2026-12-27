
CREATE OR REPLACE FUNCTION app_private.get_my_profile_flags_impl()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT pg_catalog.jsonb_build_object(
    'account_roles', p.account_roles,
    'onboarding_completed', p.onboarding_completed,
    'identity_verified', EXISTS (
      SELECT 1
      FROM app_private.user_identity ui
      WHERE ui.user_id = p.id
    )
  )
  FROM public.profiles p
  WHERE p.id = (SELECT auth.uid());
$function$;

REVOKE ALL ON FUNCTION app_private.get_my_profile_flags_impl()
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.get_my_profile_flags_impl()
TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_profile_flags()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT app_private.get_my_profile_flags_impl();
$function$;

REVOKE ALL ON FUNCTION public.get_my_profile_flags()
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_profile_flags()
TO authenticated;

CREATE OR REPLACE FUNCTION app_private.swapstay_public_club_room_members_impl(p_club_id uuid)
RETURNS TABLE(
  user_id uuid,
  joined_at timestamptz,
  full_name text,
  username text,
  avatar_url text,
  city text,
  is_verified boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT m.user_id,m.joined_at,p.full_name,p.username,p.avatar_url,p.city,p.is_verified
  FROM public.swapstay_club_members m
  JOIN public.swapstay_clubs c ON c.id=m.club_id AND c.is_active=true
  JOIN public.profiles p ON p.id=m.user_id
  WHERE m.club_id=p_club_id
  ORDER BY m.joined_at DESC
  LIMIT 100;
$function$;

REVOKE ALL ON FUNCTION app_private.swapstay_public_club_room_members_impl(uuid)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.swapstay_public_club_room_members_impl(uuid)
TO authenticated;

CREATE OR REPLACE FUNCTION public.swapstay_public_club_room_members(p_club_id uuid)
RETURNS TABLE(
  user_id uuid,
  joined_at timestamptz,
  full_name text,
  username text,
  avatar_url text,
  city text,
  is_verified boolean
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT * FROM app_private.swapstay_public_club_room_members_impl(p_club_id);
$function$;

REVOKE ALL ON FUNCTION public.swapstay_public_club_room_members(uuid)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.swapstay_public_club_room_members(uuid)
TO authenticated;
