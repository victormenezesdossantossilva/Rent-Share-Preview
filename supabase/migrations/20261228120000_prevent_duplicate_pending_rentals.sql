-- Prevent repeated pending rental requests by the same traveler for the same listing.
-- Preflight on 2026-12-28 found no duplicate (listing_id, renter_id, status='pending') groups.
-- Historical rejected/cancelled/completed bookings remain untouched.
create unique index if not exists rental_bookings_one_pending_per_listing_renter
  on public.rental_bookings (listing_id, renter_id)
  where status = 'pending';
