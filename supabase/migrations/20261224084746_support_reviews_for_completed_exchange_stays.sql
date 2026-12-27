
alter table public.exchange_requests
  add column if not exists completed_at timestamptz;
update public.exchange_requests er
set completed_at=coalesce(er.completed_at,now())
from public.listings l
join public.weeks w on w.id=l.week_id
where er.listing_id=l.id and er.status='accepted' and w.status='completed'
  and er.completed_at is null;

create or replace function app_private.mark_exchange_stays_completed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'completed' and old.status is distinct from new.status then
    update public.exchange_requests er
    set completed_at = coalesce(er.completed_at, now())
    from public.listings l
    where er.listing_id = l.id
      and l.week_id = new.id
      and er.status = 'accepted';
  end if;
  return new;
end;
$$;
revoke all on function app_private.mark_exchange_stays_completed() from public, anon, authenticated;
drop trigger if exists weeks_mark_exchange_stays_completed on public.weeks;
create trigger weeks_mark_exchange_stays_completed
after update of status on public.weeks
for each row execute function app_private.mark_exchange_stays_completed();

drop policy if exists resort_reviews_verified_stay_insert on public.resort_reviews;
create policy resort_reviews_verified_stay_insert on public.resort_reviews
for insert to authenticated
with check (
  reviewer_id = (select auth.uid())
  and listing_id is not null
  and (
    exists (
      select 1
      from public.rental_bookings rb
      join public.listings l on l.id = rb.listing_id
      where rb.renter_id = (select auth.uid())
        and rb.status = 'completed'
        and rb.listing_id = resort_reviews.listing_id
        and l.resort_id = resort_reviews.resort_id
        and l.owner_id <> (select auth.uid())
    )
    or exists (
      select 1
      from public.exchange_requests er
      join public.listings l on l.id = er.listing_id
      where er.requester_id = (select auth.uid())
        and er.status = 'accepted'
        and er.completed_at is not null
        and er.listing_id = resort_reviews.listing_id
        and l.resort_id = resort_reviews.resort_id
        and l.owner_id <> (select auth.uid())
    )
  )
);
