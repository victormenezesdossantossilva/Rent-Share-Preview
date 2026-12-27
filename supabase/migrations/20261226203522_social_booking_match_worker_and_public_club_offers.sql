
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pgmq.list_queues() WHERE queue_name = 'swapstay_social_booking_dlq') THEN
    PERFORM pgmq.create('swapstay_social_booking_dlq');
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.refresh_listing_club_matches(p_listing_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_listing record;
  v_written integer := 0;
BEGIN
  SELECT l.id, l.status, l.location, l.week_id, r.name AS resort_name,
         r.city, r.state, w.status AS week_status
    INTO v_listing
  FROM public.listings l
  LEFT JOIN public.resorts r ON r.id = l.resort_id
  LEFT JOIN public.weeks w ON w.id = l.week_id
  WHERE l.id = p_listing_id;

  IF NOT FOUND THEN
    UPDATE app_private.club_offer_matches
       SET match_status = 'expired', calculated_at = now()
     WHERE listing_id = p_listing_id AND match_status <> 'expired';
    RETURN 0;
  END IF;

  IF v_listing.status <> 'active'
     OR (v_listing.week_id IS NOT NULL AND v_listing.week_status IS DISTINCT FROM 'available') THEN
    UPDATE app_private.club_offer_matches
       SET match_status = 'expired', calculated_at = now()
     WHERE listing_id = p_listing_id AND match_status <> 'expired';
    RETURN 0;
  END IF;

  WITH candidate_matches AS (
    SELECT c.id AS club_id,
           CASE
             WHEN length(coalesce(v_listing.resort_name, '')) >= 5
              AND position(lower(v_listing.resort_name) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0
               THEN 0.95::numeric
             ELSE 0.82::numeric
           END AS score,
           CASE
             WHEN length(coalesce(v_listing.resort_name, '')) >= 5
              AND position(lower(v_listing.resort_name) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0
               THEN jsonb_build_array('resort_name')
             ELSE jsonb_build_array('destination')
           END AS reasons
    FROM public.swapstay_clubs c
    WHERE c.is_active = true
      AND (
        (length(coalesce(v_listing.resort_name, '')) >= 5
          AND position(lower(v_listing.resort_name) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0)
        OR
        (length(coalesce(v_listing.city, '')) >= 4
          AND position(lower(v_listing.city) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0)
        OR
        (length(coalesce(v_listing.location, '')) >= 5
          AND position(lower(v_listing.location) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0)
      )
  )
  INSERT INTO app_private.club_offer_matches
    (club_id, listing_id, score, match_reasons, match_status, calculated_at)
  SELECT club_id, p_listing_id, score, reasons, 'published', now()
  FROM candidate_matches
  ON CONFLICT (club_id, listing_id) DO UPDATE
    SET score = EXCLUDED.score,
        match_reasons = EXCLUDED.match_reasons,
        match_status = 'published',
        calculated_at = now();

  GET DIAGNOSTICS v_written = ROW_COUNT;

  UPDATE app_private.club_offer_matches m
     SET match_status = 'expired', calculated_at = now()
   WHERE m.listing_id = p_listing_id
     AND m.match_status <> 'expired'
     AND NOT EXISTS (
       SELECT 1
       FROM public.swapstay_clubs c
       WHERE c.id = m.club_id
         AND c.is_active = true
         AND (
           (length(coalesce(v_listing.resort_name, '')) >= 5
             AND position(lower(v_listing.resort_name) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0)
           OR
           (length(coalesce(v_listing.city, '')) >= 4
             AND position(lower(v_listing.city) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0)
           OR
           (length(coalesce(v_listing.location, '')) >= 5
             AND position(lower(v_listing.location) IN lower(c.name || ' ' || c.slug || ' ' || coalesce(c.description, ''))) > 0)
         )
     );

  RETURN v_written;
END;
$$;

REVOKE ALL ON FUNCTION app_private.refresh_listing_club_matches(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION app_private.process_social_booking_queue(p_batch integer DEFAULT 25)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_msg record;
  v_event app_private.social_booking_event_outbox%ROWTYPE;
  v_outbox_id uuid;
  v_listing_id uuid;
  v_processed integer := 0;
  v_failed integer := 0;
  v_dead_lettered integer := 0;
BEGIN
  FOR v_msg IN
    SELECT *
    FROM pgmq.read('swapstay_social_booking', 60, LEAST(GREATEST(coalesce(p_batch, 25), 1), 50), NULL)
  LOOP
    v_outbox_id := NULL;
    BEGIN
      v_outbox_id := (v_msg.message->>'outbox_id')::uuid;
      SELECT * INTO v_event
      FROM app_private.social_booking_event_outbox
      WHERE id = v_outbox_id;

      IF NOT FOUND THEN
        PERFORM pgmq.archive('swapstay_social_booking', v_msg.msg_id);
        CONTINUE;
      END IF;

      IF v_event.processed_at IS NULL THEN
        IF v_event.aggregate_type = 'listing' THEN
          PERFORM app_private.refresh_listing_club_matches(v_event.aggregate_id);
        ELSIF v_event.aggregate_type = 'week' THEN
          FOR v_listing_id IN
            SELECT l.id FROM public.listings l WHERE l.week_id = v_event.aggregate_id
          LOOP
            PERFORM app_private.refresh_listing_club_matches(v_listing_id);
          END LOOP;
        END IF;

        UPDATE app_private.social_booking_event_outbox
           SET processed_at = now(), attempts = attempts + 1, last_error = NULL
         WHERE id = v_outbox_id;
      END IF;

      PERFORM pgmq.archive('swapstay_social_booking', v_msg.msg_id);
      v_processed := v_processed + 1;
    EXCEPTION WHEN OTHERS THEN
      v_failed := v_failed + 1;
      IF v_outbox_id IS NOT NULL THEN
        UPDATE app_private.social_booking_event_outbox
           SET attempts = attempts + 1, last_error = left(SQLERRM, 1000)
         WHERE id = v_outbox_id;
      END IF;

      IF coalesce(v_msg.read_ct, 0) >= 5 THEN
        PERFORM pgmq.send(
          'swapstay_social_booking_dlq',
          jsonb_build_object(
            'original_message', v_msg.message,
            'error', left(SQLERRM, 1000),
            'failed_at', now()
          )
        );
        PERFORM pgmq.archive('swapstay_social_booking', v_msg.msg_id);
        v_dead_lettered := v_dead_lettered + 1;
      END IF;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'processed', v_processed,
    'failed', v_failed,
    'dead_lettered', v_dead_lettered,
    'checked_at', now()
  );
END;
$$;

REVOKE ALL ON FUNCTION app_private.process_social_booking_queue(integer) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.swapstay_public_club_offers(
  p_club_id uuid,
  p_limit integer DEFAULT 12
)
RETURNS TABLE (
  listing_id uuid,
  title text,
  location text,
  price numeric,
  currency text,
  available_from date,
  available_to date,
  image_urls text[],
  resort_name text,
  city text,
  state text,
  match_score numeric
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT l.id, l.title, l.location, l.price, l.currency,
         l.available_from, l.available_to, l.image_urls,
         r.name, r.city, r.state, m.score
  FROM app_private.club_offer_matches m
  JOIN public.swapstay_clubs c ON c.id = m.club_id AND c.is_active = true
  JOIN public.listings l ON l.id = m.listing_id AND l.status = 'active'
  LEFT JOIN public.weeks w ON w.id = l.week_id
  LEFT JOIN public.resorts r ON r.id = l.resort_id
  WHERE m.club_id = p_club_id
    AND m.match_status = 'published'
    AND (l.week_id IS NULL OR w.status = 'available')
  ORDER BY m.score DESC, m.calculated_at DESC
  LIMIT LEAST(GREATEST(coalesce(p_limit, 12), 1), 20);
$$;

REVOKE ALL ON FUNCTION public.swapstay_public_club_offers(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.swapstay_public_club_offers(uuid, integer) TO anon, authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'swapstay-social-booking-worker') THEN
    PERFORM cron.schedule(
      'swapstay-social-booking-worker',
      '* * * * *',
      'select app_private.process_social_booking_queue(25);'
    );
  END IF;
END;
$$;
