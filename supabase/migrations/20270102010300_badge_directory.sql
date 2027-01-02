begin;
-- Profiles use column-level grants. Never request a composite row including phone.
drop function public.has_verified_badge(public.profiles);
create function app_private.badge_visible(member_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select app_private.feature_on('verified_badge') and exists(
  select from app_private.badge_grants g where g.member=member_id
    and g.identity_approved_at<=statement_timestamp() and g.document_ok and g.face_ok and g.live_ok
    and (g.global_ambassador or (g.paid_from<=statement_timestamp() and g.paid_until>statement_timestamp()))
 )
$$;
revoke all on function app_private.badge_visible(uuid) from public;
grant execute on function app_private.badge_visible(uuid) to anon,authenticated;
create view public.profile_directory with (security_invoker=true) as
 select id,full_name,username,avatar_url,bio,city,state,country,created_at,updated_at,
 app_private.badge_visible(id) as has_verified_badge from public.profiles;
revoke all on public.profile_directory from public,anon,authenticated;
grant select on public.profile_directory to anon,authenticated;
commit;
