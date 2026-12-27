
CREATE OR REPLACE FUNCTION app_private.register_my_cpf_with_consent_impl(
  p_cpf text,
  p_consent boolean,
  p_consent_version text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_rate_allowed boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;
  IF p_consent IS DISTINCT FROM true
     OR p_consent_version IS DISTINCT FROM 'swapstay-cpf-v1' THEN
    RAISE EXCEPTION 'cpf_consent_required' USING errcode='42501';
  END IF;

  v_rate_allowed := public.check_api_rate_limit(v_uid,'cpf_registration',5,3600);
  IF v_rate_allowed IS DISTINCT FROM true THEN
    RETURN false;
  END IF;

  BEGIN
    PERFORM app_private.register_my_cpf_impl(p_cpf);
  EXCEPTION
    WHEN SQLSTATE '22023' OR SQLSTATE '23505' THEN
      RETURN false;
  END;

  UPDATE app_private.user_identity
  SET cpf_consent_at = now(),
      cpf_consent_version = p_consent_version
  WHERE user_id = v_uid;

  RETURN FOUND;
END;
$function$;
