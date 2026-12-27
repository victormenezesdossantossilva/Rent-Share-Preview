
CREATE UNIQUE INDEX IF NOT EXISTS listings_one_active_per_week_idx
ON public.listings (week_id)
WHERE status = 'active';
