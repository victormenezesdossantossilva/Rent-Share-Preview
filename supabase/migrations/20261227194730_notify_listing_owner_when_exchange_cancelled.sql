
CREATE OR REPLACE FUNCTION app_private.notify_exchange_cancellation_to_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_owner_id uuid;
BEGIN
  IF OLD.status='pending'
     AND NEW.status='cancelled'
     AND auth.uid()=NEW.requester_id THEN
    SELECT l.owner_id INTO v_owner_id
    FROM public.listings l
    WHERE l.id=NEW.listing_id;

    IF v_owner_id IS NOT NULL AND v_owner_id<>NEW.requester_id THEN
      INSERT INTO public.notifications(user_id,actor_id,type,message)
      VALUES(
        v_owner_id,
        NEW.requester_id,
        'exchange_status',
        'Um viajante cancelou uma solicitação de troca.'
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS exchange_cancelled_owner_notification
ON public.exchange_requests;

CREATE TRIGGER exchange_cancelled_owner_notification
AFTER UPDATE OF status ON public.exchange_requests
FOR EACH ROW
EXECUTE FUNCTION app_private.notify_exchange_cancellation_to_owner();
