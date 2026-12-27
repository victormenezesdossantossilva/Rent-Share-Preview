
-- Prevent users from adding themselves to arbitrary conversations. Conversation membership
-- is created only by the guarded SECURITY DEFINER RPCs.
DROP POLICY IF EXISTS conversation_members_insert ON public.conversation_members;

-- Remove redundant permissive policies while preserving the specific ownership policies.
DROP POLICY IF EXISTS comments_own ON public.comments;
DROP POLICY IF EXISTS "Users can view comments" ON public.comments;
DROP POLICY IF EXISTS follows_own ON public.follows;
DROP POLICY IF EXISTS "Users can view follows" ON public.follows;
DROP POLICY IF EXISTS likes_own ON public.post_likes;
DROP POLICY IF EXISTS "Users can view likes" ON public.post_likes;
DROP POLICY IF EXISTS posts_own_delete ON public.posts;
DROP POLICY IF EXISTS posts_own_write ON public.posts;
DROP POLICY IF EXISTS posts_own_update ON public.posts;
DROP POLICY IF EXISTS posts_public_read ON public.posts;
DROP POLICY IF EXISTS profiles_select ON public.profiles;

-- Internal implementation functions must not be callable directly by API roles.
REVOKE USAGE ON SCHEMA app_private FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA app_private FROM PUBLIC, anon, authenticated;

-- Public wrappers run with their trusted owner privileges; internal implementations
-- still validate auth.uid() and object-level authorization.
ALTER FUNCTION public.cancel_exchange_request(uuid) SECURITY DEFINER;
ALTER FUNCTION public.cancel_exchange_request(uuid) SET search_path = '';
ALTER FUNCTION public.create_rental_booking(uuid) SECURITY DEFINER;
ALTER FUNCTION public.create_rental_booking(uuid) SET search_path = '';
ALTER FUNCTION public.marketplace_listings() SECURITY DEFINER;
ALTER FUNCTION public.marketplace_listings() SET search_path = '';
ALTER FUNCTION public.my_conversations() SECURITY DEFINER;
ALTER FUNCTION public.my_conversations() SET search_path = '';
ALTER FUNCTION public.respond_exchange_request(uuid, text) SECURITY DEFINER;
ALTER FUNCTION public.respond_exchange_request(uuid, text) SET search_path = '';
ALTER FUNCTION public.send_exchange_request(uuid, uuid, text) SECURITY DEFINER;
ALTER FUNCTION public.send_exchange_request(uuid, uuid, text) SET search_path = '';
ALTER FUNCTION public.start_conversation(uuid) SECURITY DEFINER;
ALTER FUNCTION public.start_conversation(uuid) SET search_path = '';
ALTER FUNCTION public.start_direct_conversation(uuid) SECURITY DEFINER;
ALTER FUNCTION public.start_direct_conversation(uuid) SET search_path = '';
ALTER FUNCTION public.touch_conversation(uuid) SECURITY DEFINER;
ALTER FUNCTION public.touch_conversation(uuid) SET search_path = '';

REVOKE EXECUTE ON FUNCTION public.cancel_exchange_request(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.create_rental_booking(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.marketplace_listings() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.my_conversations() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.respond_exchange_request(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.send_exchange_request(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.start_conversation(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.start_direct_conversation(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.touch_conversation(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.cancel_exchange_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_rental_booking(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.marketplace_listings() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_conversations() TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_exchange_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_exchange_request(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_conversation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_direct_conversation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.touch_conversation(uuid) TO authenticated;
