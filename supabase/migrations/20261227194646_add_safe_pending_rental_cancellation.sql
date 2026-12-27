
CREATE OR REPLACE FUNCTION app_private.cancel_rental_booking_impl(p_booking_id uuid)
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
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;

  SELECT l.week_id INTO v_initial_week_id
  FROM public.rental_bookings rb
  JOIN public.listings l ON l.id=rb.listing_id
  WHERE rb.id=p_booking_id;

  IF NOT FOUND OR v_initial_week_id IS NULL THEN
    RAISE EXCEPTION 'booking_not_found';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[v_initial_week_id]);

  SELECT * INTO v_booking
  FROM public.rental_bookings
  WHERE id=p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'booking_not_found';
  END IF;
  IF v_booking.renter_id <> v_uid THEN
    RAISE EXCEPTION 'not_authorized' USING errcode='42501';
  END IF;
  IF v_booking.status <> 'pending' THEN
    RAISE EXCEPTION 'booking_not_cancellable_after_confirmation';
  END IF;

  SELECT * INTO v_listing
  FROM public.listings
  WHERE id=v_booking.listing_id
  FOR UPDATE;

  IF NOT FOUND OR v_listing.week_id IS DISTINCT FROM v_initial_week_id THEN
    RAISE EXCEPTION 'listing_changed_retry';
  END IF;

  UPDATE public.rental_bookings
  SET status='cancelled',updated_at=now()
  WHERE id=p_booking_id
  RETURNING * INTO v_booking;

  RETURN v_booking;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.cancel_rental_booking_impl(uuid)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.cancel_rental_booking_impl(uuid)
TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_rental_booking(p_booking_id uuid)
RETURNS public.rental_bookings
LANGUAGE sql
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT app_private.cancel_rental_booking_impl(p_booking_id);
$function$;

REVOKE ALL ON FUNCTION public.cancel_rental_booking(uuid)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_rental_booking(uuid)
TO authenticated;

CREATE OR REPLACE FUNCTION app_private.notify_rental_cancellation_to_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_owner_id uuid;
BEGIN
  IF OLD.status='pending'
     AND NEW.status='cancelled'
     AND auth.uid()=NEW.renter_id THEN
    SELECT l.owner_id INTO v_owner_id
    FROM public.listings l
    WHERE l.id=NEW.listing_id;

    IF v_owner_id IS NOT NULL AND v_owner_id<>NEW.renter_id THEN
      INSERT INTO public.notifications(user_id,actor_id,type,message)
      VALUES(
        v_owner_id,
        NEW.renter_id,
        'rental_status',
        'Um viajante cancelou uma solicitação de aluguel.'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS rental_cancelled_owner_notification
ON public.rental_bookings;

CREATE TRIGGER rental_cancelled_owner_notification
AFTER UPDATE OF status ON public.rental_bookings
FOR EACH ROW
EXECUTE FUNCTION app_private.notify_rental_cancellation_to_owner();
