DROP POLICY IF EXISTS documents_own ON public.documents;
DROP POLICY IF EXISTS documents_admin_read ON public.documents;

CREATE POLICY documents_select_own_or_admin
ON public.documents
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR app_private.is_swapstay_admin()
);

CREATE POLICY documents_insert_own
ON public.documents
FOR INSERT
TO authenticated
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY documents_update_own
ON public.documents
FOR UPDATE
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

CREATE POLICY documents_delete_own
ON public.documents
FOR DELETE
TO authenticated
USING (user_id = (SELECT auth.uid()));
