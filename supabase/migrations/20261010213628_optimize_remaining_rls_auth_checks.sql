
ALTER POLICY profiles_update_own ON public.profiles
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

ALTER POLICY ownerships_own ON public.ownerships
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

ALTER POLICY weeks_own ON public.weeks
  USING (EXISTS (
    SELECT 1 FROM public.ownerships o
    WHERE o.id = weeks.ownership_id AND o.owner_id = (SELECT auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.ownerships o
    WHERE o.id = weeks.ownership_id AND o.owner_id = (SELECT auth.uid())
  ));

ALTER POLICY listings_insert_own ON public.listings
  WITH CHECK (owner_id = (SELECT auth.uid()));
ALTER POLICY listings_update_own ON public.listings
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
ALTER POLICY listings_delete_own ON public.listings
  USING (owner_id = (SELECT auth.uid()));

ALTER POLICY conversation_members_read ON public.conversation_members
  USING (user_id = (SELECT auth.uid()));

ALTER POLICY conversations_members ON public.conversations
  USING (EXISTS (
    SELECT 1 FROM public.conversation_members cm
    WHERE cm.conversation_id = conversations.id
      AND cm.user_id = (SELECT auth.uid())
  ));

ALTER POLICY documents_own ON public.documents
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
