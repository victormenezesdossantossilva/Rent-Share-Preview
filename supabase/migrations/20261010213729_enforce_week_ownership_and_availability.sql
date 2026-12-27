
-- An offer must belong to a week that the listing owner actually owns.
ALTER POLICY listings_insert_own ON public.listings
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.weeks w
      JOIN public.ownerships o ON o.id = w.ownership_id
      WHERE w.id = listings.week_id
        AND o.owner_id = (SELECT auth.uid())
        AND w.status = 'available'
    )
  );

ALTER POLICY listings_update_own ON public.listings
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.weeks w
      JOIN public.ownerships o ON o.id = w.ownership_id
      WHERE w.id = listings.week_id
        AND o.owner_id = (SELECT auth.uid())
        AND (listings.status <> 'active' OR w.status = 'available')
    )
  );

CREATE OR REPLACE FUNCTION app_private.create_rental_booking_impl(p_listing_id uuid)
RETURNS public.rental_bookings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_listing public.listings;
  v_booking public.rental_bookings;
  v_week_status text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'authentication_required'; END IF;
  SELECT * INTO v_listing FROM public.listings WHERE id = p_listing_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'listing_not_found'; END IF;
  IF v_listing.status <> 'active' OR v_listing.listing_type <> 'rental' THEN
    RAISE EXCEPTION 'listing_unavailable';
  END IF;
  IF v_listing.owner_id = v_uid THEN RAISE EXCEPTION 'cannot_rent_own_listing'; END IF;
  IF v_listing.price IS NULL OR v_listing.price < 0 THEN RAISE EXCEPTION 'invalid_listing_price'; END IF;

  SELECT w.status INTO v_week_status
  FROM public.weeks w
  JOIN public.ownerships o ON o.id = w.ownership_id
  WHERE w.id = v_listing.week_id
    AND o.owner_id = v_listing.owner_id
  FOR UPDATE OF w;
  IF v_week_status IS DISTINCT FROM 'available' THEN RAISE EXCEPTION 'listing_unavailable'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.rental_bookings rb
    WHERE rb.listing_id = p_listing_id AND rb.status IN ('pending','confirmed')
  ) THEN RAISE EXCEPTION 'listing_already_booked'; END IF;

  INSERT INTO public.rental_bookings(listing_id,renter_id,amount,status)
  VALUES (p_listing_id,v_uid,v_listing.price,'pending')
  RETURNING * INTO v_booking;

  INSERT INTO public.notifications(user_id,actor_id,type,message)
  VALUES (v_listing.owner_id,v_uid,'rental_request',
    'Nova solicitação de aluguel para "' || coalesce(v_listing.title,'sua semana') || '"');
  RETURN v_booking;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.send_exchange_request_impl(p_listing_id uuid, p_offered_week_id uuid DEFAULT NULL, p_message text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  me uuid := (SELECT auth.uid());
  req_id uuid;
  owner_id uuid;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  IF p_listing_id IS NULL THEN RAISE EXCEPTION 'Anúncio inválido'; END IF;
  IF p_message IS NOT NULL AND char_length(p_message) > 1000 THEN
    RAISE EXCEPTION 'Mensagem muito longa';
  END IF;

  SELECT l.owner_id INTO owner_id
  FROM public.listings l
  JOIN public.weeks target_week ON target_week.id = l.week_id
  JOIN public.ownerships target_owner ON target_owner.id = target_week.ownership_id
  WHERE l.id = p_listing_id
    AND l.status = 'active'
    AND l.listing_type = 'exchange'
    AND target_week.status = 'available'
    AND target_owner.owner_id = l.owner_id
  FOR SHARE OF l, target_week;

  IF owner_id IS NULL THEN RAISE EXCEPTION 'Oferta de troca indisponível'; END IF;
  IF owner_id = me THEN RAISE EXCEPTION 'Você não pode solicitar troca da própria oferta'; END IF;

  IF p_offered_week_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.weeks w
    JOIN public.ownerships o ON o.id = w.ownership_id
    WHERE w.id = p_offered_week_id
      AND o.owner_id = me
      AND w.status = 'available'
  ) THEN
    RAISE EXCEPTION 'A semana oferecida não pertence a você ou não está disponível';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.exchange_requests er
    WHERE er.listing_id = p_listing_id
      AND er.requester_id = me
      AND er.status = 'pending'
  ) THEN RAISE EXCEPTION 'Você já enviou uma solicitação para esta oferta'; END IF;

  INSERT INTO public.exchange_requests(listing_id,requester_id,offered_week_id,message,status)
  VALUES (p_listing_id,me,p_offered_week_id,nullif(trim(p_message),'') ,'pending')
  RETURNING id INTO req_id;

  INSERT INTO public.notifications(user_id,actor_id,type,message)
  VALUES (owner_id,me,'exchange_request','enviou uma solicitação de troca para uma das suas semanas');
  RETURN req_id;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.marketplace_listings_impl()
RETURNS TABLE(
  listing_id uuid, week_id uuid, owner_id uuid, listing_type text, title text,
  description text, price numeric, currency text, resort_id uuid, resort_name text,
  city text, state text, cover_url text, start_date date, end_date date,
  owner_name text, owner_verified boolean, created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode = '28000';
  END IF;

  RETURN QUERY
  SELECT l.id, l.week_id, l.owner_id, l.listing_type, l.title, l.description,
         l.price, l.currency, r.id, r.name, r.city, r.state, r.cover_url,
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

REVOKE EXECUTE ON FUNCTION app_private.create_rental_booking_impl(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION app_private.send_exchange_request_impl(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION app_private.marketplace_listings_impl() FROM PUBLIC, anon, authenticated;
