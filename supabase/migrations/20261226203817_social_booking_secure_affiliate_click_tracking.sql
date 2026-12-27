
ALTER TABLE app_private.social_booking_credit_clicks
  ADD COLUMN IF NOT EXISTS idempotency_key text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'social_booking_clicks_user_idempotency_unique'
      AND conrelid = 'app_private.social_booking_credit_clicks'::regclass
  ) THEN
    ALTER TABLE app_private.social_booking_credit_clicks
      ADD CONSTRAINT social_booking_clicks_user_idempotency_unique UNIQUE (user_id, idempotency_key);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.swapstay_track_affiliate_click(
  p_listing_id uuid,
  p_provider text,
  p_idempotency_key text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_click_ref uuid;
  v_allowed integer;
  v_listing_owner uuid;
  v_listing_status text;
  v_week_status text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '28000';
  END IF;

  IF p_idempotency_key IS NULL OR length(p_idempotency_key) < 16 OR length(p_idempotency_key) > 128 THEN
    RAISE EXCEPTION 'invalid_idempotency_key' USING ERRCODE = '22023';
  END IF;

  IF p_provider IS NULL OR p_provider !~ '^[a-z0-9_-]{2,40}$' THEN
    RAISE EXCEPTION 'invalid_provider' USING ERRCODE = '22023';
  END IF;

  SELECT c.click_ref INTO v_click_ref
  FROM app_private.social_booking_credit_clicks c
  WHERE c.user_id = v_user_id AND c.idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN v_click_ref;
  END IF;

  SELECT l.owner_id, l.status, w.status
    INTO v_listing_owner, v_listing_status, v_week_status
  FROM public.listings l
  LEFT JOIN public.weeks w ON w.id = l.week_id
  WHERE l.id = p_listing_id;

  IF NOT FOUND OR v_listing_status <> 'active'
     OR (v_week_status IS NOT NULL AND v_week_status <> 'available') THEN
    RAISE EXCEPTION 'listing_not_available' USING ERRCODE = 'P0002';
  END IF;

  IF v_listing_owner = v_user_id THEN
    RAISE EXCEPTION 'self_referral_not_allowed' USING ERRCODE = '42501';
  END IF;

  INSERT INTO app_private.api_rate_limits (user_id, action, window_start, request_count)
  VALUES (v_user_id, 'affiliate_click', date_trunc('minute', now()), 1)
  ON CONFLICT (user_id, action, window_start)
  DO UPDATE SET request_count = app_private.api_rate_limits.request_count + 1
  WHERE app_private.api_rate_limits.request_count < 20
  RETURNING request_count INTO v_allowed;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'affiliate_click_rate_limited' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO app_private.social_booking_credit_clicks
    (user_id, listing_id, provider, idempotency_key, status, metadata)
  VALUES
    (v_user_id, p_listing_id, p_provider, p_idempotency_key, 'recorded',
     jsonb_build_object('source', 'swapstay_social_booking'))
  ON CONFLICT (user_id, idempotency_key) DO NOTHING
  RETURNING click_ref INTO v_click_ref;

  IF v_click_ref IS NULL THEN
    SELECT c.click_ref INTO v_click_ref
    FROM app_private.social_booking_credit_clicks c
    WHERE c.user_id = v_user_id AND c.idempotency_key = p_idempotency_key;
  END IF;

  RETURN v_click_ref;
END;
$$;

REVOKE ALL ON FUNCTION public.swapstay_track_affiliate_click(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.swapstay_track_affiliate_click(uuid, text, text) TO authenticated;
