create or replace function public.check_api_rate_limit(p_user_id uuid,p_action text,p_limit integer default 60,p_window_seconds integer default 60)
returns boolean language sql security invoker set search_path='public, pg_temp'
as $$ select app_private.check_api_rate_limit(p_user_id,p_action,p_limit,p_window_seconds); $$;
revoke execute on function public.check_api_rate_limit(uuid,text,integer,integer) from public, anon;
grant execute on function public.check_api_rate_limit(uuid,text,integer,integer) to authenticated;
notify pgrst,'reload schema';