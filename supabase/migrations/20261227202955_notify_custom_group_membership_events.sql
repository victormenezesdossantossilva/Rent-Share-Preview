-- Notify invitees, group admins and members about membership events.
CREATE OR REPLACE FUNCTION app_private.notify_custom_group_membership_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_group_id uuid;
  v_group_name text;
  v_actor_id uuid := (SELECT auth.uid());
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_group_id := OLD.group_id;
  ELSE
    v_group_id := NEW.group_id;
  END IF;

  SELECT g.name INTO v_group_name
  FROM public.swapstay_custom_groups g
  WHERE g.id = v_group_id;

  IF TG_OP = 'INSERT' THEN
    IF NEW.invited_by IS NOT NULL
       AND NEW.invited_by <> NEW.user_id
       AND NEW.status = 'active' THEN
      INSERT INTO public.notifications(user_id, actor_id, type, message)
      VALUES (
        NEW.user_id,
        NEW.invited_by,
        'group_invite',
        'Você foi adicionado ao grupo "' || coalesce(v_group_name, 'de viagem') || '".'
      );
    ELSIF NEW.status = 'pending' AND NEW.invited_by IS NULL THEN
      INSERT INTO public.notifications(user_id, actor_id, type, message)
      SELECT m.user_id, NEW.user_id, 'group_join_request',
             'Uma pessoa solicitou entrar no grupo "' || coalesce(v_group_name, 'de viagem') || '".'
      FROM public.swapstay_custom_group_members m
      WHERE m.group_id = NEW.group_id
        AND m.status = 'active'
        AND m.role IN ('owner', 'admin')
        AND m.user_id <> NEW.user_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status = 'pending' AND NEW.status = 'active' THEN
      INSERT INTO public.notifications(user_id, actor_id, type, message)
      VALUES (
        NEW.user_id,
        NULLIF(v_actor_id, NEW.user_id),
        'group_join_approved',
        'Sua entrada no grupo "' || coalesce(v_group_name, 'de viagem') || '" foi aprovada.'
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.user_id IS DISTINCT FROM v_actor_id
       AND OLD.role <> 'owner'
       AND EXISTS (SELECT 1 FROM public.swapstay_custom_groups g WHERE g.id = v_group_id) THEN
      INSERT INTO public.notifications(user_id, actor_id, type, message)
      VALUES (
        OLD.user_id,
        NULLIF(v_actor_id, OLD.user_id),
        'group_removed',
        'Seu acesso ao grupo "' || coalesce(v_group_name, 'de viagem') || '" foi encerrado.'
      );
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

DROP TRIGGER IF EXISTS custom_group_membership_notifications ON public.swapstay_custom_group_members;
CREATE TRIGGER custom_group_membership_notifications
AFTER INSERT OR UPDATE OF status OR DELETE
ON public.swapstay_custom_group_members
FOR EACH ROW
EXECUTE FUNCTION app_private.notify_custom_group_membership_event();

REVOKE ALL ON FUNCTION app_private.notify_custom_group_membership_event()
FROM PUBLIC, anon, authenticated;
