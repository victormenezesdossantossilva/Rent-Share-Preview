
GRANT SELECT (
  id, full_name, username, avatar_url, bio, city, state, country,
  is_verified, created_at, updated_at
) ON TABLE public.profiles TO anon, authenticated;
