drop policy if exists exchange_parties_update on public.exchange_requests;
drop policy if exists requesters_create_exchange on public.exchange_requests;
drop policy if exists booking_parties_update on public.rental_bookings;
drop policy if exists renters_create_bookings on public.rental_bookings;

revoke insert, update, delete on table public.exchange_requests from anon, authenticated;
revoke insert, update, delete on table public.rental_bookings from anon, authenticated;

grant select on table public.exchange_requests to authenticated;
grant select on table public.rental_bookings to authenticated;