
do $$
begin
  if not exists (select 1 from pgmq.list_queues() where queue_name = 'swapstay_push_dlq') then
    perform pgmq.create('swapstay_push_dlq');
  end if;
end $$;

create or replace function public.push_queue_dead_letter(p_msg_id bigint, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pgmq.send(
    'swapstay_push_dlq',
    coalesce(p_payload, '{}'::jsonb) || jsonb_build_object(
      'source_message_id', p_msg_id,
      'dead_lettered_at', now()
    )
  );
  perform pgmq.delete('swapstay_push_dispatch', p_msg_id);
end;
$$;

revoke all on function public.push_queue_dead_letter(bigint,jsonb) from public, anon, authenticated;
grant execute on function public.push_queue_dead_letter(bigint,jsonb) to service_role;
