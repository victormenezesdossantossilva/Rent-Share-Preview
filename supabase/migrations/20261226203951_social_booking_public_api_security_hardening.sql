
-- Publish only a sanitized projection of matched, currently eligible offers.
CREATE OR REPLACE VIEW public.swapstay_public_club_offer_feed_view
WITH (security_barrier = true)
AS
SELECT c.id AS club_id, c.name AS club_name, c.slug AS club_slug,
       l.id AS listing_id, l.title, l.location, l.price, l.currency,
       l.available_from, l.available_to, l.image_urls,
       r.name AS resort_name, r.city, r.state, m.score AS match_score
FROM app_private.club_offer_matches m
JOIN public.swapstay_clubs c ON c.id = m.club_id AND c.is_active = true
JOIN public.listings l ON l.id = m.listing_id AND l.status = 'active'
LEFT JOIN public.weeks w ON w.id = l.week_id
LEFT JOIN public.resorts r ON r.id = l.resort_id
WHERE m.match_status = 'published'
  AND (l.week_id IS NULL OR w.status = 'available');

REVOKE ALL ON public.swapstay_public_club_offer_feed_view FROM PUBLIC;
GRANT SELECT ON public.swapstay_public_club_offer_feed_view TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.swapstay_public_club_offer_feed(p_limit integer DEFAULT 60)
RETURNS TABLE (
  club_id uuid, club_name text, club_slug text, listing_id uuid,
  title text, location text, price numeric, currency text,
  available_from date, available_to date, image_urls text[],
  resort_name text, city text, state text, match_score numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT v.club_id, v.club_name, v.club_slug, v.listing_id,
         v.title, v.location, v.price, v.currency,
         v.available_from, v.available_to, v.image_urls,
         v.resort_name, v.city, v.state, v.match_score
  FROM public.swapstay_public_club_offer_feed_view v
  ORDER BY v.club_name, v.match_score DESC
  LIMIT LEAST(GREATEST(coalesce(p_limit, 60), 1), 100);
$$;
REVOKE ALL ON FUNCTION public.swapstay_public_club_offer_feed(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.swapstay_public_club_offer_feed(integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.swapstay_public_club_offers(
  p_club_id uuid,
  p_limit integer DEFAULT 12
)
RETURNS TABLE (
  listing_id uuid, title text, location text, price numeric, currency text,
  available_from date, available_to date, image_urls text[],
  resort_name text, city text, state text, match_score numeric
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT v.listing_id, v.title, v.location, v.price, v.currency,
         v.available_from, v.available_to, v.image_urls,
         v.resort_name, v.city, v.state, v.match_score
  FROM public.swapstay_public_club_offer_feed_view v
  WHERE v.club_id = p_club_id
  ORDER BY v.match_score DESC
  LIMIT LEAST(GREATEST(coalesce(p_limit, 12), 1), 20);
$$;
REVOKE ALL ON FUNCTION public.swapstay_public_club_offers(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.swapstay_public_club_offers(uuid, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION app_private.record_social_booking_affiliate_click(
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
REVOKE ALL ON FUNCTION app_private.record_social_booking_affiliate_click(uuid, text, text) FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA app_private TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.record_social_booking_affiliate_click(uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.swapstay_track_affiliate_click(
  p_listing_id uuid,
  p_provider text,
  p_idempotency_key text
)
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT app_private.record_social_booking_affiliate_click(p_listing_id, p_provider, p_idempotency_key);
$$;
REVOKE ALL ON FUNCTION public.swapstay_track_affiliate_click(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.swapstay_track_affiliate_click(uuid, text, text) TO authenticated;
