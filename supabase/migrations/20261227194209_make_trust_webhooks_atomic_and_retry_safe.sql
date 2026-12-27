
CREATE UNIQUE INDEX IF NOT EXISTS trust_verification_sessions_provider_session_uidx
ON app_private.trust_verification_sessions(provider_session_id)
WHERE provider_session_id IS NOT NULL;

CREATE OR REPLACE FUNCTION app_private.process_trust_webhook_event_impl(
  p_event_id text,
  p_provider_session_id text,
  p_provider_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_request_id uuid;
  v_user_id uuid;
  v_request_status text;
  v_mapped_status text;
  v_note text;
  v_final boolean;
  v_inserted text;
BEGIN
  IF p_event_id IS NULL OR length(p_event_id) < 1 OR length(p_event_id) > 200
     OR p_provider_session_id IS NULL OR length(p_provider_session_id) < 1 OR length(p_provider_session_id) > 200
     OR p_provider_status IS NULL OR length(p_provider_status) < 1 OR length(p_provider_status) > 80 THEN
    RAISE EXCEPTION 'invalid_webhook_event' USING errcode='22023';
  END IF;

  SELECT s.request_id INTO v_request_id
  FROM app_private.trust_verification_sessions s
  WHERE s.provider_session_id = p_provider_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('unmatched',true);
  END IF;

  INSERT INTO app_private.trust_webhook_events(event_id)
  VALUES (p_event_id)
  ON CONFLICT (event_id) DO NOTHING
  RETURNING event_id INTO v_inserted;

  IF v_inserted IS NULL THEN
    RETURN pg_catalog.jsonb_build_object('duplicate',true);
  END IF;

  SELECT vr.user_id,vr.status
    INTO v_user_id,v_request_status
  FROM public.verification_requests vr
  WHERE vr.id = v_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN pg_catalog.jsonb_build_object('ignored',true);
  END IF;

  IF v_request_status <> 'pending' THEN
    RETURN pg_catalog.jsonb_build_object('ignored',true);
  END IF;

  v_mapped_status := CASE
    WHEN p_provider_status = 'Approved' THEN 'approved'
    WHEN p_provider_status IN ('Declined','Abandoned','Kyc Expired') THEN 'rejected'
    ELSE 'pending'
  END;
  v_final := p_provider_status IN ('Approved','Declined','Abandoned','Kyc Expired');

  v_note := CASE
    WHEN p_provider_status = 'Approved' THEN 'Verificação automática aprovada pelo provedor.'
    WHEN p_provider_status = 'Declined' THEN 'Verificação não aprovada pelo provedor. Consulte o suporte.'
    WHEN p_provider_status IN ('Abandoned','Kyc Expired') THEN 'A sessão de verificação foi encerrada ou expirou. Você pode iniciar novamente.'
    WHEN p_provider_status = 'In Review' THEN 'Verificação em análise pelo provedor.'
    ELSE 'Status atualizado pelo provedor.'
  END;

  UPDATE public.verification_requests
  SET status = v_mapped_status,
      notes = v_note,
      completed_at = CASE WHEN v_final THEN now() ELSE NULL END,
      updated_at = now()
  WHERE id = v_request_id;

  UPDATE app_private.trust_verification_sessions
  SET provider_status = p_provider_status,
      updated_at = now()
  WHERE request_id = v_request_id;

  IF p_provider_status = 'Approved' THEN
    UPDATE public.profiles
    SET is_verified = true,
        updated_at = now()
    WHERE id = v_user_id;
  END IF;

  RETURN pg_catalog.jsonb_build_object('received',true,'status',v_mapped_status);
END;
$function$;

REVOKE ALL ON FUNCTION app_private.process_trust_webhook_event_impl(text,text,text)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.process_trust_webhook_event_impl(text,text,text)
TO service_role;

CREATE OR REPLACE FUNCTION public.process_trust_webhook_event(
  p_event_id text,
  p_provider_session_id text,
  p_provider_status text
)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT app_private.process_trust_webhook_event_impl(
    p_event_id,p_provider_session_id,p_provider_status
  );
$function$;

REVOKE ALL ON FUNCTION public.process_trust_webhook_event(text,text,text)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_trust_webhook_event(text,text,text)
TO service_role;
