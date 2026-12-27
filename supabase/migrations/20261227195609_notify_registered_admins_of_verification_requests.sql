
CREATE OR REPLACE FUNCTION app_private.notify_swapstay_admins_of_verification_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  INSERT INTO public.notifications(user_id,actor_id,type,message)
  SELECT p.id,NEW.user_id,'verification_review',
         'Nova solicitação de verificação aguardando análise.'
  FROM app_private.swapstay_admin_emails a
  JOIN auth.users u ON lower(u.email)=lower(a.email)
  JOIN public.profiles p ON p.id=u.id
  WHERE a.enabled
    AND p.id<>NEW.user_id;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS verification_request_admin_notification
ON public.verification_requests;

CREATE TRIGGER verification_request_admin_notification
AFTER INSERT ON public.verification_requests
FOR EACH ROW
EXECUTE FUNCTION app_private.notify_swapstay_admins_of_verification_request();
