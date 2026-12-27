
CREATE OR REPLACE FUNCTION app_private.set_my_account_roles_impl(p_roles text[])
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_current_roles text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;
  IF NOT EXISTS(SELECT 1 FROM app_private.user_identity WHERE user_id=v_uid) THEN
    RAISE EXCEPTION 'cpf_registration_required' USING errcode='42501';
  END IF;
  IF coalesce(cardinality(p_roles),0)<1
     OR cardinality(p_roles)>2
     OR NOT (p_roles <@ ARRAY['traveler','host']::text[]) THEN
    RAISE EXCEPTION 'invalid_account_roles' USING errcode='22023';
  END IF;

  SELECT account_roles INTO v_current_roles
  FROM public.profiles
  WHERE id=v_uid
  FOR UPDATE;

  IF v_current_roles @> ARRAY['host']::text[]
     AND NOT (p_roles @> ARRAY['host']::text[])
     AND (
       EXISTS(SELECT 1 FROM public.listings l WHERE l.owner_id=v_uid AND l.status='active')
       OR EXISTS(
         SELECT 1 FROM public.rental_bookings rb
         JOIN public.listings l ON l.id=rb.listing_id
         WHERE l.owner_id=v_uid AND rb.status IN ('pending','confirmed')
       )
       OR EXISTS(
         SELECT 1 FROM public.exchange_requests er
         JOIN public.listings l ON l.id=er.listing_id
         WHERE l.owner_id=v_uid AND er.status='pending'
       )
     ) THEN
    RAISE EXCEPTION 'host_has_active_marketplace_items' USING errcode='23514';
  END IF;

  PERFORM set_config('app.allow_onboarding_update','on',true);
  UPDATE public.profiles SET account_roles=p_roles,updated_at=now() WHERE id=v_uid;
  PERFORM set_config('app.allow_onboarding_update','off',true);
  RETURN true;
END;
$function$;

CREATE OR REPLACE FUNCTION app_private.complete_my_onboarding_impl(p_roles text[])
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_current_roles text[];
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;

  IF coalesce(cardinality(p_roles),0)<1
     OR cardinality(p_roles)>2
     OR NOT (p_roles <@ ARRAY['traveler','host']::text[]) THEN
    RAISE EXCEPTION 'invalid_account_roles' USING errcode='22023';
  END IF;

  IF 'host'=ANY(p_roles)
     AND NOT EXISTS(SELECT 1 FROM app_private.user_identity WHERE user_id=v_uid) THEN
    RAISE EXCEPTION 'cpf_registration_required' USING errcode='42501';
  END IF;

  SELECT account_roles INTO v_current_roles
  FROM public.profiles
  WHERE id=v_uid
  FOR UPDATE;

  IF v_current_roles @> ARRAY['host']::text[]
     AND NOT (p_roles @> ARRAY['host']::text[])
     AND (
       EXISTS(SELECT 1 FROM public.listings l WHERE l.owner_id=v_uid AND l.status='active')
       OR EXISTS(
         SELECT 1 FROM public.rental_bookings rb
         JOIN public.listings l ON l.id=rb.listing_id
         WHERE l.owner_id=v_uid AND rb.status IN ('pending','confirmed')
       )
       OR EXISTS(
         SELECT 1 FROM public.exchange_requests er
         JOIN public.listings l ON l.id=er.listing_id
         WHERE l.owner_id=v_uid AND er.status='pending'
       )
     ) THEN
    RAISE EXCEPTION 'host_has_active_marketplace_items' USING errcode='23514';
  END IF;

  PERFORM set_config('app.allow_onboarding_update','on',true);
  UPDATE public.profiles
  SET account_roles=p_roles,
      onboarding_completed=true,
      updated_at=now()
  WHERE id=v_uid;
  PERFORM set_config('app.allow_onboarding_update','off',true);
  RETURN true;
END;
$function$;
