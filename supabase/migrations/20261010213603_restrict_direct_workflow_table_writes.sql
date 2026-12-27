
REVOKE INSERT, UPDATE, DELETE ON public.exchange_requests FROM authenticated;
GRANT SELECT ON public.exchange_requests TO authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.rental_bookings FROM authenticated;
GRANT SELECT ON public.rental_bookings TO authenticated;

REVOKE UPDATE, DELETE ON public.verification_requests FROM authenticated;
GRANT SELECT, INSERT ON public.verification_requests TO authenticated;

REVOKE INSERT, UPDATE, DELETE ON public.conversation_members FROM authenticated;
GRANT SELECT ON public.conversation_members TO authenticated;
