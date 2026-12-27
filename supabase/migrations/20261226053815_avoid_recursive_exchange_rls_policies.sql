
create or replace function app_private.owns_ownership(p_ownership_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.ownerships o where o.id=p_ownership_id and o.owner_id=auth.uid()); $$;

create or replace function app_private.can_view_exchange_ownership(p_ownership_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(
  select 1 from public.weeks w
  join public.exchange_requests er on er.offered_week_id=w.id
  join public.listings l on l.id=er.listing_id
  where w.ownership_id=p_ownership_id
    and er.status in ('pending','accepted')
    and (er.requester_id=auth.uid() or l.owner_id=auth.uid())
 );
$$;

create or replace function app_private.can_view_exchange_week(p_week_id uuid,p_ownership_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select app_private.owns_ownership(p_ownership_id) or exists(
  select 1 from public.exchange_requests er
  join public.listings l on l.id=er.listing_id
  where er.status in ('pending','accepted')
    and (er.offered_week_id=p_week_id or l.week_id=p_week_id)
    and (er.requester_id=auth.uid() or l.owner_id=auth.uid())
 );
$$;

revoke all on function app_private.owns_ownership(uuid),app_private.can_view_exchange_ownership(uuid),app_private.can_view_exchange_week(uuid,uuid) from public,anon;
grant execute on function app_private.owns_ownership(uuid),app_private.can_view_exchange_ownership(uuid),app_private.can_view_exchange_week(uuid,uuid) to authenticated;

drop policy if exists ownerships_select_participants on public.ownerships;
create policy ownerships_select_participants on public.ownerships
for select to authenticated
using (owner_id=(select auth.uid()) or app_private.can_view_exchange_ownership(id));

drop policy if exists weeks_select_participants on public.weeks;
create policy weeks_select_participants on public.weeks
for select to authenticated
using (app_private.can_view_exchange_week(id,ownership_id));

drop policy if exists weeks_insert_own on public.weeks;
create policy weeks_insert_own on public.weeks
for insert to authenticated with check (app_private.owns_ownership(ownership_id));

drop policy if exists weeks_update_own on public.weeks;
create policy weeks_update_own on public.weeks
for update to authenticated using (app_private.owns_ownership(ownership_id))
with check (app_private.owns_ownership(ownership_id));

drop policy if exists weeks_delete_own on public.weeks;
create policy weeks_delete_own on public.weeks
for delete to authenticated using (app_private.owns_ownership(ownership_id));
