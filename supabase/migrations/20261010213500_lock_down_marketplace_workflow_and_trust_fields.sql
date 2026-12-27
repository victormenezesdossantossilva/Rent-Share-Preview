
-- User-facing tables: keep read access scoped and route workflow mutations through guarded RPCs.
DROP POLICY IF EXISTS exchange_requests_insert_requester ON public.exchange_requests;
DROP POLICY IF EXISTS exchange_requests_update_owner_response ON public.exchange_requests;
DROP POLICY IF EXISTS exchange_requests_update_requester_cancel ON public.exchange_requests;

DROP POLICY IF EXISTS rental_bookings_parties ON public.rental_bookings;
CREATE POLICY rental_bookings_read_parties ON public.rental_bookings
  FOR SELECT TO authenticated
  USING (
    renter_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = rental_bookings.listing_id
        AND l.owner_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS verification_own ON public.verification_requests;
CREATE POLICY verification_read_own ON public.verification_requests
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY verification_insert_pending ON public.verification_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND status = 'pending');

-- Profile trust flags must be controlled by the platform, not the profile owner.
REVOKE SELECT, INSERT, UPDATE ON public.profiles FROM authenticated;
GRANT SELECT (id, full_name, username, avatar_url, bio, city, state, country, is_verified, created_at, updated_at)
  ON public.profiles TO authenticated;
GRANT INSERT (id, full_name, username, avatar_url, bio, phone, city, state, country, updated_at)
  ON public.profiles TO authenticated;
GRANT UPDATE (full_name, username, avatar_url, bio, phone, city, state, country, updated_at)
  ON public.profiles TO authenticated;

-- Property verification flag must not be self-assigned.
REVOKE INSERT, UPDATE ON public.ownerships FROM authenticated;
GRANT INSERT (owner_id, resort_id, unit_identifier, ownership_type, purchase_reference)
  ON public.ownerships TO authenticated;
GRANT UPDATE (resort_id, unit_identifier, ownership_type, purchase_reference)
  ON public.ownerships TO authenticated;
