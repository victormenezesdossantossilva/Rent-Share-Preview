
create table if not exists app_private.exchange_completion_confirmations (
 request_id uuid not null references public.exchange_requests(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 confirmed_at timestamptz not null default now(),
 primary key(request_id,user_id)
);
create table if not exists app_private.rental_completion_confirmations (
 booking_id uuid not null references public.rental_bookings(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 confirmed_at timestamptz not null default now(),
 primary key(booking_id,user_id)
);
alter table app_private.exchange_completion_confirmations enable row level security;
alter table app_private.rental_completion_confirmations enable row level security;
revoke all on app_private.exchange_completion_confirmations,app_private.rental_completion_confirmations from anon,authenticated;
alter table public.rental_bookings add column if not exists completed_at timestamptz;

create or replace function app_private.confirm_exchange_completion_impl(p_request_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_request public.exchange_requests%rowtype; v_owner uuid; v_count integer;
begin
 if v_uid is null then raise exception 'authentication_required' using errcode='28000'; end if;
 select er.* into v_request from public.exchange_requests er where er.id=p_request_id for update;
 if not found then raise exception 'exchange_request_not_found'; end if;
 select l.owner_id into v_owner from public.listings l where l.id=v_request.listing_id;
 if v_request.status<>'accepted' then raise exception 'exchange_not_accepted'; end if;
 if v_uid not in (v_request.requester_id,v_owner) then raise exception 'not_exchange_participant' using errcode='42501'; end if;
 if v_request.completed_at is not null then return true; end if;
 insert into app_private.exchange_completion_confirmations(request_id,user_id) values(p_request_id,v_uid) on conflict do nothing;
 select count(*) into v_count from app_private.exchange_completion_confirmations where request_id=p_request_id;
 if v_count>=2 then
  update public.exchange_requests set completed_at=coalesce(completed_at,now()) where id=p_request_id;
  return true;
 end if;
 return false;
end;
$$;

create or replace function app_private.confirm_rental_completion_impl(p_booking_id uuid)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_booking public.rental_bookings%rowtype; v_owner uuid; v_count integer;
begin
 if v_uid is null then raise exception 'authentication_required' using errcode='28000'; end if;
 select rb.* into v_booking from public.rental_bookings rb where rb.id=p_booking_id for update;
 if not found then raise exception 'rental_booking_not_found'; end if;
 select l.owner_id into v_owner from public.listings l where l.id=v_booking.listing_id;
 if v_booking.status not in ('confirmed','completed') then raise exception 'rental_not_confirmed'; end if;
 if v_uid not in (v_booking.renter_id,v_owner) then raise exception 'not_rental_participant' using errcode='42501'; end if;
 if v_booking.status='completed' then return true; end if;
 insert into app_private.rental_completion_confirmations(booking_id,user_id) values(p_booking_id,v_uid) on conflict do nothing;
 select count(*) into v_count from app_private.rental_completion_confirmations where booking_id=p_booking_id;
 if v_count>=2 then
  update public.rental_bookings set status='completed',completed_at=coalesce(completed_at,now()),updated_at=now() where id=p_booking_id;
  return true;
 end if;
 return false;
end;
$$;

create or replace function public.confirm_exchange_completion(p_request_id uuid)
returns boolean language sql security invoker set search_path=''
as $$ select app_private.confirm_exchange_completion_impl(p_request_id); $$;
create or replace function public.confirm_rental_completion(p_booking_id uuid)
returns boolean language sql security invoker set search_path=''
as $$ select app_private.confirm_rental_completion_impl(p_booking_id); $$;
revoke all on function public.confirm_exchange_completion(uuid),public.confirm_rental_completion(uuid) from public,anon;
grant execute on function public.confirm_exchange_completion(uuid),public.confirm_rental_completion(uuid) to authenticated;
