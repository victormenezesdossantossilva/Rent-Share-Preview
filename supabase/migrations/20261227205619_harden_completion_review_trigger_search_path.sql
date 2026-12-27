-- These SECURITY DEFINER trigger functions use fully qualified application objects.
-- An empty search_path prevents object shadowing in privileged execution.
ALTER FUNCTION app_private.notify_completed_exchange_review()
  SET search_path = '';
ALTER FUNCTION app_private.notify_completed_rental_review()
  SET search_path = '';
