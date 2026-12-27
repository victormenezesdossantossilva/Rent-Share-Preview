-- Rental bookings must always retain the date range of the booked week.
ALTER TABLE public.rental_bookings
  ALTER COLUMN start_date SET NOT NULL,
  ALTER COLUMN end_date SET NOT NULL;

ALTER TABLE public.rental_bookings
  ADD CONSTRAINT rental_bookings_dates_valid
  CHECK (end_date >= start_date)
  NOT VALID;

ALTER TABLE public.rental_bookings
  VALIDATE CONSTRAINT rental_bookings_dates_valid;
