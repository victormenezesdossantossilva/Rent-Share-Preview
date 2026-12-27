
do $$
declare v_hook_secret text;
begin
  if not exists (select 1 from pgmq.list_queues() where queue_name = 'swapstay_push_dispatch') then
    perform pgmq.create('swapstay_push_dispatch');
  end if;

  if not exists (select 1 from vault.secrets where name = 'project_url') then
    perform vault.create_secret('https://zefkspyjhpdcsqtyobck.supabase.co', 'project_url', 'Supabase project URL for scheduled push worker');
  end if;

  if not exists (select 1 from vault.secrets where name = 'push_worker_secret') then
    select hook_secret into v_hook_secret from public.push_config where singleton = true;
    if v_hook_secret is null or length(v_hook_secret) < 32 then
      raise exception 'push_hook_secret_not_configured_or_too_short';
    end if;
    perform vault.create_secret(v_hook_secret, 'push_worker_secret', 'Shared secret used only by the scheduled push worker');
  end if;
end $$;

create or replace function public.push_queue_read(p_vt integer default 120, p_qty integer default 5)
returns table(msg_id bigint, read_ct integer, message jsonb)
language sql
security definer
set search_path = ''
as $$
  select r.msg_id, r.read_ct, r.message
  from pgmq.read('swapstay_push_dispatch', greatest(30, least(p_vt, 600)), greatest(1, least(p_qty, 20))) r;
$$;

create or replace function public.push_queue_delete(p_msg_id bigint)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select pgmq.delete('swapstay_push_dispatch', p_msg_id);
$$;

create or replace function public.push_queue_set_vt(p_msg_id bigint, p_vt integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pgmq.set_vt('swapstay_push_dispatch', p_msg_id, greatest(30, least(p_vt, 86400)));
end;
$$;

create or replace function public.push_queue_archive(p_msg_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pgmq.archive('swapstay_push_dispatch', p_msg_id);
end;
$$;

revoke all on function public.push_queue_read(integer,integer) from public, anon, authenticated;
revoke all on function public.push_queue_delete(bigint) from public, anon, authenticated;
revoke all on function public.push_queue_set_vt(bigint,integer) from public, anon, authenticated;
revoke all on function public.push_queue_archive(bigint) from public, anon, authenticated;
grant execute on function public.push_queue_read(integer,integer) to service_role;
grant execute on function public.push_queue_delete(bigint) to service_role;
grant execute on function public.push_queue_set_vt(bigint,integer) to service_role;
grant execute on function public.push_queue_archive(bigint) to service_role;

create or replace function app_private.dispatch_push_for_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pgmq.send(
    'swapstay_push_dispatch',
    jsonb_build_object('notification_id', new.id)
  );
  return new;
end;
$function$;

do $$
begin
  if not exists (select 1 from cron.job where jobname = 'swapstay-push-dispatch') then
    perform cron.schedule(
      'swapstay-push-dispatch',
      '* * * * *',
      $job$
        select net.http_post(
          url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/push-dispatch',
          headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'x-hook-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_worker_secret')
          ),
          body := '{"action":"process-queue","batch_size":5}'::jsonb,
          timeout_milliseconds := 10000
        );
      $job$
    );
  end if;
end $$;
