create unique index if not exists verification_requests_one_pending_per_user
on public.verification_requests (user_id)
where status = 'pending';

alter table public.listings
  add constraint listings_price_nonnegative
  check (price is null or price >= 0);

alter table public.listings
  add constraint listings_rental_requires_price
  check (listing_type <> 'rental' or price is not null);