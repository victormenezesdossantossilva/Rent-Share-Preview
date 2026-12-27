-- Trigger functions are invoked by their table triggers, not as RPC endpoints.
REVOKE ALL ON FUNCTION app_private.enforce_host_role_for_exchange_acceptance()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.enforce_host_role_for_rental_confirmation()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.notify_completed_exchange_review()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.notify_completed_rental_review()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.notify_exchange_cancellation_to_owner()
  FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.notify_rental_cancellation_to_owner()
  FROM PUBLIC, anon, authenticated;
