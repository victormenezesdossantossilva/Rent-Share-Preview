
REVOKE INSERT, UPDATE ON TABLE public.profiles FROM authenticated;
GRANT INSERT (id, full_name) ON TABLE public.profiles TO authenticated;
GRANT UPDATE (
  full_name, username, avatar_url, bio, city, state, country, updated_at
) ON TABLE public.profiles TO authenticated;
