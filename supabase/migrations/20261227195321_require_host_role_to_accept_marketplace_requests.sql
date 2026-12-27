
CREATE OR REPLACE FUNCTION app_private.enforce_host_role_for_exchange_acceptance()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_owner_id uuid;
BEGIN
  IF OLD.status='pending' AND NEW.status='accepted' THEN
    SELECT l.owner_id INTO v_owner_id
    FROM public.listings l
    WHERE l.id=NEW.listing_id;

    IF auth.uid()=v_owner_id
       AND NOT EXISTS(
         SELECT 1 FROM public.profiles p
         WHERE p.id=v_owner_id AND p.account_roles @> ARRAY['host']::text[]
       ) THEN
      RAISE EXCEPTION 'host_role_required' USING errcode='42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS exchange_acceptance_requires_host
ON public.exchange_requests;

CREATE TRIGGER exchange_acceptance_requires_host
BEFORE UPDATE OF status ON public.exchange_requests
FOR EACH ROW
EXECUTE FUNCTION app_private.enforce_host_role_for_exchange_acceptance();

CREATE OR REPLACE FUNCTION app_private.enforce_host_role_for_rental_confirmation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_owner_id uuid;
BEGIN
  IF OLD.status='pending' AND NEW.status='confirmed' THEN
    SELECT l.owner_id INTO v_owner_id
    FROM public.listings l
    WHERE l.id=NEW.listing_id;

    IF auth.uid()=v_owner_id
       AND NOT EXISTS(
         SELECT 1 FROM public.profiles p
         WHERE p.id=v_owner_id AND p.account_roles @> ARRAY['host']::text[]
       ) THEN
      RAISE EXCEPTION 'host_role_required' USING errcode='42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS rental_confirmation_requires_host
ON public.rental_bookings;

CREATE TRIGGER rental_confirmation_requires_host
BEFORE UPDATE OF status ON public.rental_bookings
FOR EACH ROW
EXECUTE FUNCTION app_private.enforce_host_role_for_rental_confirmation();
