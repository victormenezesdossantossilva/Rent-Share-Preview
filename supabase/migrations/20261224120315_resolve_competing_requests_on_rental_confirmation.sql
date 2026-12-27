create or replace function app_private.respond_rental_booking_impl(p_booking_id uuid, p_decision text)
returns public.rental_bookings
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.rental_bookings;
  v_listing public.listings;
  v_week_id uuid;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  if p_decision not in ('confirmed','rejected') then raise exception 'invalid_decision'; end if;

  select * into v_booking
  from public.rental_bookings
  where id = p_booking_id
  for update;
  if not found then raise exception 'booking_not_found'; end if;
  if v_booking.status <> 'pending' then raise exception 'booking_already_answered'; end if;

  select l.* into v_listing
  from public.listings l
  where l.id = v_booking.listing_id
  for update;
  if not found then raise exception 'listing_not_found'; end if;
  if v_listing.owner_id <> v_uid then raise exception 'not_authorized'; end if;
  if v_listing.listing_type <> 'rental' or v_listing.status <> 'active' then
    raise exception 'listing_unavailable';
  end if;

  if p_decision = 'confirmed' then
    update public.weeks
      set status = 'reserved'
      where id = v_listing.week_id and status = 'available';
    if not found then raise exception 'week_no_longer_available'; end if;

    with closed_listings as (
      update public.listings
      set status = 'closed', updated_at = now()
      where week_id = v_listing.week_id
        and status in ('active','paused')
      returning id
    ),
    rejected_exchanges as (
      update public.exchange_requests
      set status = 'rejected'
      where status = 'pending'
        and listing_id in (select id from closed_listings)
      returning requester_id
    ),
    cancelled_rentals as (
      update public.rental_bookings
      set status = 'cancelled', updated_at = now()
      where status = 'pending'
        and id <> v_booking.id
        and listing_id in (select id from closed_listings)
      returning renter_id
    ),
    affected_users as (
      select distinct requester_id as user_id, 'exchange_response'::text as type
      from rejected_exchanges
      union
      select distinct renter_id as user_id, 'booking'::text as type
      from cancelled_rentals
    )
    insert into public.notifications(user_id, actor_id, type, message)
    select user_id, v_uid, type,
      case when type = 'exchange_response'
        then 'Esta oferta de troca foi encerrada porque a semana foi alugada.'
        else 'Seu pedido de aluguel foi cancelado porque a semana foi reservada para outra solicitação.'
      end
    from affected_users
    where user_id <> v_uid;

    update public.rental_bookings
      set status = 'confirmed', updated_at = now()
      where id = v_booking.id
      returning * into v_booking;
  else
    update public.rental_bookings
      set status = 'rejected', updated_at = now()
      where id = v_booking.id
      returning * into v_booking;
  end if;

  insert into public.notifications(user_id, actor_id, type, message)
  values (
    v_booking.renter_id,
    v_uid,
    'rental_response',
    case when p_decision = 'confirmed'
      then 'Sua solicitação de aluguel foi aceita.'
      else 'Sua solicitação de aluguel foi recusada.'
    end
  );

  return v_booking;
end;
$function$;