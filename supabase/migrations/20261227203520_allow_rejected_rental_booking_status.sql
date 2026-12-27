-- Permit the rental rejection state already produced by the owner response RPC.
ALTER TABLE public.rental_bookings
  DROP CONSTRAINT IF EXISTS rental_bookings_status_check;

ALTER TABLE public.rental_bookings
  ADD CONSTRAINT rental_bookings_status_check
  CHECK (status = ANY (ARRAY['pending','confirmed','rejected','cancelled','completed']::text[]))
  NOT VALID;

ALTER TABLE public.rental_bookings
  VALIDATE CONSTRAINT rental_bookings_status_check;
