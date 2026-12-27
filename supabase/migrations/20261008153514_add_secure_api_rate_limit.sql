
create table if not exists app_private.api_rate_limits (
  user_id uuid not null,
  action text not null,
  window_start timestamptz not null,
  request_count integer not null default 0,
  primary key (user_id, action, window_start)
);

create or replace function app_private.check_api_rate_limit(
  p_user_id uuid,
  p_action text,
  p_limit integer default 60,
  p_window_seconds integer default 60
) returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare
  v_start timestamptz;
  v_count integer;
begin
  if (p_user_id is null or p_user_id <> (select auth.uid()) or p_action is null or length(p_action)>80) then
    return false;
  end if;
  v_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into app_private.api_rate_limits(user_id,action,window_start,request_count)
  values(p_user_id,p_action,v_start,1)
  on conflict(user_id,action,window_start)
  do update set request_count=app_private.api_rate_limits.request_count+1
  returning request_count into v_count;
  return v_count <= greatest(1,p_limit);
end;
$$;

revoke all on table app_private.api_rate_limits from public, anon, authenticated;
revoke execute on function app_private.check_api_rate_limit(uuid,text,integer,integer) from public, anon;
grant execute on function app_private.check_api_rate_limit(uuid,text,integer,integer) to authenticated;
