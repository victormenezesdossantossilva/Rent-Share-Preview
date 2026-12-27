
CREATE OR REPLACE FUNCTION app_private.apply_verification_review_to_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status IN ('approved','rejected') THEN
    NEW.reviewed_at := coalesce(NEW.reviewed_at,now());
    NEW.completed_at := coalesce(NEW.completed_at,now());
    NEW.updated_at := now();

    IF NEW.status = 'approved' THEN
      UPDATE public.profiles
      SET is_verified = true,
          updated_at = now()
      WHERE id = NEW.user_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS verification_requests_profile_sync
ON public.verification_requests;

CREATE TRIGGER verification_requests_profile_sync
BEFORE UPDATE OF status ON public.verification_requests
FOR EACH ROW
EXECUTE FUNCTION app_private.apply_verification_review_to_profile();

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

  SELECT vr.status INTO v_request_status
  FROM public.verification_requests vr
  WHERE vr.id = v_request_id
  FOR UPDATE;

  IF NOT FOUND OR v_request_status <> 'pending' THEN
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

  RETURN pg_catalog.jsonb_build_object('received',true,'status',v_mapped_status);
END;
$function$;

REVOKE ALL ON FUNCTION app_private.process_trust_webhook_event_impl(text,text,text)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION app_private.process_trust_webhook_event_impl(text,text,text)
TO service_role;
