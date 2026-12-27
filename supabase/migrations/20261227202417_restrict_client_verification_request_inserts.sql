-- Restrict client-created verification requests to the manual document review flow.
-- The service-role trust provider continues to create biometric requests with explicit consent.
REVOKE INSERT ON TABLE public.verification_requests FROM authenticated;
REVOKE INSERT (
  id, user_id, status, notes, created_at, reviewed_at,
  verification_method, consent_version, identity_consent_at,
  biometric_consent_at, completed_at, provider_name, updated_at
) ON TABLE public.verification_requests FROM authenticated;

GRANT INSERT (user_id, status, verification_method, notes)
ON TABLE public.verification_requests TO authenticated;

DROP POLICY IF EXISTS verification_insert_pending ON public.verification_requests;
CREATE POLICY verification_insert_pending
ON public.verification_requests
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND status = 'pending'
  AND verification_method = 'manual_document'
);
