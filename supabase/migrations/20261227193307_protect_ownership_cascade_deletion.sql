
CREATE OR REPLACE FUNCTION app_private.delete_ownership_draft_impl(p_ownership_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_ownership public.ownerships;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING errcode='28000';
  END IF;

  SELECT * INTO v_ownership
  FROM public.ownerships
  WHERE id = p_ownership_id
    AND owner_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ownership_not_found_or_not_owned' USING errcode='42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.weeks WHERE ownership_id = p_ownership_id
  ) THEN
    RAISE EXCEPTION 'ownership_has_weeks';
  END IF;

  DELETE FROM public.ownerships WHERE id = p_ownership_id;
  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION app_private.delete_ownership_draft_impl(uuid)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.delete_ownership_draft_impl(uuid)
TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_ownership_draft(p_ownership_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY INVOKER
SET search_path TO ''
AS $function$
  SELECT app_private.delete_ownership_draft_impl(p_ownership_id);
$function$;

REVOKE ALL ON FUNCTION public.delete_ownership_draft(uuid)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_ownership_draft(uuid)
TO authenticated;

REVOKE DELETE ON public.ownerships FROM authenticated;
