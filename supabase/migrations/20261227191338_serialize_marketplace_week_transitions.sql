
CREATE OR REPLACE FUNCTION app_private.lock_marketplace_weeks(p_week_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_week_id uuid;
BEGIN
  FOR v_week_id IN
    SELECT DISTINCT ids.week_id
    FROM pg_catalog.unnest(p_week_ids) AS ids(week_id)
    WHERE ids.week_id IS NOT NULL
    ORDER BY ids.week_id
  LOOP
    PERFORM pg_catalog.pg_advisory_xact_lock(
      pg_catalog.hashtextextended(v_week_id::text, 617203)
    );
  END LOOP;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.lock_marketplace_weeks(uuid[]) FROM PUBLIC, anon, authenticated;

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

  SELECT w.id, w.status
    INTO v_week_id, v_week_status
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

  INSERT INTO public.rental_bookings(listing_id, renter_id, amount, status)
  VALUES (p_listing_id, v_uid, v_listing.price, 'pending')
  RETURNING * INTO v_booking;

  RETURN v_booking;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.respond_rental_booking_impl(p_booking_id uuid, p_decision text)
RETURNS public.rental_bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_booking public.rental_bookings;
  v_listing public.listings;
  v_initial_week_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;
  IF p_decision NOT IN ('confirmed','rejected') THEN
    RAISE EXCEPTION 'invalid_decision';
  END IF;

  SELECT l.week_id INTO v_initial_week_id
  FROM public.rental_bookings rb
  JOIN public.listings l ON l.id = rb.listing_id
  WHERE rb.id = p_booking_id;

  IF NOT FOUND OR v_initial_week_id IS NULL THEN
    RAISE EXCEPTION 'booking_not_found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[v_initial_week_id]);

  SELECT * INTO v_booking
  FROM public.rental_bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'booking_not_found';
  END IF;
  IF v_booking.status <> 'pending' THEN
    RAISE EXCEPTION 'booking_already_answered';
  END IF;

  SELECT * INTO v_listing
  FROM public.listings
  WHERE id = v_booking.listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing_not_found';
  END IF;
  IF v_listing.week_id IS DISTINCT FROM v_initial_week_id THEN
    RAISE EXCEPTION 'listing_changed_retry';
  END IF;
  IF v_listing.owner_id <> v_uid THEN
    RAISE EXCEPTION 'not_authorized';
  END IF;
  IF v_listing.listing_type <> 'rental' OR v_listing.status <> 'active' THEN
    RAISE EXCEPTION 'listing_unavailable';
  END IF;

  IF p_decision = 'confirmed' THEN
    UPDATE public.weeks
    SET status = 'reserved'
    WHERE id = v_listing.week_id AND status = 'available';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'week_no_longer_available';
    END IF;

    UPDATE public.listings
    SET status = 'closed', updated_at = now()
    WHERE week_id = v_listing.week_id AND status IN ('active','paused');

    UPDATE public.exchange_requests er
    SET status = 'rejected'
    WHERE er.status = 'pending'
      AND er.listing_id IN (
        SELECT l.id FROM public.listings l
        WHERE l.week_id = v_listing.week_id AND l.status = 'closed'
      );

    UPDATE public.rental_bookings rb
    SET status = 'cancelled', updated_at = now()
    WHERE rb.status = 'pending' AND rb.id <> v_booking.id
      AND rb.listing_id IN (
        SELECT l.id FROM public.listings l
        WHERE l.week_id = v_listing.week_id AND l.status = 'closed'
      );

    UPDATE public.rental_bookings
    SET status = 'confirmed', updated_at = now()
    WHERE id = v_booking.id
    RETURNING * INTO v_booking;
  ELSE
    UPDATE public.rental_bookings
    SET status = 'rejected', updated_at = now()
    WHERE id = v_booking.id
    RETURNING * INTO v_booking;
  END IF;

  RETURN v_booking;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.respond_exchange_request_impl(p_request_id uuid, p_decision text)
RETURNS public.exchange_requests
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_req public.exchange_requests;
  v_initial_req public.exchange_requests;
  v_listing public.listings;
  v_initial_listing public.listings;
  v_conversation uuid;
  v_actor uuid := (SELECT auth.uid());
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('accepted','rejected') THEN
    RAISE EXCEPTION 'invalid decision';
  END IF;

  SELECT er.* INTO v_initial_req
  FROM public.exchange_requests er
  WHERE er.id = p_request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'request not found';
  END IF;

  SELECT l.* INTO v_initial_listing
  FROM public.listings l
  WHERE l.id = v_initial_req.listing_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing not found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(
    ARRAY[v_initial_listing.week_id, v_initial_req.offered_week_id]
  );

  SELECT er.* INTO v_req
  FROM public.exchange_requests er
  WHERE er.id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'request not found';
  END IF;
  IF v_req.listing_id IS DISTINCT FROM v_initial_req.listing_id
     OR v_req.offered_week_id IS DISTINCT FROM v_initial_req.offered_week_id THEN
    RAISE EXCEPTION 'request_changed_retry';
  END IF;
  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'request already answered';
  END IF;

  SELECT l.* INTO v_listing
  FROM public.listings l
  WHERE l.id = v_req.listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing not found';
  END IF;
  IF v_listing.week_id IS DISTINCT FROM v_initial_listing.week_id THEN
    RAISE EXCEPTION 'listing_changed_retry';
  END IF;
  IF v_listing.owner_id <> v_actor THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF v_listing.status <> 'active' OR v_listing.listing_type <> 'exchange' THEN
    RAISE EXCEPTION 'listing no longer available';
  END IF;

  IF p_decision = 'accepted' THEN
    IF v_req.offered_week_id IS NOT NULL THEN
      UPDATE public.weeks SET status = 'reserved'
      WHERE id = v_req.offered_week_id AND status = 'available';
      IF NOT FOUND THEN
        RAISE EXCEPTION 'offered week no longer available';
      END IF;
    END IF;

    UPDATE public.weeks SET status = 'reserved'
    WHERE id = v_listing.week_id AND status = 'available';
    IF NOT FOUND THEN
      RAISE EXCEPTION 'listed week no longer available';
    END IF;

    UPDATE public.listings l
    SET status = 'closed', updated_at = now()
    WHERE l.status IN ('active','paused')
      AND (
        l.id = v_listing.id
        OR (
          v_req.offered_week_id IS NOT NULL
          AND l.week_id = v_req.offered_week_id
          AND l.owner_id = v_req.requester_id
        )
      );

    UPDATE public.exchange_requests er
    SET status = 'rejected'
    WHERE er.status = 'pending' AND er.id <> v_req.id
      AND er.listing_id IN (
        SELECT l.id FROM public.listings l
        WHERE l.status = 'closed'
          AND (
            l.week_id = v_listing.week_id
            OR (
              v_req.offered_week_id IS NOT NULL
              AND l.week_id = v_req.offered_week_id
              AND l.owner_id = v_req.requester_id
            )
          )
      );

    UPDATE public.rental_bookings rb
    SET status = 'cancelled', updated_at = now()
    WHERE rb.status = 'pending'
      AND rb.listing_id IN (
        SELECT l.id FROM public.listings l
        WHERE l.status = 'closed'
          AND (
            l.week_id = v_listing.week_id
            OR (
              v_req.offered_week_id IS NOT NULL
              AND l.week_id = v_req.offered_week_id
              AND l.owner_id = v_req.requester_id
            )
          )
      );
  END IF;

  UPDATE public.exchange_requests
  SET status = p_decision
  WHERE id = v_req.id
  RETURNING * INTO v_req;

  IF p_decision = 'accepted' THEN
    v_conversation := app_private.start_conversation_impl(v_req.requester_id);
    INSERT INTO public.messages(conversation_id, sender_id, content, message_type)
    VALUES (
      v_conversation,
      v_actor,
      'Sua solicitação de troca foi aceita! Agora podemos conversar por aqui e combinar os detalhes. ✨',
      'text'
    );
    UPDATE public.conversations
    SET updated_at = now()
    WHERE id = v_conversation;
  END IF;

  RETURN v_req;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.set_week_status_impl(p_week_id uuid, p_status text)
RETURNS public.weeks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_week public.weeks;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;
  IF p_status NOT IN ('available','reserved') THEN
    RAISE EXCEPTION 'invalid_week_status';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[p_week_id]);

  SELECT w.* INTO v_week
  FROM public.weeks w
  JOIN public.ownerships o ON o.id = w.ownership_id
  WHERE w.id = p_week_id AND o.owner_id = v_uid
  FOR UPDATE OF w;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'week_not_found_or_not_owned';
  END IF;

  IF p_status = 'available' THEN
    IF EXISTS (
      SELECT 1
      FROM public.listings l
      JOIN public.rental_bookings rb ON rb.listing_id = l.id
      WHERE l.week_id = p_week_id AND rb.status = 'confirmed'
    ) OR EXISTS (
      SELECT 1
      FROM public.listings l
      JOIN public.exchange_requests er ON er.listing_id = l.id
      WHERE l.week_id = p_week_id AND er.status = 'accepted'
    ) THEN
      RAISE EXCEPTION 'week_committed_cannot_reopen';
    END IF;
  END IF;

  IF p_status = 'reserved' AND EXISTS (
    SELECT 1
    FROM public.listings l
    LEFT JOIN public.rental_bookings rb ON rb.listing_id = l.id AND rb.status = 'pending'
    LEFT JOIN public.exchange_requests er ON er.listing_id = l.id AND er.status = 'pending'
    WHERE l.week_id = p_week_id AND l.status = 'active'
      AND (rb.id IS NOT NULL OR er.id IS NOT NULL)
  ) THEN
    RAISE EXCEPTION 'pending_requests_must_be_resolved_first';
  END IF;

  UPDATE public.weeks
  SET status = p_status
  WHERE id = p_week_id
  RETURNING * INTO v_week;

  IF p_status = 'reserved' THEN
    UPDATE public.listings
    SET status = 'closed'
    WHERE week_id = p_week_id AND status = 'active';
  END IF;

  RETURN v_week;
END;
$function$;
