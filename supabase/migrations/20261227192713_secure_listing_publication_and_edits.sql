
CREATE OR REPLACE FUNCTION app_private.create_listing_impl(
  p_week_id uuid,
  p_listing_type text,
  p_title text,
  p_description text DEFAULT NULL,
  p_price numeric DEFAULT NULL,
  p_image_urls text[] DEFAULT '{}'::text[],
  p_desired_regions text[] DEFAULT '{}'::text[],
  p_date_flexibility_days integer DEFAULT 7
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_listing_id uuid;
  v_week public.weeks;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;
  IF p_listing_type NOT IN ('rental','exchange') THEN
    RAISE EXCEPTION 'invalid_listing_type';
  END IF;
  IF p_title IS NULL OR char_length(btrim(p_title)) < 3 OR char_length(btrim(p_title)) > 120 THEN
    RAISE EXCEPTION 'invalid_listing_title';
  END IF;
  IF p_description IS NOT NULL AND char_length(p_description) > 5000 THEN
    RAISE EXCEPTION 'listing_description_too_long';
  END IF;
  IF p_listing_type = 'rental' AND (p_price IS NULL OR p_price < 0) THEN
    RAISE EXCEPTION 'invalid_rental_price';
  END IF;
  IF p_listing_type = 'exchange' AND p_price IS NOT NULL THEN
    RAISE EXCEPTION 'exchange_must_not_have_price';
  END IF;
  IF coalesce(p_date_flexibility_days,7) < 0 OR coalesce(p_date_flexibility_days,7) > 60 THEN
    RAISE EXCEPTION 'invalid_date_flexibility';
  END IF;
  IF coalesce(cardinality(p_image_urls),0) > 10 OR coalesce(cardinality(p_desired_regions),0) > 20 THEN
    RAISE EXCEPTION 'listing_payload_too_large';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[p_week_id]);

  SELECT w.* INTO v_week
  FROM public.weeks w
  JOIN public.ownerships o ON o.id = w.ownership_id
  WHERE w.id = p_week_id
    AND o.owner_id = v_uid
  FOR UPDATE OF w;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'week_not_found_or_not_owned' USING errcode='42501';
  END IF;
  IF v_week.status <> 'available' THEN
    RAISE EXCEPTION 'week_not_available';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM app_private.user_identity ui WHERE ui.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'identity_verification_required' USING errcode='42501';
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.listings l
    WHERE l.week_id = p_week_id AND l.status = 'active'
  ) THEN
    RAISE EXCEPTION 'week_already_listed';
  END IF;

  INSERT INTO public.listings(
    week_id, owner_id, listing_type, title, description, price, currency,
    status, image_urls, desired_resort_ids, desired_regions, date_flexibility_days
  )
  VALUES (
    p_week_id, v_uid, p_listing_type, btrim(p_title), nullif(btrim(p_description),''),
    p_price, 'BRL', 'active', coalesce(p_image_urls,'{}'::text[]),
    '{}'::uuid[], coalesce(p_desired_regions,'{}'::text[]),
    coalesce(p_date_flexibility_days,7)
  )
  RETURNING id INTO v_listing_id;

  RETURN v_listing_id;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.create_listing_impl(uuid,text,text,text,numeric,text[],text[],integer)
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_listing(
  p_week_id uuid,
  p_listing_type text,
  p_title text,
  p_description text DEFAULT NULL,
  p_price numeric DEFAULT NULL,
  p_image_urls text[] DEFAULT '{}'::text[],
  p_desired_regions text[] DEFAULT '{}'::text[],
  p_date_flexibility_days integer DEFAULT 7
)
RETURNS uuid
LANGUAGE sql
SET search_path TO ''
AS $function$
  SELECT app_private.create_listing_impl(
    p_week_id,p_listing_type,p_title,p_description,p_price,
    p_image_urls,p_desired_regions,p_date_flexibility_days
  );
$function$;

REVOKE ALL ON FUNCTION public.create_listing(uuid,text,text,text,numeric,text[],text[],integer)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_listing(uuid,text,text,text,numeric,text[],text[],integer)
TO authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.listings FROM authenticated;
GRANT UPDATE (desired_regions, date_flexibility_days)
ON public.listings TO authenticated;
