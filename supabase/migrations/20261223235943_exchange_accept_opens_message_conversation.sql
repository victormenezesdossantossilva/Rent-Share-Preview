create or replace function app_private.respond_exchange_request_impl(p_request_id uuid, p_decision text)
returns public.exchange_requests
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_req public.exchange_requests;
  v_listing public.listings;
  v_conversation uuid;
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then raise exception 'not authenticated'; end if;
  if p_decision not in ('accepted','rejected') then raise exception 'invalid decision'; end if;

  select er.* into v_req
  from public.exchange_requests er
  where er.id = p_request_id
  for update;

  if v_req.id is null then raise exception 'request not found'; end if;
  if v_req.status <> 'pending' then raise exception 'request already answered'; end if;

  select l.* into v_listing
  from public.listings l
  where l.id = v_req.listing_id
  for update;

  if v_listing.owner_id <> v_actor then raise exception 'not authorized'; end if;
  if v_listing.status <> 'active' or v_listing.listing_type <> 'exchange' then raise exception 'listing no longer available'; end if;

  if p_decision = 'accepted' then
    if v_req.offered_week_id is not null then
      update public.weeks set status='reserved'
      where id=v_req.offered_week_id and status='available';
      if not found then raise exception 'offered week no longer available'; end if;
    end if;

    update public.weeks set status='reserved'
    where id=v_listing.week_id and status='available';
    if not found then
      if v_req.offered_week_id is not null then
        update public.weeks set status='available' where id=v_req.offered_week_id and status='reserved';
      end if;
      raise exception 'listed week no longer available';
    end if;

    update public.listings set status='closed' where id=v_listing.id;
  end if;

  update public.exchange_requests
    set status=p_decision
  where id=v_req.id
  returning * into v_req;

  insert into public.notifications(user_id, actor_id, type, message)
  values (
    v_req.requester_id,
    v_actor,
    'exchange_response',
    case when p_decision='accepted' then 'Sua solicitação de troca foi aceita. A conversa foi liberada no Chat.' else 'Sua solicitação de troca foi recusada.' end
  );

  if p_decision = 'accepted' then
    v_conversation := app_private.start_conversation_impl(v_req.requester_id);
    insert into public.messages(conversation_id, sender_id, content, message_type)
    values (
      v_conversation,
      v_actor,
      'Sua solicitação de troca foi aceita! Agora podemos conversar por aqui e combinar os detalhes. ✨',
      'text'
    );
    update public.conversations set updated_at=now() where id=v_conversation;
  end if;

  return v_req;
end;
$function$;