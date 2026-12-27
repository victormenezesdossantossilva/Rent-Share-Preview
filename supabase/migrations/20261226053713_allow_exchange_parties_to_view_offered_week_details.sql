
drop policy if exists weeks_exchange_participant_read on public.weeks;
create policy weeks_exchange_participant_read on public.weeks
for select to authenticated
using (
 exists(
  select 1
  from public.exchange_requests er
  join public.listings l on l.id=er.listing_id
  where er.status in ('pending','accepted')
    and (er.offered_week_id=weeks.id or l.week_id=weeks.id)
    and (er.requester_id=(select auth.uid()) or l.owner_id=(select auth.uid()))
 )
);

drop policy if exists ownerships_exchange_participant_read on public.ownerships;
create policy ownerships_exchange_participant_read on public.ownerships
for select to authenticated
using (
 owner_id=(select auth.uid())
 or exists(
  select 1
  from public.weeks w
  join public.exchange_requests er on er.offered_week_id=w.id
  join public.listings l on l.id=er.listing_id
  where w.ownership_id=ownerships.id
    and er.status in ('pending','accepted')
    and (er.requester_id=(select auth.uid()) or l.owner_id=(select auth.uid()))
 )
);
