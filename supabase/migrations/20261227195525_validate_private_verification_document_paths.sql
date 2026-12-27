
CREATE OR REPLACE FUNCTION app_private.validate_verification_document_storage_path()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM v_uid
     OR NEW.storage_path IS NULL
     OR char_length(NEW.storage_path) > 512
     OR split_part(NEW.storage_path,'/',1) IS DISTINCT FROM v_uid::text
     OR NEW.storage_path ~ '(^|/)\.\.?(/|$)' THEN
    RAISE EXCEPTION 'invalid_verification_document_path' USING errcode='42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM storage.objects so
    WHERE so.bucket_id='verification-documents'
      AND so.name=NEW.storage_path
  ) THEN
    RAISE EXCEPTION 'verification_document_object_missing' USING errcode='23503';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS documents_validate_storage_path
ON public.documents;

CREATE TRIGGER documents_validate_storage_path
BEFORE INSERT ON public.documents
FOR EACH ROW
EXECUTE FUNCTION app_private.validate_verification_document_storage_path();
