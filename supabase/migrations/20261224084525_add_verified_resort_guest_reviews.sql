
create table if not exists public.resort_reviews (
  id uuid primary key default gen_random_uuid(),
  resort_id uuid not null references public.resorts(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  title text not null check (char_length(trim(title)) between 3 and 90),
  review text not null check (char_length(trim(review)) between 20 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (resort_id, reviewer_id)
);
create index if not exists resort_reviews_resort_created_idx
  on public.resort_reviews(resort_id, created_at desc);
alter table public.resort_reviews enable row level security;
revoke all on table public.resort_reviews from anon, authenticated;
grant select on table public.resort_reviews to anon, authenticated;
grant insert, update, delete on table public.resort_reviews to authenticated;
drop policy if exists resort_reviews_public_read on public.resort_reviews;
create policy resort_reviews_public_read on public.resort_reviews
  for select to anon, authenticated using (true);
drop policy if exists resort_reviews_verified_stay_insert on public.resort_reviews;
create policy resort_reviews_verified_stay_insert on public.resort_reviews
  for insert to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and exists (
      select 1
      from public.rental_bookings rb
      join public.listings l on l.id = rb.listing_id
      join public.weeks w on w.id = l.week_id
      join public.ownerships o on o.id = w.ownership_id
      where rb.renter_id = (select auth.uid())
        and rb.status = 'completed'
        and w.status = 'completed'
        and o.resort_id = resort_reviews.resort_id
        and l.owner_id <> (select auth.uid())
        and (resort_reviews.listing_id is null or resort_reviews.listing_id = l.id)
    )
  );
drop policy if exists resort_reviews_owner_update on public.resort_reviews;
create policy resort_reviews_owner_update on public.resort_reviews
  for update to authenticated
  using (reviewer_id = (select auth.uid()))
  with check (reviewer_id = (select auth.uid()));
drop policy if exists resort_reviews_owner_delete on public.resort_reviews;
create policy resort_reviews_owner_delete on public.resort_reviews
  for delete to authenticated
  using (reviewer_id = (select auth.uid()));
