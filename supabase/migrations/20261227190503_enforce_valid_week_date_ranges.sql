
ALTER TABLE public.weeks
  ADD CONSTRAINT weeks_end_date_not_before_start_date
  CHECK (end_date >= start_date) NOT VALID;
ALTER TABLE public.weeks
  VALIDATE CONSTRAINT weeks_end_date_not_before_start_date;
