-- Review only. Existing invoker wrapper, grants, row policies and unique index remain intact.
BEGIN;
CREATE OR REPLACE FUNCTION app_private.register_my_cpf_with_consent_impl(p_cpf text, p_consent boolean, p_consent_version text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $body$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'authentication_required' USING errcode='28000'; END IF;
  IF p_consent IS DISTINCT FROM true OR p_consent_version IS DISTINCT FROM 'swapstay-cpf-v1' THEN
    RAISE EXCEPTION 'cpf_consent_required' USING errcode='42501';
  END IF;
  IF app_private.is_valid_cpf(p_cpf) IS NOT TRUE THEN
    RAISE EXCEPTION 'cpf_invalid' USING errcode='22023';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id=v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'profile_not_ready'; END IF;
  IF public.check_api_rate_limit(v_uid,'cpf_registration',5,3600) IS NOT TRUE THEN
    RAISE EXCEPTION 'cpf_rate_limit' USING DETAIL=ceil(extract(epoch from date_trunc('hour',now())+interval '1 hour'-now()))::text;
  END IF;
  -- Same owner + same fingerprint succeeds in the existing private helper.
  -- Contain conflicts in a subtransaction so the rate counter still commits.
  BEGIN
    IF app_private.register_my_cpf_impl(p_cpf) IS NOT TRUE THEN RAISE EXCEPTION 'identity_write_failed'; END IF;
  EXCEPTION WHEN unique_violation THEN
    RETURN false;
  END;
  UPDATE app_private.user_identity
     SET cpf_consent_at=coalesce(cpf_consent_at,now()), cpf_consent_version=p_consent_version
   WHERE user_id=v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'identity_write_failed'; END IF;
  RETURN true;
END;
$body$;
COMMIT;
