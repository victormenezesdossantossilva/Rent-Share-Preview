create or replace function app_private.create_rental_booking_impl(p_listing_id uuid)
returns public.rental_bookings
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_listing public.listings;
  v_booking public.rental_bookings;
  v_week_status text;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  select * into v_listing from public.listings where id = p_listing_id for update;
  if not found then raise exception 'listing_not_found'; end if;
  if v_listing.status <> 'active' or v_listing.listing_type <> 'rental' then
    raise exception 'listing_unavailable';
  end if;
  if v_listing.owner_id = v_uid then raise exception 'cannot_rent_own_listing'; end if;
  if v_listing.price is null or v_listing.price < 0 then raise exception 'invalid_listing_price'; end if;

  select w.status into v_week_status
  from public.weeks w
  join public.ownerships o on o.id = w.ownership_id
  where w.id = v_listing.week_id
    and o.owner_id = v_listing.owner_id
  for update of w;
  if v_week_status is distinct from 'available' then raise exception 'listing_unavailable'; end if;

  if exists (
    select 1 from public.rental_bookings rb
    where rb.listing_id = p_listing_id and rb.status in ('pending','confirmed')
  ) then raise exception 'listing_already_booked'; end if;

  insert into public.rental_bookings(listing_id,renter_id,amount,status)
  values (p_listing_id,v_uid,v_listing.price,'pending')
  returning * into v_booking;

  -- notify_marketplace_event trigger sends the owner's notification.
  return v_booking;
end;
$function$;

create or replace function app_private.send_exchange_request_impl(p_listing_id uuid,p_offered_week_id uuid default null,p_message text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  me uuid := (select auth.uid());
  req_id uuid;
  owner_id uuid;
  listing_title text;
begin
  if me is null then raise exception 'Não autenticado'; end if;
  if p_listing_id is null then raise exception 'Anúncio inválido'; end if;
  if p_message is not null and char_length(p_message)>1000 then raise exception 'Mensagem muito longa'; end if;

  select l.owner_id,l.title into owner_id,listing_title
  from public.listings l
  join public.weeks target_week on target_week.id=l.week_id
  join public.ownerships target_owner on target_owner.id=target_week.ownership_id
  where l.id=p_listing_id and l.status='active' and l.listing_type='exchange'
    and target_week.status='available' and target_owner.owner_id=l.owner_id
  for share of l,target_week;
  if owner_id is null then raise exception 'Oferta de troca indisponível'; end if;
  if owner_id=me then raise exception 'Você não pode solicitar troca da própria oferta'; end if;
  if p_offered_week_id is not null and not exists(
    select 1 from public.weeks w join public.ownerships o on o.id=w.ownership_id
    where w.id=p_offered_week_id and o.owner_id=me and w.status='available'
  ) then raise exception 'A semana oferecida não pertence a você ou não está disponível'; end if;
  if exists(select 1 from public.exchange_requests er where er.listing_id=p_listing_id and er.requester_id=me and er.status='pending') then
    raise exception 'Você já enviou uma solicitação para esta oferta';
  end if;

  insert into public.exchange_requests(listing_id,requester_id,offered_week_id,message,status)
  values(p_listing_id,me,p_offered_week_id,nullif(trim(p_message),''),'pending')
  returning id into req_id;

  -- The trigger notifies the owner; this second notification confirms the sender's submission.
  insert into public.notifications(user_id,actor_id,type,message)
  values(me,owner_id,'exchange_request_sent','Sua solicitação de troca para '||coalesce(listing_title,'a oportunidade')||' foi enviada. Acompanhe em Mensagens > Solicitações > Enviadas.');
  return req_id;
end;
$function$;

create or replace function app_private.respond_exchange_request_impl(p_request_id uuid,p_decision text)
returns public.exchange_requests
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_req public.exchange_requests;
  v_listing public.listings;
  v_conversation uuid;
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null then raise exception 'not authenticated'; end if;
  if p_decision is null or p_decision not in ('accepted','rejected') then raise exception 'invalid decision'; end if;

  select er.* into v_req from public.exchange_requests er where er.id=p_request_id for update;
  if v_req.id is null then raise exception 'request not found'; end if;
  if v_req.status <> 'pending' then raise exception 'request already answered'; end if;

  select l.* into v_listing from public.listings l where l.id=v_req.listing_id for update;
  if v_listing.owner_id <> v_actor then raise exception 'not authorized'; end if;
  if v_listing.status <> 'active' or v_listing.listing_type <> 'exchange' then raise exception 'listing no longer available'; end if;

  if p_decision='accepted' then
    if v_req.offered_week_id is not null then
      update public.weeks set status='reserved'
      where id=v_req.offered_week_id and status='available';
      if not found then raise exception 'offered week no longer available'; end if;
    end if;

    update public.weeks set status='reserved'
    where id=v_listing.week_id and status='available';
    if not found then
      if v_req.offered_week_id is not null then
        update public.weeks set status='available'
        where id=v_req.offered_week_id and status='reserved';
      end if;
      raise exception 'listed week no longer available';
    end if;

    update public.listings l
    set status='closed',updated_at=now()
    where l.status in ('active','paused')
      and (
        l.id=v_listing.id
        or (
          v_req.offered_week_id is not null
          and l.week_id=v_req.offered_week_id
          and l.owner_id=v_req.requester_id
        )
      );

    update public.exchange_requests er
    set status='rejected'
    where er.status='pending' and er.id<>v_req.id
      and er.listing_id in (
        select l.id from public.listings l
        where l.status='closed'
          and (
            l.week_id=v_listing.week_id
            or (
              v_req.offered_week_id is not null
              and l.week_id=v_req.offered_week_id
              and l.owner_id=v_req.requester_id
            )
          )
      );

    update public.rental_bookings rb
    set status='cancelled',updated_at=now()
    where rb.status='pending'
      and rb.listing_id in (
        select l.id from public.listings l
        where l.status='closed'
          and (
            l.week_id=v_listing.week_id
            or (
              v_req.offered_week_id is not null
              and l.week_id=v_req.offered_week_id
              and l.owner_id=v_req.requester_id
            )
          )
      );
  end if;

  update public.exchange_requests
  set status=p_decision
  where id=v_req.id
  returning * into v_req;
  -- The status trigger sends the requester's notification exactly once.

  if p_decision='accepted' then
    v_conversation:=app_private.start_conversation_impl(v_req.requester_id);
    insert into public.messages(conversation_id,sender_id,content,message_type)
    values(v_conversation,v_actor,'Sua solicitação de troca foi aceita! Agora podemos conversar por aqui e combinar os detalhes. ✨','text');
    update public.conversations set updated_at=now() where id=v_conversation;
  end if;

  return v_req;
end;
$function$;

create or replace function app_private.respond_rental_booking_impl(p_booking_id uuid,p_decision text)
returns public.rental_bookings
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.rental_bookings;
  v_listing public.listings;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  if p_decision not in ('confirmed','rejected') then raise exception 'invalid_decision'; end if;

  select * into v_booking from public.rental_bookings where id=p_booking_id for update;
  if not found then raise exception 'booking_not_found'; end if;
  if v_booking.status <> 'pending' then raise exception 'booking_already_answered'; end if;

  select l.* into v_listing from public.listings l where l.id=v_booking.listing_id for update;
  if not found then raise exception 'listing_not_found'; end if;
  if v_listing.owner_id<>v_uid then raise exception 'not_authorized'; end if;
  if v_listing.listing_type<>'rental' or v_listing.status<>'active' then raise exception 'listing_unavailable'; end if;

  if p_decision='confirmed' then
    update public.weeks set status='reserved'
    where id=v_listing.week_id and status='available';
    if not found then raise exception 'week_no_longer_available'; end if;

    update public.listings
    set status='closed',updated_at=now()
    where week_id=v_listing.week_id and status in ('active','paused');

    update public.exchange_requests er
    set status='rejected'
    where er.status='pending'
      and er.listing_id in (
        select l.id from public.listings l
        where l.week_id=v_listing.week_id and l.status='closed'
      );

    update public.rental_bookings rb
    set status='cancelled',updated_at=now()
    where rb.status='pending' and rb.id<>v_booking.id
      and rb.listing_id in (
        select l.id from public.listings l
        where l.week_id=v_listing.week_id and l.status='closed'
      );

    update public.rental_bookings
    set status='confirmed',updated_at=now()
    where id=v_booking.id
    returning * into v_booking;
  else
    update public.rental_bookings
    set status='rejected',updated_at=now()
    where id=v_booking.id
    returning * into v_booking;
  end if;

  -- Status triggers notify the affected users; do not duplicate those notifications.
  return v_booking;
end;
$function$;