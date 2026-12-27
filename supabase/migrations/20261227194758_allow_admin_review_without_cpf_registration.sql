
CREATE OR REPLACE FUNCTION app_private.enforce_cpf_registered()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NOT NULL
     AND NOT app_private.is_swapstay_admin()
     AND NOT EXISTS (
       SELECT 1 FROM app_private.user_identity ui WHERE ui.user_id=v_uid
     ) THEN
    RAISE EXCEPTION 'cpf_registration_required' USING errcode='42501';
  END IF;

  IF TG_OP='DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$function$;
