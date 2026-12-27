
drop policy if exists messages_members on public.messages;
drop policy if exists messages_send on public.messages;

create policy messages_members on public.messages
for select to authenticated
using (
  exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = public.messages.conversation_id
      and cm.user_id = (select auth.uid())
  )
);

create policy messages_send on public.messages
for insert to authenticated
with check (
  sender_id = (select auth.uid())
  and exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = public.messages.conversation_id
      and cm.user_id = (select auth.uid())
  )
);

create or replace function public.start_direct_conversation(other_user uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  cid uuid;
begin
  if me is null or other_user is null or me = other_user then
    raise exception 'Usuário inválido';
  end if;

  select cm.conversation_id into cid
  from conversation_members cm
  where cm.user_id = me
    and exists (
      select 1 from conversation_members cm2
      where cm2.conversation_id = cm.conversation_id
        and cm2.user_id = other_user
    )
  limit 1;

  if cid is null then
    insert into conversations default values returning id into cid;
    insert into conversation_members(conversation_id,user_id) values (cid,me),(cid,other_user);
  end if;
  return cid;
end;
$$;

revoke execute on function public.start_direct_conversation(uuid) from anon;
grant execute on function public.start_direct_conversation(uuid) to authenticated;
