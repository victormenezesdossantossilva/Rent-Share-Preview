REVOKE ALL ON TABLE public.push_subscriptions FROM anon, authenticated;
REVOKE ALL (id, user_id, endpoint, p256dh, auth, user_agent, created_at, updated_at, device_id)
ON TABLE public.push_subscriptions
FROM authenticated;

GRANT SELECT (id, user_id, endpoint)
ON TABLE public.push_subscriptions
TO authenticated;

GRANT DELETE
ON TABLE public.push_subscriptions
TO authenticated;
