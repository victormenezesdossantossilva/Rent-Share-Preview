
alter table public.listings add column if not exists resort_id uuid references public.resorts(id) on delete set null;
create index if not exists listings_resort_id_idx on public.listings(resort_id);
create schema if not exists app_private;
create or replace function app_private.sync_listing_resort_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select o.resort_id into new.resort_id
  from public.weeks w
  join public.ownerships o on o.id = w.ownership_id
  where w.id = new.week_id;
  if new.resort_id is null then
    raise exception 'Não foi possível identificar o empreendimento da semana informada.';
  end if;
  return new;
end;
$$;
revoke all on function app_private.sync_listing_resort_id() from public, anon, authenticated;
drop trigger if exists listings_sync_resort_id on public.listings;
create trigger listings_sync_resort_id
before insert or update of week_id, resort_id on public.listings
for each row execute function app_private.sync_listing_resort_id();
update public.listings l
set resort_id = o.resort_id
from public.weeks w
join public.ownerships o on o.id = w.ownership_id
where l.week_id = w.id and l.resort_id is distinct from o.resort_id;

drop policy if exists resort_reviews_verified_stay_insert on public.resort_reviews;
create policy resort_reviews_verified_stay_insert on public.resort_reviews
for insert to authenticated
with check (
  reviewer_id = (select auth.uid())
  and listing_id is not null
  and exists (
    select 1
    from public.rental_bookings rb
    join public.listings l on l.id = rb.listing_id
    where rb.renter_id = (select auth.uid())
      and rb.status = 'completed'
      and rb.listing_id = resort_reviews.listing_id
      and l.resort_id = resort_reviews.resort_id
      and l.owner_id <> (select auth.uid())
  )
);
