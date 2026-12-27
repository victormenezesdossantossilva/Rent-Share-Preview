
CREATE OR REPLACE FUNCTION app_private.respond_rental_booking_impl(p_booking_id uuid, p_decision text)
RETURNS public.rental_bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_booking public.rental_bookings;
  v_listing public.listings;
  v_week_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'authentication_required'; END IF;
  IF p_decision NOT IN ('confirmed','rejected') THEN RAISE EXCEPTION 'invalid_decision'; END IF;

  SELECT * INTO v_booking
  FROM public.rental_bookings
  WHERE id = p_booking_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'booking_not_found'; END IF;
  IF v_booking.status <> 'pending' THEN RAISE EXCEPTION 'booking_already_answered'; END IF;

  SELECT l.* INTO v_listing
  FROM public.listings l
  WHERE l.id = v_booking.listing_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'listing_not_found'; END IF;
  IF v_listing.owner_id <> v_uid THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF v_listing.listing_type <> 'rental' OR v_listing.status <> 'active' THEN
    RAISE EXCEPTION 'listing_unavailable';
  END IF;

  IF p_decision = 'confirmed' THEN
    UPDATE public.weeks
      SET status = 'reserved'
      WHERE id = v_listing.week_id AND status = 'available';
    IF NOT FOUND THEN RAISE EXCEPTION 'week_no_longer_available'; END IF;
    UPDATE public.listings SET status = 'closed' WHERE id = v_listing.id;
  END IF;

  UPDATE public.rental_bookings
    SET status = p_decision
    WHERE id = v_booking.id
    RETURNING * INTO v_booking;

  INSERT INTO public.notifications(user_id, actor_id, type, message)
  VALUES (
    v_booking.renter_id,
    v_uid,
    'rental_response',
    CASE WHEN p_decision = 'confirmed'
      THEN 'Sua solicitação de aluguel foi aceita.'
      ELSE 'Sua solicitação de aluguel foi recusada.'
    END
  );

  RETURN v_booking;
END;
$function$;

REVOKE EXECUTE ON FUNCTION app_private.respond_rental_booking_impl(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.respond_rental_booking(p_booking_id uuid, p_decision text)
RETURNS public.rental_bookings
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT app_private.respond_rental_booking_impl(p_booking_id, p_decision);
$function$;

REVOKE EXECUTE ON FUNCTION public.respond_rental_booking(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_rental_booking(uuid, text) TO authenticated;
