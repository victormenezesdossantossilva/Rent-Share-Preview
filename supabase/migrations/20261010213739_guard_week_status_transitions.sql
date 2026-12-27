
CREATE OR REPLACE FUNCTION app_private.set_week_status_impl(p_week_id uuid, p_status text)
RETURNS public.weeks
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_week public.weeks;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'authentication_required'; END IF;
  IF p_status NOT IN ('available','reserved') THEN RAISE EXCEPTION 'invalid_week_status'; END IF;

  SELECT w.* INTO v_week
  FROM public.weeks w
  JOIN public.ownerships o ON o.id = w.ownership_id
  WHERE w.id = p_week_id AND o.owner_id = v_uid
  FOR UPDATE OF w;
  IF NOT FOUND THEN RAISE EXCEPTION 'week_not_found_or_not_owned'; END IF;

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

  UPDATE public.weeks SET status = p_status WHERE id = p_week_id RETURNING * INTO v_week;
  IF p_status = 'reserved' THEN
    UPDATE public.listings SET status = 'closed' WHERE week_id = p_week_id AND status = 'active';
  END IF;
  RETURN v_week;
END;
$function$;

REVOKE EXECUTE ON FUNCTION app_private.set_week_status_impl(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE UPDATE ON public.weeks FROM authenticated;

CREATE OR REPLACE FUNCTION public.set_week_status(p_week_id uuid, p_status text)
RETURNS public.weeks
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT app_private.set_week_status_impl(p_week_id, p_status);
$function$;

REVOKE EXECUTE ON FUNCTION public.set_week_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_week_status(uuid, text) TO authenticated;
