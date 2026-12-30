-- Week rentals use BRL. Other stay types and their rate currencies are separate.
-- Preserve the original RPC for clients that predate quoted rentals.
begin;
create function public.create_quoted_rental_booking(
  p_listing_id uuid, p_expected_price numeric, p_start_date date, p_end_date date
) returns public.rental_bookings
language plpgsql security definer set search_path='' as $$
declare
  week_key uuid;
  result public.rental_bookings;
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if p_expected_price is null or p_expected_price < 0 or p_expected_price >= 'Infinity'::numeric
     or round(p_expected_price,2) <> p_expected_price
     or p_start_date is null or p_end_date is null or p_end_date <= p_start_date
     or not isfinite(p_start_date) or not isfinite(p_end_date)
  then raise exception 'invalid_rental_quote'; end if;

  -- Take the same locks in the same order as the existing rental flow.
  select l.week_id into week_key from public.listings l where l.id=p_listing_id;
  if week_key is null then raise exception 'listing_not_found'; end if;
  perform app_private.lock_marketplace_weeks(array[week_key]);
  perform 1 from public.listings l where l.id=p_listing_id and l.week_id=week_key
    and l.currency='BRL' and l.price=p_expected_price for update;
  if not found then raise exception 'rental_quote_changed'; end if;
  perform 1 from public.weeks w where w.id=week_key
    and w.start_date=p_start_date and w.end_date=p_end_date for update;
  if not found then raise exception 'rental_quote_changed'; end if;

  -- Reuse ownership, availability, overlap, notification and booking rules.
  result := app_private.create_rental_booking_impl(p_listing_id);
  if result.amount is distinct from p_expected_price
     or result.start_date is distinct from p_start_date
     or result.end_date is distinct from p_end_date then
    raise exception 'rental_quote_changed';
  end if;
  return result;
end $$;
revoke all on function public.create_quoted_rental_booking(uuid,numeric,date,date) from public,anon,authenticated;
grant execute on function public.create_quoted_rental_booking(uuid,numeric,date,date) to authenticated;
commit;
