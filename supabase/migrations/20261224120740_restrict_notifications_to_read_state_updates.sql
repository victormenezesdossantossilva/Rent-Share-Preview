revoke update on table public.notifications from authenticated;
revoke update (user_id,actor_id,type,post_id,message,read_at,created_at,push_claimed_at,push_sent_at)
on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;