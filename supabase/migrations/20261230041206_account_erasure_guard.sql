-- Apply only after a restore rehearsal and a retention review. Storage uses its API,
-- never direct deletes. The outbox commits only if the Auth deletion commits.
begin;
create table app_private.erasure_outbox (
  subject uuid primary key,
  requested_at timestamptz not null default now()
);
alter table app_private.erasure_outbox enable row level security;
revoke all on app_private.erasure_outbox from public, anon, authenticated;

alter table public.conversations alter column created_by drop not null,
  drop constraint conversations_created_by_fkey,
  add constraint conversations_created_by_fkey foreign key(created_by)
    references public.profiles(id) on delete set null;
alter table public.luma_analytics_events drop constraint luma_analytics_events_user_id_fkey,
  add constraint luma_analytics_events_user_id_fkey foreign key(user_id)
    references auth.users(id) on delete cascade;

create function app_private.erasure_blocker(subject uuid)
returns text language sql stable security definer set search_path='' as $$
  select case
    when exists(select from public.swapstay_custom_groups where creator_id=subject)
      then 'groups'
    when exists(select from public.luma_crm_admins where user_id=subject)
      or exists(select from public.luma_improvement_proposals where reviewed_by=subject)
      or exists(select from public.luma_admin_directives where updated_by=subject)
      or exists(select from public.luma_support_cases where user_id=subject and resolved_at is null)
      or exists(select from app_private.social_booking_credit_ledger where user_id=subject)
      or exists(select from app_private.social_booking_credit_clicks c left join public.listings l on l.id=c.listing_id
        where c.user_id=subject or l.owner_id=subject)
      or exists(select from app_private.social_booking_credit_conversions c left join public.listings l on l.id=c.listing_id
        where c.user_id=subject or l.owner_id=subject)
      or exists(select from public.exchange_requests e left join public.listings l on l.id=e.listing_id
        left join public.weeks w on w.id=e.offered_week_id left join public.ownerships o on o.id=w.ownership_id
        where subject in(e.requester_id,l.owner_id,o.owner_id) and coalesce(e.status::text,'') not in('cancelled','rejected'))
      or exists(select from public.rental_bookings r left join public.listings l on l.id=r.listing_id
        where subject in(r.renter_id,l.owner_id) and coalesce(r.status::text,'') not in('cancelled','rejected'))
      or exists(select from public.post_reports r join public.posts p on p.id=r.post_id
        where subject in(r.reporter_id,p.author_id) and coalesce(r.status::text,'') not in('dismissed','resolved'))
      then 'review'
    when exists(select from storage.objects o
       where (o.owner_id=subject::text or o.owner=subject or split_part(o.name,'/',1)=subject::text)
         and (o.bucket_id not in ('post-media','listing-images','verification-documents')
          or o.owner_id is distinct from subject::text or (o.owner is not null and o.owner<>subject)
          or split_part(o.name,'/',1)<>subject::text or o.name !~ '^[a-z0-9-]+/[a-zA-Z0-9_. /-]+$'
          or o.name ~ '(^|/)[.]{1,2}(/|$)|//|/$'))
      then 'review'
    else 'ready' end
$$;

create function public.erasure_check(subject uuid, login_session uuid)
returns text language plpgsql security definer set search_path='' as $$
begin
  if not exists(select from auth.sessions s join auth.users u on u.id=s.user_id
      join public.profiles p on p.id=u.id
      where s.user_id=subject and s.id=login_session and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until < now())
      and (s.not_after is null or s.not_after>now())
      and s.created_at between now()-interval '2 minutes' and now())
      or exists(select from auth.mfa_factors where user_id=subject and status='verified')
    then return 'reauth'; end if;
  return app_private.erasure_blocker(subject);
end $$;

create function app_private.capture_erasure() returns trigger language plpgsql
security definer set search_path='' as $$
begin
  if app_private.erasure_blocker(old.id)<>'ready' then
    raise exception 'Account requires review';
  end if;
  delete from public.notifications where actor_id=old.id;
  insert into app_private.erasure_outbox(subject) values(old.id);
  return old;
end $$;
create trigger before_profile_erasure before delete on public.profiles
  for each row execute function app_private.capture_erasure();

-- A retry always rechecks the deleted account and the current owner of each file.
create function public.erasure_files(deleted_subject uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare batch jsonb;
begin
  if exists(select from auth.users where id=deleted_subject)
    or exists(select from public.profiles where id=deleted_subject)
    or not exists(select from app_private.erasure_outbox where subject=deleted_subject)
    then raise exception 'Erasure not authorized'; end if;
  select coalesce(jsonb_agg(t),'[]'::jsonb) into batch from
    (select o.bucket_id,o.name from storage.objects o
      where o.owner_id=deleted_subject::text and (o.owner is null or o.owner=deleted_subject)
      and split_part(o.name,'/',1)=deleted_subject::text
      and o.bucket_id in ('post-media','listing-images','verification-documents')
      order by o.bucket_id,o.name limit 100) t;
  if batch='[]'::jsonb then
    if exists(select from storage.objects o where o.owner_id=deleted_subject::text
      or o.owner=deleted_subject or split_part(o.name,'/',1)=deleted_subject::text)
      then raise exception 'Manual storage review required'; end if;
    delete from app_private.erasure_outbox where subject=deleted_subject;
  end if;
  return batch;
end $$;
revoke all on function app_private.erasure_blocker(uuid), app_private.capture_erasure(),
  public.erasure_files(uuid), public.erasure_check(uuid,uuid) from public, anon, authenticated;
grant execute on function public.erasure_files(uuid), public.erasure_check(uuid,uuid) to service_role;
-- A previously issued JWT must not recreate objects after the profile has gone.
create policy swapstay_active_upload on storage.objects as restrictive
  for insert to authenticated with check (
    bucket_id not in ('post-media','listing-images','verification-documents')
    or exists(select 1 from public.profiles where id=(select auth.uid()))
  );
create policy swapstay_active_overwrite on storage.objects as restrictive
  for update to authenticated using (
    bucket_id not in ('post-media','listing-images','verification-documents')
    or exists(select 1 from public.profiles where id=(select auth.uid()))
  );
commit;
