revoke insert on table public.post_reports from authenticated;
grant insert (post_id, reporter_id, reason, details) on table public.post_reports to authenticated;
