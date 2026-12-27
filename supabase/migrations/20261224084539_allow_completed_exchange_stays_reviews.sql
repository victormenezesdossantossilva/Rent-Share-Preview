
drop policy if exists resort_reviews_verified_stay_insert on public.resort_reviews;
create policy resort_reviews_verified_stay_insert on public.resort_reviews
  for insert to authenticated
  with check (
    reviewer_id = (select auth.uid())
    and (
      exists (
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
      or exists (
        select 1
        from public.exchange_requests er
        join public.listings l on l.id = er.listing_id
        join public.weeks w on w.id = l.week_id
        join public.ownerships o on o.id = w.ownership_id
        where er.requester_id = (select auth.uid())
          and er.status = 'accepted'
          and w.status = 'completed'
          and o.resort_id = resort_reviews.resort_id
          and l.owner_id <> (select auth.uid())
          and (resort_reviews.listing_id is null or resort_reviews.listing_id = l.id)
      )
    )
  );
