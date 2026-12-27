
CREATE TABLE IF NOT EXISTS app_private.club_match_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id uuid NOT NULL REFERENCES public.swapstay_clubs(id) ON DELETE CASCADE,
  rule_type text NOT NULL CHECK (rule_type IN ('keyword','listing_type')),
  rule_value text NOT NULL,
  score numeric(6,5) NOT NULL DEFAULT 0.75 CHECK (score > 0 AND score <= 1),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (club_id, rule_type, rule_value)
);
ALTER TABLE app_private.club_match_rules ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE app_private.club_match_rules FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON app_private.club_match_rules TO service_role;

INSERT INTO app_private.club_match_rules (club_id, rule_type, rule_value, score)
SELECT c.id, v.rule_type, v.rule_value, v.score
FROM public.swapstay_clubs c
JOIN (VALUES
  ('alma-praiana','keyword','porto de galinhas',0.88::numeric),
  ('alma-praiana','keyword','muro alto',0.88::numeric),
  ('alma-praiana','keyword','praia',0.82::numeric),
  ('alma-praiana','keyword','litoral',0.82::numeric),
  ('alma-praiana','keyword','mar',0.72::numeric),
  ('alma-praiana','keyword','ilha',0.80::numeric),
  ('frio-montanha','keyword','gramado',0.88::numeric),
  ('frio-montanha','keyword','campos do jordao',0.88::numeric),
  ('frio-montanha','keyword','campos do jordão',0.88::numeric),
  ('frio-montanha','keyword','canela',0.84::numeric),
  ('frio-montanha','keyword','serra',0.80::numeric),
  ('frio-montanha','keyword','montanha',0.82::numeric),
  ('frio-montanha','keyword','neve',0.82::numeric),
  ('frio-montanha','keyword','frio',0.78::numeric),
  ('frio-montanha','keyword','urubici',0.84::numeric),
  ('universo-multipropriedade','listing_type','exchange',0.74::numeric),
  ('universo-multipropriedade','keyword','multipropriedade',0.90::numeric),
  ('universo-multipropriedade','keyword','fração',0.82::numeric),
  ('universo-multipropriedade','keyword','cota',0.82::numeric),
  ('universo-multipropriedade','keyword','troca',0.74::numeric),
  ('universo-multipropriedade','keyword','semana',0.76::numeric)
) AS v(slug, rule_type, rule_value, score) ON c.slug = v.slug
ON CONFLICT (club_id, rule_type, rule_value) DO UPDATE
SET score = EXCLUDED.score, is_active = true;

CREATE OR REPLACE FUNCTION app_private.refresh_listing_club_matches(p_listing_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_listing record;
  v_search_text text;
  v_written integer := 0;
BEGIN
  SELECT l.id, l.status, l.location, l.week_id, l.listing_type,
         l.title, l.description, l.desired_regions,
         r.name AS resort_name, r.city, r.state, r.description AS resort_description,
         r.amenities, r.differentiators, w.status AS week_status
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

  v_search_text := lower(concat_ws(' ',
    v_listing.title, v_listing.description, v_listing.location,
    v_listing.resort_name, v_listing.city, v_listing.state,
    array_to_string(v_listing.desired_regions, ' '),
    v_listing.resort_description,
    array_to_string(v_listing.amenities, ' '),
    array_to_string(v_listing.differentiators, ' ')
  ));

  WITH candidate_matches AS (
    SELECT c.id AS club_id,
           max(rule.score) AS score,
           jsonb_agg(DISTINCT jsonb_build_object('type', rule.rule_type, 'value', rule.rule_value)) AS reasons
    FROM public.swapstay_clubs c
    JOIN app_private.club_match_rules rule
      ON rule.club_id = c.id AND rule.is_active = true
    WHERE c.is_active = true
      AND (
        (rule.rule_type = 'keyword' AND position(lower(rule.rule_value) IN v_search_text) > 0)
        OR
        (rule.rule_type = 'listing_type' AND lower(rule.rule_value) = lower(v_listing.listing_type))
      )
    GROUP BY c.id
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
       JOIN app_private.club_match_rules rule
         ON rule.club_id = c.id AND rule.is_active = true
       WHERE c.id = m.club_id
         AND c.is_active = true
         AND (
           (rule.rule_type = 'keyword' AND position(lower(rule.rule_value) IN v_search_text) > 0)
           OR
           (rule.rule_type = 'listing_type' AND lower(rule.rule_value) = lower(v_listing.listing_type))
         )
     );

  RETURN v_written;
END;
$$;
REVOKE ALL ON FUNCTION app_private.refresh_listing_club_matches(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.swapstay_public_club_offer_feed(p_limit integer DEFAULT 60)
RETURNS TABLE (
  club_id uuid,
  club_name text,
  club_slug text,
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
  SELECT c.id, c.name, c.slug, l.id, l.title, l.location, l.price, l.currency,
         l.available_from, l.available_to, l.image_urls,
         r.name, r.city, r.state, m.score
  FROM app_private.club_offer_matches m
  JOIN public.swapstay_clubs c ON c.id = m.club_id AND c.is_active = true
  JOIN public.listings l ON l.id = m.listing_id AND l.status = 'active'
  LEFT JOIN public.weeks w ON w.id = l.week_id
  LEFT JOIN public.resorts r ON r.id = l.resort_id
  WHERE m.match_status = 'published'
    AND (l.week_id IS NULL OR w.status = 'available')
  ORDER BY c.sort_order, m.score DESC, m.calculated_at DESC
  LIMIT LEAST(GREATEST(coalesce(p_limit, 60), 1), 100);
$$;
REVOKE ALL ON FUNCTION public.swapstay_public_club_offer_feed(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.swapstay_public_club_offer_feed(integer) TO anon, authenticated;

SELECT app_private.process_social_booking_queue(50);
