
CREATE OR REPLACE FUNCTION app_private.cancel_exchange_request_impl(p_request_id uuid)
RETURNS public.exchange_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_req public.exchange_requests;
  v_initial_listing_id uuid;
  v_initial_week_id uuid;
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT er.listing_id, l.week_id
    INTO v_initial_listing_id, v_initial_week_id
  FROM public.exchange_requests er
  JOIN public.listings l ON l.id = er.listing_id
  WHERE er.id = p_request_id;

  IF NOT FOUND OR v_initial_week_id IS NULL THEN
    RAISE EXCEPTION 'request not found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[v_initial_week_id]);

  SELECT * INTO v_req
  FROM public.exchange_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'request not found';
  END IF;
  IF v_req.listing_id IS DISTINCT FROM v_initial_listing_id THEN
    RAISE EXCEPTION 'request_changed_retry';
  END IF;
  IF v_req.requester_id <> v_uid THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'request already answered';
  END IF;

  UPDATE public.exchange_requests
  SET status = 'cancelled'
  WHERE id = v_req.id
  RETURNING * INTO v_req;

  RETURN v_req;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.confirm_exchange_completion_impl(p_request_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_request public.exchange_requests;
  v_listing public.listings;
  v_count integer;
  v_initial_week_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;

  SELECT l.week_id INTO v_initial_week_id
  FROM public.exchange_requests er
  JOIN public.listings l ON l.id = er.listing_id
  WHERE er.id = p_request_id;

  IF NOT FOUND OR v_initial_week_id IS NULL THEN
    RAISE EXCEPTION 'exchange_request_not_found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[v_initial_week_id]);

  SELECT * INTO v_request
  FROM public.exchange_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'exchange_request_not_found';
  END IF;

  SELECT * INTO v_listing
  FROM public.listings
  WHERE id = v_request.listing_id;

  IF NOT FOUND OR v_listing.week_id IS DISTINCT FROM v_initial_week_id THEN
    RAISE EXCEPTION 'listing_changed_retry';
  END IF;
  IF v_request.status <> 'accepted' THEN
    RAISE EXCEPTION 'exchange_not_accepted';
  END IF;
  IF v_uid NOT IN (v_request.requester_id, v_listing.owner_id) THEN
    RAISE EXCEPTION 'not_exchange_participant' USING errcode='42501';
  END IF;
  IF v_request.completed_at IS NOT NULL THEN
    RETURN true;
  END IF;

  INSERT INTO app_private.exchange_completion_confirmations(request_id,user_id)
  VALUES (p_request_id,v_uid)
  ON CONFLICT DO NOTHING;

  SELECT count(*) INTO v_count
  FROM app_private.exchange_completion_confirmations
  WHERE request_id = p_request_id;

  IF v_count >= 2 THEN
    UPDATE public.exchange_requests
    SET completed_at = coalesce(completed_at,now())
    WHERE id = p_request_id;
    RETURN true;
  END IF;

  RETURN false;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.confirm_rental_completion_impl(p_booking_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_booking public.rental_bookings;
  v_listing public.listings;
  v_count integer;
  v_initial_week_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;

  SELECT l.week_id INTO v_initial_week_id
  FROM public.rental_bookings rb
  JOIN public.listings l ON l.id = rb.listing_id
  WHERE rb.id = p_booking_id;

  IF NOT FOUND OR v_initial_week_id IS NULL THEN
    RAISE EXCEPTION 'rental_booking_not_found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[v_initial_week_id]);

  SELECT * INTO v_booking
  FROM public.rental_bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'rental_booking_not_found';
  END IF;

  SELECT * INTO v_listing
  FROM public.listings
  WHERE id = v_booking.listing_id;

  IF NOT FOUND OR v_listing.week_id IS DISTINCT FROM v_initial_week_id THEN
    RAISE EXCEPTION 'listing_changed_retry';
  END IF;
  IF v_booking.status NOT IN ('confirmed','completed') THEN
    RAISE EXCEPTION 'rental_not_confirmed';
  END IF;
  IF v_uid NOT IN (v_booking.renter_id,v_listing.owner_id) THEN
    RAISE EXCEPTION 'not_rental_participant' USING errcode='42501';
  END IF;
  IF v_booking.status = 'completed' THEN
    RETURN true;
  END IF;

  INSERT INTO app_private.rental_completion_confirmations(booking_id,user_id)
  VALUES (p_booking_id,v_uid)
  ON CONFLICT DO NOTHING;

  SELECT count(*) INTO v_count
  FROM app_private.rental_completion_confirmations
  WHERE booking_id = p_booking_id;

  IF v_count >= 2 THEN
    UPDATE public.rental_bookings
    SET status = 'completed',
        completed_at = coalesce(completed_at,now()),
        updated_at = now()
    WHERE id = p_booking_id;
    RETURN true;
  END IF;

  RETURN false;
END;
$function$;

CREATE INDEX IF NOT EXISTS club_weekly_highlights_author_id_idx
ON app_private.club_weekly_highlights(author_id);
