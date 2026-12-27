CREATE OR REPLACE FUNCTION app_private.marketplace_listings_impl()
RETURNS TABLE(
  listing_id uuid,
  week_id uuid,
  owner_id uuid,
  listing_type text,
  title text,
  description text,
  price numeric,
  currency text,
  resort_id uuid,
  resort_name text,
  city text,
  state text,
  cover_url text,
  start_date date,
  end_date date,
  owner_name text,
  owner_verified boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode = '28000';
  END IF;

  RETURN QUERY
  SELECT l.id, l.week_id, l.owner_id, l.listing_type, l.title, l.description,
         l.price, l.currency, r.id, r.name, r.city, r.state,
         COALESCE(l.image_urls[1], r.cover_url),
         w.start_date, w.end_date, p.full_name, p.is_verified, l.created_at
  FROM public.listings l
  JOIN public.weeks w ON w.id = l.week_id
  JOIN public.ownerships o ON o.id = w.ownership_id AND o.owner_id = l.owner_id
  JOIN public.resorts r ON r.id = o.resort_id
  JOIN public.profiles p ON p.id = l.owner_id
  WHERE l.status = 'active'
    AND w.status = 'available'
  ORDER BY l.created_at DESC
  LIMIT 200;
END;
$function$;