-- No automatic activation. Only a separately authorized database operation can
-- open a window for one already accepted exchange. No client table access.
CREATE TABLE app_private.early_exchange_tests (
  request_id uuid PRIMARY KEY REFERENCES public.exchange_requests(id) ON DELETE CASCADE,
  requester_id uuid NOT NULL,
  owner_id uuid NOT NULL,
  listing_id uuid NOT NULL,
  week_id uuid NOT NULL,
  offered_week_id uuid,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  requester_confirmed_at timestamptz,
  owner_confirmed_at timestamptz,
  CHECK (requester_id <> owner_id),
  CHECK (expires_at > starts_at AND expires_at <= starts_at + interval '24 hours')
);
ALTER TABLE app_private.early_exchange_tests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.early_exchange_tests FROM PUBLIC, anon, authenticated;

CREATE FUNCTION app_private.check_early_exchange_impl(p_request_id uuid, p_confirm boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE
  actor uuid := (SELECT auth.uid());
  gate app_private.early_exchange_tests%ROWTYPE;
  req public.exchange_requests%ROWTYPE;
  listing public.listings%ROWTYPE;
  confirmed_at timestamptz;
BEGIN
  IF actor IS NULL THEN RAISE EXCEPTION 'authentication_required' USING errcode='28000'; END IF;
  SELECT * INTO gate FROM app_private.early_exchange_tests
    WHERE request_id=p_request_id AND actor IN (requester_id,owner_id)
      AND starts_at <= now() AND expires_at > now();
  IF NOT FOUND THEN RETURN 'unavailable'; END IF;

  PERFORM app_private.lock_marketplace_weeks(ARRAY[gate.week_id,gate.offered_week_id]);
  SELECT * INTO req FROM public.exchange_requests WHERE id=p_request_id FOR UPDATE;
  IF NOT FOUND OR req.status IS DISTINCT FROM 'accepted'
     OR req.requester_id IS DISTINCT FROM gate.requester_id
     OR req.listing_id IS DISTINCT FROM gate.listing_id
     OR req.offered_week_id IS DISTINCT FROM gate.offered_week_id THEN
    RETURN 'unavailable';
  END IF;
  SELECT * INTO listing FROM public.listings WHERE id=req.listing_id FOR SHARE;
  IF NOT FOUND OR listing.owner_id IS DISTINCT FROM gate.owner_id
     OR listing.week_id IS DISTINCT FROM gate.week_id THEN RETURN 'unavailable'; END IF;
  IF req.completed_at IS NOT NULL THEN RETURN 'completed'; END IF;
  -- Recheck eligibility under lock. Never let a stale prompt bypass a change.
  PERFORM 1 FROM app_private.user_identity
    WHERE user_id IN (gate.requester_id,gate.owner_id)
    ORDER BY user_id FOR KEY SHARE;
  IF (SELECT count(*) FROM app_private.user_identity
        WHERE user_id IN (gate.requester_id,gate.owner_id)) <> 2 THEN RETURN 'unavailable'; END IF;
  SELECT * INTO gate FROM app_private.early_exchange_tests t
    WHERE t.request_id=p_request_id AND t.requester_id=req.requester_id
      AND t.owner_id=listing.owner_id AND t.listing_id=req.listing_id
      AND t.week_id=listing.week_id AND t.offered_week_id IS NOT DISTINCT FROM req.offered_week_id
    FOR UPDATE;
  confirmed_at:=clock_timestamp();
  IF NOT FOUND OR confirmed_at < gate.starts_at OR confirmed_at >= gate.expires_at THEN
    RETURN 'unavailable';
  END IF;
  IF (actor=gate.requester_id AND gate.requester_confirmed_at IS NOT NULL)
    OR (actor=gate.owner_id AND gate.owner_confirmed_at IS NOT NULL) THEN RETURN 'waiting'; END IF;
  IF p_confirm IS NOT TRUE THEN RETURN 'ready'; END IF;

  -- An isolated early vote cannot count towards normal completion after expiry.
  UPDATE app_private.early_exchange_tests SET
    requester_confirmed_at=CASE WHEN actor=requester_id THEN confirmed_at ELSE requester_confirmed_at END,
    owner_confirmed_at=CASE WHEN actor=owner_id THEN confirmed_at ELSE owner_confirmed_at END
    WHERE request_id=p_request_id RETURNING * INTO gate;
  IF gate.requester_confirmed_at IS NULL OR gate.owner_confirmed_at IS NULL THEN RETURN 'waiting'; END IF;

  INSERT INTO app_private.exchange_completion_confirmations(request_id,user_id)
    VALUES(p_request_id,gate.requester_id),(p_request_id,gate.owner_id)
    ON CONFLICT DO NOTHING;
  UPDATE public.exchange_requests SET completed_at=confirmed_at
    WHERE id=p_request_id AND completed_at IS NULL AND status='accepted';
  IF NOT FOUND THEN RAISE EXCEPTION 'exchange_changed_retry'; END IF;
  RETURN 'completed';
END;
$fn$;
REVOKE ALL ON FUNCTION app_private.check_early_exchange_impl(uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION app_private.check_early_exchange_impl(uuid,boolean) TO authenticated;

CREATE FUNCTION public.check_early_exchange(p_request_id uuid,p_confirm boolean DEFAULT false)
RETURNS text LANGUAGE sql SECURITY INVOKER SET search_path TO ''
AS $fn$
 SELECT app_private.check_early_exchange_impl(p_request_id,p_confirm);
$fn$;
REVOKE ALL ON FUNCTION public.check_early_exchange(uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.check_early_exchange(uuid,boolean) TO authenticated;
