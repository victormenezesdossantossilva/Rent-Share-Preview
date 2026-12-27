create table if not exists public.luma_visitor_rate_limits (
  session_id text primary key check (length(session_id) between 12 and 80),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now()
);
alter table public.luma_visitor_rate_limits enable row level security;
drop policy if exists luma_visitor_rate_limits_deny_client_access on public.luma_visitor_rate_limits;
create policy luma_visitor_rate_limits_deny_client_access on public.luma_visitor_rate_limits
 for all to anon, authenticated using (false) with check (false);
revoke all on public.luma_visitor_rate_limits from anon, authenticated;
grant all on public.luma_visitor_rate_limits to service_role;

create or replace function public.luma_consume_visitor_rate_limit(
 p_session_id text,
 p_limit integer default 12,
 p_window_seconds integer default 300
) returns boolean
language plpgsql
set search_path = public, pg_temp
as $$
declare allowed boolean;
begin
 if p_session_id is null or length(p_session_id) < 12 or length(p_session_id) > 80 then
  return false;
 end if;
 insert into public.luma_visitor_rate_limits(session_id, window_started_at, request_count, updated_at)
 values (p_session_id, now(), 1, now())
 on conflict (session_id) do update set
  window_started_at = case
   when public.luma_visitor_rate_limits.window_started_at <= now() - make_interval(secs => greatest(1, least(p_window_seconds, 3600)))
   then now() else public.luma_visitor_rate_limits.window_started_at end,
  request_count = case
   when public.luma_visitor_rate_limits.window_started_at <= now() - make_interval(secs => greatest(1, least(p_window_seconds, 3600)))
   then 1 else public.luma_visitor_rate_limits.request_count + 1 end,
  updated_at = now()
 returning request_count <= greatest(1, least(p_limit, 100)) into allowed;
 return coalesce(allowed, false);
end;
$$;
revoke all on function public.luma_consume_visitor_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.luma_consume_visitor_rate_limit(text, integer, integer) to service_role;