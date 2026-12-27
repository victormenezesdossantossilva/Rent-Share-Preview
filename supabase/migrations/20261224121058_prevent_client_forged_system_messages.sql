revoke insert, update, delete on table public.messages from authenticated;
revoke insert (conversation_id,sender_id,content,created_at,read_at,attachment_url,message_type),
       update (conversation_id,sender_id,content,created_at,read_at,attachment_url,message_type)
on public.messages from authenticated;
grant insert (conversation_id,sender_id,content) on public.messages to authenticated;
grant select on public.messages to authenticated;