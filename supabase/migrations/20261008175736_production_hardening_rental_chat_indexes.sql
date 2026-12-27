
create schema if not exists app_private;

drop function if exists public.create_rental_booking(uuid);
drop function if exists public.start_conversation(uuid);
drop function if exists public.touch_conversation(uuid);

create or replace function app_private.create_rental_booking_impl(p_listing_id uuid)
returns public.rental_bookings
language plpgsql
security definer
set search_path=''
as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.listings;
  v_booking public.rental_bookings;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  select * into v_listing from public.listings where id=p_listing_id for update;
  if not found then raise exception 'listing_not_found'; end if;
  if v_listing.status <> 'active' or v_listing.listing_type <> 'rental' then raise exception 'listing_unavailable'; end if;
  if v_listing.owner_id = v_uid then raise exception 'cannot_rent_own_listing'; end if;
  if v_listing.price is null or v_listing.price < 0 then raise exception 'invalid_listing_price'; end if;
  if exists(select 1 from public.rental_bookings rb where rb.listing_id=p_listing_id and rb.status in ('pending','confirmed')) then
    raise exception 'listing_already_booked';
  end if;
  insert into public.rental_bookings(listing_id,renter_id,amount,status)
  values(p_listing_id,v_uid,v_listing.price,'pending')
  returning * into v_booking;
  insert into public.notifications(user_id,actor_id,type,message)
  values(v_listing.owner_id,v_uid,'rental_request','Nova solicitação de aluguel para "'||coalesce(v_listing.title,'sua semana')||'"');
  return v_booking;
end $$;

create or replace function public.create_rental_booking(p_listing_id uuid)
returns public.rental_bookings
language sql
security invoker
set search_path=''
as $$ select app_private.create_rental_booking_impl(p_listing_id) $$;

create or replace function app_private.start_conversation_impl(p_other_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path=''
as $$
declare
  v_uid uuid := auth.uid();
  v_conversation uuid;
begin
  if v_uid is null then raise exception 'authentication_required'; end if;
  if p_other_user_id is null or p_other_user_id=v_uid then raise exception 'invalid_recipient'; end if;
  if not exists(select 1 from public.profiles where id=p_other_user_id) then raise exception 'recipient_not_found'; end if;
  select cm1.conversation_id into v_conversation
  from public.conversation_members cm1
  join public.conversation_members cm2 on cm2.conversation_id=cm1.conversation_id
  where cm1.user_id=v_uid and cm2.user_id=p_other_user_id
    and (select count(*) from public.conversation_members x where x.conversation_id=cm1.conversation_id)=2
  limit 1;
  if v_conversation is null then
    insert into public.conversations default values returning id into v_conversation;
    insert into public.conversation_members(conversation_id,user_id)
    values(v_conversation,v_uid),(v_conversation,p_other_user_id);
  end if;
  return v_conversation;
end $$;

create or replace function public.start_conversation(p_other_user_id uuid)
returns uuid
language sql
security invoker
set search_path=''
as $$ select app_private.start_conversation_impl(p_other_user_id) $$;

create or replace function app_private.touch_conversation_impl(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path=''
as $$
begin
  if auth.uid() is null then raise exception 'authentication_required'; end if;
  if not exists(select 1 from public.conversation_members where conversation_id=p_conversation_id and user_id=auth.uid()) then
    raise exception 'not_a_member';
  end if;
  update public.conversations set updated_at=now() where id=p_conversation_id;
end $$;

create or replace function public.touch_conversation(p_conversation_id uuid)
returns void
language sql
security invoker
set search_path=''
as $$ select app_private.touch_conversation_impl(p_conversation_id) $$;

revoke all on function app_private.create_rental_booking_impl(uuid) from public, anon, authenticated;
revoke all on function app_private.start_conversation_impl(uuid) from public, anon, authenticated;
revoke all on function app_private.touch_conversation_impl(uuid) from public, anon, authenticated;

grant execute on function public.create_rental_booking(uuid) to authenticated;
grant execute on function public.start_conversation(uuid) to authenticated;
grant execute on function public.touch_conversation(uuid) to authenticated;

create index if not exists conversation_members_user_id_idx on public.conversation_members(user_id);
create index if not exists messages_sender_id_idx on public.messages(sender_id);
create index if not exists exchange_requests_offered_week_id_idx on public.exchange_requests(offered_week_id);
create index if not exists exchange_requests_requester_id_idx on public.exchange_requests(requester_id);
create index if not exists rental_bookings_renter_id_idx on public.rental_bookings(renter_id);
create index if not exists notifications_actor_id_idx on public.notifications(actor_id);
create index if not exists notifications_post_id_idx on public.notifications(post_id);
create index if not exists comments_author_id_idx on public.comments(author_id);
create index if not exists posts_resort_id_idx on public.posts(resort_id);
create index if not exists listings_week_id_idx on public.listings(week_id);
create index if not exists user_events_resort_id_idx on public.user_events(resort_id);
