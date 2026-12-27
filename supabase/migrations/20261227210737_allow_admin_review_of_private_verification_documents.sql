
CREATE POLICY documents_admin_read
ON public.documents
FOR SELECT
TO authenticated
USING (app_private.is_swapstay_admin());

CREATE POLICY verification_docs_admin_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'verification-documents'
  AND app_private.is_swapstay_admin()
);
