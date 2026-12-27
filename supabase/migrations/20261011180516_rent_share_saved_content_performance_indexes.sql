
CREATE INDEX IF NOT EXISTS saved_listings_listing_id_idx ON public.saved_listings (listing_id);
CREATE INDEX IF NOT EXISTS saved_posts_post_id_idx ON public.saved_posts (post_id);
CREATE INDEX IF NOT EXISTS story_views_viewer_id_idx ON public.story_views (viewer_id);

DROP POLICY IF EXISTS "Users read their saved listings" ON public.saved_listings;
CREATE POLICY "Users read their saved listings" ON public.saved_listings FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
DROP POLICY IF EXISTS "Users save their own listings" ON public.saved_listings;
CREATE POLICY "Users save their own listings" ON public.saved_listings FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
DROP POLICY IF EXISTS "Users unsave their own listings" ON public.saved_listings;
CREATE POLICY "Users unsave their own listings" ON public.saved_listings FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users read their saved posts" ON public.saved_posts;
CREATE POLICY "Users read their saved posts" ON public.saved_posts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
DROP POLICY IF EXISTS "Users save their own posts" ON public.saved_posts;
CREATE POLICY "Users save their own posts" ON public.saved_posts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
DROP POLICY IF EXISTS "Users unsave their own posts" ON public.saved_posts;
CREATE POLICY "Users unsave their own posts" ON public.saved_posts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users read story views they are allowed to see" ON public.story_views;
CREATE POLICY "Users read story views they are allowed to see" ON public.story_views FOR SELECT TO authenticated
USING (viewer_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.author_id = (select auth.uid())));
DROP POLICY IF EXISTS "Users register their own story views" ON public.story_views;
CREATE POLICY "Users register their own story views" ON public.story_views FOR INSERT TO authenticated WITH CHECK (viewer_id = (select auth.uid()));

DROP POLICY IF EXISTS "Users manage their own preferences" ON public.user_preferences;
CREATE POLICY "Users manage their own preferences" ON public.user_preferences FOR ALL TO authenticated
USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
