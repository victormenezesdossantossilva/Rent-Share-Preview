-- Integration only. New commitments default to closed. Existing trips may finish or cancel.
begin;
create table app_private.release_controls (
  feature text primary key check(feature in ('rentals','exchanges','verified_badge','maintenance')),
  enabled boolean not null default false
);
insert into app_private.release_controls(feature) values ('rentals'),('exchanges'),('verified_badge'),('maintenance');
create table app_private.release_history(
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default clock_timestamp(),
  feature text not null, enabled boolean not null, actor text not null
);
create function app_private.record_release_change() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  insert into app_private.release_history(feature,enabled,actor)
  values(new.feature,new.enabled,coalesce(auth.uid()::text,session_user));
  return new;
end $$;
create trigger release_audit after update of enabled on app_private.release_controls
for each row when (old.enabled is distinct from new.enabled) execute function app_private.record_release_change();

-- Timed grants are issued only by a trusted payment processor. Global is an independent exemption.
create table app_private.badge_grants(
  member uuid primary key references public.profiles(id) on delete cascade,
  identity_approved_at timestamptz,
  document_ok boolean not null default false,
  face_ok boolean not null default false,
  live_ok boolean not null default false,
  paid_from timestamptz, paid_until timestamptz,
  global_ambassador boolean not null default false,
  check ((paid_from is null and paid_until is null) or
    (paid_from is not null and paid_until is not null and isfinite(paid_from)
     and isfinite(paid_until) and paid_until > paid_from))
);
alter table app_private.release_controls enable row level security;
alter table app_private.release_history enable row level security;
alter table app_private.badge_grants enable row level security;
revoke all on app_private.release_controls,app_private.release_history,app_private.badge_grants from public,anon,authenticated;
revoke all on function app_private.record_release_change() from public,anon,authenticated;
create function app_private.feature_on(key text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from app_private.release_controls where feature=key and enabled)
 and exists(select from app_private.release_controls where feature='maintenance' and not enabled)
$$;
revoke all on function app_private.feature_on(text) from public,anon,authenticated;
-- PostgREST computed field. Derive the public result from stored records only.
create function public.has_verified_badge(person public.profiles) returns boolean
language sql stable security definer set search_path='' as $$
 select app_private.feature_on('verified_badge') and exists(
  select from app_private.badge_grants g where g.member=person.id
    and g.identity_approved_at<=statement_timestamp() and g.document_ok and g.face_ok and g.live_ok
    and (g.global_ambassador or (g.paid_from<=statement_timestamp() and g.paid_until>statement_timestamp()))
 )
$$;
revoke all on function public.has_verified_badge(public.profiles) from public;
grant execute on function public.has_verified_badge(public.profiles) to anon,authenticated;
commit;
