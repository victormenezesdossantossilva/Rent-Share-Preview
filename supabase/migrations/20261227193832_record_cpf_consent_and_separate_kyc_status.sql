
ALTER TABLE app_private.user_identity
  ADD COLUMN IF NOT EXISTS cpf_consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS cpf_consent_version text;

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
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;
  IF p_consent IS DISTINCT FROM true
     OR p_consent_version IS DISTINCT FROM 'swapstay-cpf-v1' THEN
    RAISE EXCEPTION 'cpf_consent_required' USING errcode='42501';
  END IF;

  PERFORM app_private.register_my_cpf_impl(p_cpf);

  UPDATE app_private.user_identity
  SET cpf_consent_at = now(),
      cpf_consent_version = p_consent_version
  WHERE user_id = v_uid;

  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.register_my_cpf_with_consent_impl(text,boolean,text)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.register_my_cpf_with_consent_impl(text,boolean,text)
TO authenticated;

REVOKE ALL ON FUNCTION app_private.register_my_cpf_impl(text)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.register_my_cpf(text)
FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.register_my_cpf_with_consent(
  p_cpf text,
  p_consent boolean,
  p_consent_version text
)
RETURNS boolean
LANGUAGE sql
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT app_private.register_my_cpf_with_consent_impl(
    p_cpf,p_consent,p_consent_version
  );
$function$;

REVOKE ALL ON FUNCTION public.register_my_cpf_with_consent(text,boolean,text)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_my_cpf_with_consent(text,boolean,text)
TO authenticated;

CREATE OR REPLACE FUNCTION app_private.get_my_profile_flags_impl()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT pg_catalog.jsonb_build_object(
    'account_roles', p.account_roles,
    'onboarding_completed', p.onboarding_completed,
    'identity_verified', coalesce(p.is_verified,false),
    'cpf_registered', EXISTS (
      SELECT 1
      FROM app_private.user_identity ui
      WHERE ui.user_id = p.id
    )
  )
  FROM public.profiles p
  WHERE p.id = (SELECT auth.uid());
$function$;
