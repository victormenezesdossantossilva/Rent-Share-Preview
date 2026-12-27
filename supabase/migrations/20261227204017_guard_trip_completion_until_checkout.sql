-- Persist rental dates and prevent completion/reviews before the stay has ended.
CREATE OR REPLACE FUNCTION app_private.has_stay_checkout_passed(p_end_date date, p_country text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT CASE
    WHEN p_end_date IS NULL THEN false
    WHEN lower(btrim(coalesce(p_country, ''))) IN ('br', 'brasil', 'brazil')
      THEN (now() AT TIME ZONE 'America/Sao_Paulo')::date > p_end_date
    ELSE (now() AT TIME ZONE 'UTC')::date > p_end_date
  END;
$function$;

REVOKE ALL ON FUNCTION app_private.has_stay_checkout_passed(date, text)
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION app_private.create_rental_booking_impl(p_listing_id uuid)
RETURNS public.rental_bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_listing public.listings;
  v_booking public.rental_bookings;
  v_week_id uuid;
  v_initial_week_id uuid;
  v_week_status text;
  v_start_date date;
  v_end_date date;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;

  SELECT l.week_id INTO v_initial_week_id
  FROM public.listings l
  WHERE l.id = p_listing_id;

  IF NOT FOUND OR v_initial_week_id IS NULL THEN
    RAISE EXCEPTION 'listing_not_found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[v_initial_week_id]);

  SELECT * INTO v_listing
  FROM public.listings
  WHERE id = p_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing_not_found';
  END IF;

  IF v_listing.week_id IS DISTINCT FROM v_initial_week_id THEN
    RAISE EXCEPTION 'listing_changed_retry';
  END IF;

  IF v_listing.status <> 'active' OR v_listing.listing_type <> 'rental' THEN
    RAISE EXCEPTION 'listing_unavailable';
  END IF;

  IF v_listing.owner_id = v_uid THEN
    RAISE EXCEPTION 'cannot_rent_own_listing';
  END IF;

  IF v_listing.price IS NULL OR v_listing.price < 0 THEN
    RAISE EXCEPTION 'invalid_listing_price';
  END IF;

  SELECT w.id, w.status, w.start_date, w.end_date
    INTO v_week_id, v_week_status, v_start_date, v_end_date
  FROM public.weeks w
  JOIN public.ownerships o ON o.id = w.ownership_id
  WHERE w.id = v_listing.week_id
    AND o.owner_id = v_listing.owner_id
  FOR UPDATE OF w;

  IF v_week_id IS NULL OR v_week_status IS DISTINCT FROM 'available' THEN
    RAISE EXCEPTION 'listing_unavailable';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.rental_bookings rb
    JOIN public.listings booked_listing ON booked_listing.id = rb.listing_id
    WHERE booked_listing.week_id = v_week_id
      AND rb.status IN ('pending', 'confirmed')
  ) THEN
    RAISE EXCEPTION 'week_already_booked';
  END IF;

  INSERT INTO public.rental_bookings(
    listing_id, renter_id, amount, status, start_date, end_date
  )
  VALUES (
    p_listing_id, v_uid, v_listing.price, 'pending', v_start_date, v_end_date
  )
  RETURNING * INTO v_booking;

  RETURN v_booking;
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
  v_week_end_date date;
  v_resort_country text;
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

  SELECT w.end_date, r.country
    INTO v_week_end_date, v_resort_country
  FROM public.weeks w
  JOIN public.ownerships o ON o.id = w.ownership_id
  JOIN public.resorts r ON r.id = o.resort_id
  WHERE w.id = v_listing.week_id;

  IF NOT FOUND OR NOT app_private.has_stay_checkout_passed(
    coalesce(v_booking.end_date, v_week_end_date), v_resort_country
  ) THEN
    RAISE EXCEPTION 'stay_not_finished_yet' USING ERRCODE='22023';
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
  v_initial_offered_week_id uuid;
  v_target_end_date date;
  v_target_country text;
  v_offered_end_date date;
  v_offered_country text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;

  SELECT l.week_id, er.offered_week_id
    INTO v_initial_week_id, v_initial_offered_week_id
  FROM public.exchange_requests er
  JOIN public.listings l ON l.id = er.listing_id
  WHERE er.id = p_request_id;

  IF NOT FOUND OR v_initial_week_id IS NULL THEN
    RAISE EXCEPTION 'exchange_request_not_found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(
    ARRAY[v_initial_week_id, v_initial_offered_week_id]
  );

  SELECT * INTO v_request
  FROM public.exchange_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'exchange_request_not_found';
  END IF;
  IF v_request.offered_week_id IS DISTINCT FROM v_initial_offered_week_id THEN
    RAISE EXCEPTION 'request_changed_retry';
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

  SELECT w.end_date, r.country
    INTO v_target_end_date, v_target_country
  FROM public.weeks w
  JOIN public.ownerships o ON o.id = w.ownership_id
  JOIN public.resorts r ON r.id = o.resort_id
  WHERE w.id = v_listing.week_id;

  IF NOT FOUND OR NOT app_private.has_stay_checkout_passed(v_target_end_date, v_target_country) THEN
    RAISE EXCEPTION 'stay_not_finished_yet' USING ERRCODE='22023';
  END IF;

  IF v_request.offered_week_id IS NOT NULL THEN
    SELECT w.end_date, r.country
      INTO v_offered_end_date, v_offered_country
    FROM public.weeks w
    JOIN public.ownerships o ON o.id = w.ownership_id
    JOIN public.resorts r ON r.id = o.resort_id
    WHERE w.id = v_request.offered_week_id;

    IF NOT FOUND OR NOT app_private.has_stay_checkout_passed(v_offered_end_date, v_offered_country) THEN
      RAISE EXCEPTION 'offered_stay_not_finished_yet' USING ERRCODE='22023';
    END IF;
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

DROP TRIGGER IF EXISTS weeks_mark_exchange_stays_completed ON public.weeks;
DROP FUNCTION IF EXISTS app_private.mark_exchange_stays_completed();
