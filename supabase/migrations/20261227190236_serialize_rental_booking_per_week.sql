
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
  v_week_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required';
  END IF;

  -- Serialize attempts against the same listing.
  SELECT * INTO v_listing
  FROM public.listings
  WHERE id = p_listing_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'listing_not_found';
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

  -- Lock the underlying week, not just the listing. Multiple listings must
  -- never create simultaneous pending/confirmed bookings for one week.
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

  -- Check every listing attached to this week after acquiring the week lock.
  -- The lock serializes concurrent requests even when duplicate listings exist.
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
