
DROP VIEW IF EXISTS public.swapstay_public_club_offer_feed_view;

GRANT USAGE ON SCHEMA app_private TO anon, authenticated;
GRANT SELECT (club_id, listing_id, score, match_status, calculated_at)
  ON app_private.club_offer_matches TO anon, authenticated;

DROP POLICY IF EXISTS swapstay_public_eligible_club_matches ON app_private.club_offer_matches;
CREATE POLICY swapstay_public_eligible_club_matches
ON app_private.club_offer_matches
FOR SELECT
TO anon, authenticated
USING (
  match_status = 'published'
  AND EXISTS (
    SELECT 1 FROM public.swapstay_clubs c
    WHERE c.id = club_id AND c.is_active = true
  )
  AND EXISTS (
    SELECT 1 FROM public.listings l
    WHERE l.id = listing_id AND l.status = 'active'
  )
);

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
  SELECT c.id, c.name, c.slug, l.id, l.title, l.location, l.price, l.currency,
         l.available_from, l.available_to, l.image_urls,
         r.name, r.city, r.state, m.score
  FROM app_private.club_offer_matches m
  JOIN public.swapstay_clubs c ON c.id = m.club_id AND c.is_active = true
  JOIN public.listings l ON l.id = m.listing_id AND l.status = 'active'
  LEFT JOIN public.resorts r ON r.id = l.resort_id
  WHERE m.match_status = 'published'
  ORDER BY c.sort_order, m.score DESC, m.calculated_at DESC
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
  SELECT l.id, l.title, l.location, l.price, l.currency,
         l.available_from, l.available_to, l.image_urls,
         r.name, r.city, r.state, m.score
  FROM app_private.club_offer_matches m
  JOIN public.swapstay_clubs c ON c.id = m.club_id AND c.is_active = true
  JOIN public.listings l ON l.id = m.listing_id AND l.status = 'active'
  LEFT JOIN public.resorts r ON r.id = l.resort_id
  WHERE m.club_id = p_club_id
    AND m.match_status = 'published'
  ORDER BY m.score DESC, m.calculated_at DESC
  LIMIT LEAST(GREATEST(coalesce(p_limit, 12), 1), 20);
$$;
REVOKE ALL ON FUNCTION public.swapstay_public_club_offers(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.swapstay_public_club_offers(uuid, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION app_private.expire_social_booking_matches()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_TABLE_NAME = 'weeks' THEN
    IF NEW.status IS DISTINCT FROM 'available' THEN
      UPDATE app_private.club_offer_matches m
         SET match_status = 'expired', calculated_at = now()
       WHERE m.match_status <> 'expired'
         AND EXISTS (
           SELECT 1 FROM public.listings l
           WHERE l.id = m.listing_id AND l.week_id = NEW.id
         );
    END IF;
  ELSIF TG_TABLE_NAME = 'listings' THEN
    IF NEW.status IS DISTINCT FROM 'active' THEN
      UPDATE app_private.club_offer_matches
         SET match_status = 'expired', calculated_at = now()
       WHERE listing_id = NEW.id AND match_status <> 'expired';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION app_private.expire_social_booking_matches() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS social_booking_expire_week_matches ON public.weeks;
CREATE TRIGGER social_booking_expire_week_matches
AFTER UPDATE OF status ON public.weeks
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION app_private.expire_social_booking_matches();

DROP TRIGGER IF EXISTS social_booking_expire_listing_matches ON public.listings;
CREATE TRIGGER social_booking_expire_listing_matches
AFTER UPDATE OF status ON public.listings
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION app_private.expire_social_booking_matches();
