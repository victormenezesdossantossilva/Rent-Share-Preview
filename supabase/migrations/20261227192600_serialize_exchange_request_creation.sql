
CREATE OR REPLACE FUNCTION app_private.send_exchange_request_impl(
  p_listing_id uuid,
  p_offered_week_id uuid DEFAULT NULL,
  p_message text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  me uuid := (SELECT auth.uid());
  req_id uuid;
  owner_id uuid;
  listing_title text;
  initial_week_id uuid;
  target_week_id uuid;
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;
  IF p_listing_id IS NULL THEN
    RAISE EXCEPTION 'Anúncio inválido';
  END IF;
  IF p_message IS NOT NULL AND char_length(p_message) > 1000 THEN
    RAISE EXCEPTION 'Mensagem muito longa';
  END IF;

  SELECT l.week_id INTO initial_week_id
  FROM public.listings l
  WHERE l.id = p_listing_id;

  IF NOT FOUND OR initial_week_id IS NULL THEN
    RAISE EXCEPTION 'Oferta de troca indisponível';
  END IF;

  PERFORM app_private.lock_marketplace_weeks(
    ARRAY[initial_week_id, p_offered_week_id]
  );

  SELECT l.owner_id, l.title, target_week.id
    INTO owner_id, listing_title, target_week_id
  FROM public.listings l
  JOIN public.weeks target_week ON target_week.id = l.week_id
  JOIN public.ownerships target_owner ON target_owner.id = target_week.ownership_id
  WHERE l.id = p_listing_id
    AND l.status = 'active'
    AND l.listing_type = 'exchange'
    AND target_week.status = 'available'
    AND target_owner.owner_id = l.owner_id
  FOR SHARE OF l, target_week;

  IF owner_id IS NULL OR target_week_id IS DISTINCT FROM initial_week_id THEN
    RAISE EXCEPTION 'Oferta de troca indisponível';
  END IF;

  IF owner_id = me THEN
    RAISE EXCEPTION 'Você não pode solicitar troca da própria oferta';
  END IF;

  IF p_offered_week_id IS NOT NULL THEN
    PERFORM 1
    FROM public.weeks w
    JOIN public.ownerships o ON o.id = w.ownership_id
    WHERE w.id = p_offered_week_id
      AND o.owner_id = me
      AND w.status = 'available'
    FOR SHARE OF w;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'A semana oferecida não pertence a você ou não está disponível';
    END IF;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.exchange_requests er
    WHERE er.listing_id = p_listing_id
      AND er.requester_id = me
      AND er.status = 'pending'
  ) THEN
    RAISE EXCEPTION 'Você já enviou uma solicitação para esta oferta';
  END IF;

  INSERT INTO public.exchange_requests(
    listing_id, requester_id, offered_week_id, message, status
  )
  VALUES (
    p_listing_id, me, p_offered_week_id, nullif(trim(p_message), ''), 'pending'
  )
  RETURNING id INTO req_id;

  INSERT INTO public.notifications(user_id,actor_id,type,message)
  VALUES (
    me,
    owner_id,
    'exchange_request_sent',
    'Sua solicitação de troca para ' ||
      coalesce(listing_title,'a oportunidade') ||
      ' foi enviada. Acompanhe em Mensagens > Solicitações > Enviadas.'
  );

  RETURN req_id;
END;
$function$;

CREATE UNIQUE INDEX IF NOT EXISTS exchange_requests_one_pending_per_requester_listing_idx
ON public.exchange_requests(listing_id, requester_id)
WHERE status = 'pending';
