-- Review only. Additive, no changes to existing policies, roles or JWT checks.
BEGIN;
CREATE TABLE public.push_receipts (
  attempt_id uuid PRIMARY KEY REFERENCES public.push_delivery_attempts(id) ON DELETE CASCADE,
  received_hash text UNIQUE CHECK(length(received_hash)=64),
  opened_hash text UNIQUE CHECK(length(opened_hash)=64),
  expires_at timestamptz NOT NULL
);
ALTER TABLE public.push_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_receipts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_receipts TO service_role;
CREATE FUNCTION public.consume_push_receipt(p_hash text,p_event text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path TO ''
AS $fn$
DECLARE
 a public.push_delivery_attempts%ROWTYPE;
 aid uuid;
 ts timestamptz:=clock_timestamp();
BEGIN
 IF p_event='delivered' THEN
   UPDATE public.push_receipts SET received_hash=null
    WHERE received_hash=p_hash AND expires_at>ts RETURNING attempt_id INTO aid;
 ELSIF p_event='opened' THEN
   UPDATE public.push_receipts SET opened_hash=null
    WHERE opened_hash=p_hash AND expires_at>ts RETURNING attempt_id INTO aid;
 ELSE RETURN false;
 END IF;
 IF aid IS NULL THEN RETURN false; END IF;
 UPDATE public.push_delivery_attempts SET
   delivered_at=CASE WHEN p_event='delivered' THEN coalesce(delivered_at,ts) ELSE delivered_at END,
   opened_at=CASE WHEN p_event='opened' THEN coalesce(opened_at,ts) ELSE opened_at END,
   status=CASE WHEN p_event='opened' AND status='sent' THEN 'opened' ELSE status END,
   updated_at=ts
 WHERE id=aid RETURNING * INTO a;
 IF NOT FOUND THEN RAISE EXCEPTION 'attempt_missing'; END IF;
 INSERT INTO public.push_delivery_events(notification_id,user_id,subscription_id,provider,event_type,metadata)
 VALUES(a.notification_id,a.user_id,a.subscription_id,'webpush',p_event,'{"source":"service_worker"}'::jsonb);
 RETURN true;
END;
$fn$;
REVOKE ALL ON FUNCTION public.consume_push_receipt(text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_push_receipt(text,text) TO service_role;
COMMIT;
