
create schema if not exists app_private;

create or replace function app_private.respond_exchange_request_impl(p_request_id uuid, p_decision text)
returns public.exchange_requests
language plpgsql
security definer
set search_path=''
as $$
declare
  v_req public.exchange_requests;
  v_listing public.listings;
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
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

  if v_listing.owner_id <> (select auth.uid()) then raise exception 'not authorized'; end if;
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
    (select auth.uid()),
    'exchange_response',
    case when p_decision='accepted' then 'Sua solicitação de troca foi aceita.' else 'Sua solicitação de troca foi recusada.' end
  );

  return v_req;
end;
$$;

create or replace function public.respond_exchange_request(p_request_id uuid, p_decision text)
returns public.exchange_requests
language sql
security invoker
set search_path='public, pg_temp'
as $$
  select app_private.respond_exchange_request_impl(p_request_id, p_decision);
$$;

create or replace function app_private.cancel_exchange_request_impl(p_request_id uuid)
returns public.exchange_requests
language plpgsql
security definer
set search_path=''
as $$
declare v_req public.exchange_requests;
begin
  if (select auth.uid()) is null then raise exception 'not authenticated'; end if;
  select * into v_req from public.exchange_requests where id=p_request_id for update;
  if v_req.id is null then raise exception 'request not found'; end if;
  if v_req.requester_id <> (select auth.uid()) then raise exception 'not authorized'; end if;
  if v_req.status <> 'pending' then raise exception 'request already answered'; end if;
  update public.exchange_requests set status='cancelled' where id=v_req.id returning * into v_req;
  return v_req;
end;
$$;

create or replace function public.cancel_exchange_request(p_request_id uuid)
returns public.exchange_requests
language sql
security invoker
set search_path='public, pg_temp'
as $$
  select app_private.cancel_exchange_request_impl(p_request_id);
$$;

revoke insert, update, delete on public.exchange_requests from anon, authenticated;
grant select on public.exchange_requests to authenticated;
revoke execute on function public.respond_exchange_request(uuid,text) from public, anon;
revoke execute on function public.cancel_exchange_request(uuid) from public, anon;
grant execute on function public.respond_exchange_request(uuid,text) to authenticated;
grant execute on function public.cancel_exchange_request(uuid) to authenticated;
notify pgrst, 'reload schema';
