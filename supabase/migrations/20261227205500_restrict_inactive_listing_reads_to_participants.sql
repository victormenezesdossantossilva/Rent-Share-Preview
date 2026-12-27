CREATE OR REPLACE FUNCTION app_private.can_view_listing(
  p_listing_id uuid,
  p_owner_id uuid,
  p_status text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT
    (SELECT auth.uid()) IS NOT NULL
    AND (
      p_owner_id = (SELECT auth.uid())
      OR p_status = 'active'
      OR EXISTS (
        SELECT 1
        FROM public.rental_bookings rb
        WHERE rb.listing_id = p_listing_id
          AND rb.renter_id = (SELECT auth.uid())
      )
      OR EXISTS (
        SELECT 1
        FROM public.exchange_requests er
        WHERE er.listing_id = p_listing_id
          AND er.requester_id = (SELECT auth.uid())
      )
    );
$function$;

REVOKE ALL ON FUNCTION app_private.can_view_listing(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION app_private.can_view_listing(uuid, uuid, text) TO authenticated;

DROP POLICY IF EXISTS listings_select ON public.listings;
CREATE POLICY listings_select
ON public.listings
FOR SELECT
TO authenticated
USING (app_private.can_view_listing(id, owner_id, status));
