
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
  v_existing_listing uuid;
  v_existing_provider text;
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

  SELECT c.click_ref, c.listing_id, c.provider
    INTO v_click_ref, v_existing_listing, v_existing_provider
  FROM app_private.social_booking_credit_clicks c
  WHERE c.user_id = v_user_id AND c.idempotency_key = p_idempotency_key;
  IF FOUND THEN
    IF v_existing_listing <> p_listing_id OR v_existing_provider <> p_provider THEN
      RAISE EXCEPTION 'idempotency_key_reused_with_different_payload' USING ERRCODE = '22023';
    END IF;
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
    SELECT c.click_ref, c.listing_id, c.provider
      INTO v_click_ref, v_existing_listing, v_existing_provider
    FROM app_private.social_booking_credit_clicks c
    WHERE c.user_id = v_user_id AND c.idempotency_key = p_idempotency_key;
    IF v_existing_listing <> p_listing_id OR v_existing_provider <> p_provider THEN
      RAISE EXCEPTION 'idempotency_key_reused_with_different_payload' USING ERRCODE = '22023';
    END IF;
  END IF;
  RETURN v_click_ref;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.guard_social_booking_conversion_state()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_has_earned boolean;
  v_has_reversal boolean;
BEGIN
  IF NEW.provider IS DISTINCT FROM OLD.provider
     OR NEW.external_event_id IS DISTINCT FROM OLD.external_event_id
     OR NEW.click_id IS DISTINCT FROM OLD.click_id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.listing_id IS DISTINCT FROM OLD.listing_id
     OR NEW.currency IS DISTINCT FROM OLD.currency
     OR NEW.transaction_amount IS DISTINCT FROM OLD.transaction_amount
     OR NEW.credit_amount IS DISTINCT FROM OLD.credit_amount THEN
    RAISE EXCEPTION 'Conversion identity and amounts are immutable';
  END IF;

  IF NEW.status = OLD.status THEN
    IF NEW.signature_verified IS DISTINCT FROM OLD.signature_verified THEN
      RAISE EXCEPTION 'Signature verification cannot be toggled without a status transition';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.status = 'pending' AND NEW.status IN ('approved','rejected') THEN
    IF NEW.status = 'approved' AND (NEW.signature_verified IS DISTINCT FROM true OR NEW.verified_at IS NULL) THEN
      RAISE EXCEPTION 'Approval requires a verified signature and verification timestamp';
    END IF;
    IF NEW.status = 'rejected' AND NEW.signature_verified IS DISTINCT FROM false THEN
      RAISE EXCEPTION 'Rejected conversions cannot be signature verified';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.status = 'approved' AND NEW.status = 'reversed' THEN
    SELECT EXISTS (
      SELECT 1 FROM app_private.social_booking_credit_ledger
      WHERE conversion_id = OLD.id AND entry_type = 'earned'
    ) INTO v_has_earned;
    SELECT EXISTS (
      SELECT 1 FROM app_private.social_booking_credit_ledger
      WHERE conversion_id = OLD.id AND entry_type = 'reversal'
    ) INTO v_has_reversal;
    IF v_has_earned AND NOT v_has_reversal THEN
      RAISE EXCEPTION 'Approved conversion requires a compensating ledger reversal before status reversal';
    END IF;
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Invalid credit conversion status transition: % -> %', OLD.status, NEW.status;
END;
$$;

REVOKE ALL ON FUNCTION app_private.guard_social_booking_conversion_state() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS social_booking_conversion_state_guard ON app_private.social_booking_credit_conversions;
CREATE TRIGGER social_booking_conversion_state_guard
BEFORE UPDATE ON app_private.social_booking_credit_conversions
FOR EACH ROW EXECUTE FUNCTION app_private.guard_social_booking_conversion_state();
