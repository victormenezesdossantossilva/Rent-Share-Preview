create or replace function app_private.my_conversations_impl()
returns table (
  conversation_id uuid,
  other_user_id uuid,
  other_user_name text,
  updated_at timestamptz,
  last_message text,
  last_message_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  return query
  select c.id,
         other_member.user_id,
         coalesce(p.full_name, 'Usuário Rent & Share'),
         c.updated_at,
         msg.content,
         msg.created_at
  from public.conversation_members mine
  join public.conversations c on c.id = mine.conversation_id
  join public.conversation_members other_member
    on other_member.conversation_id = c.id and other_member.user_id <> auth.uid()
  left join public.profiles p on p.id = other_member.user_id
  left join lateral (
    select m.content, m.created_at
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) msg on true
  where mine.user_id = auth.uid()
  order by coalesce(msg.created_at, c.updated_at) desc
  limit 100;
end;
$$;

revoke all on function app_private.my_conversations_impl() from public, anon, authenticated;

create or replace function public.my_conversations()
returns table (
  conversation_id uuid,
  other_user_id uuid,
  other_user_name text,
  updated_at timestamptz,
  last_message text,
  last_message_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$
  select * from app_private.my_conversations_impl();
$$;

revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;