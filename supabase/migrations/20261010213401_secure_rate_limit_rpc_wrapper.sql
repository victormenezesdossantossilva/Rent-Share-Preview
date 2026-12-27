
ALTER FUNCTION public.check_api_rate_limit(uuid, text, integer, integer) SECURITY DEFINER;
ALTER FUNCTION public.check_api_rate_limit(uuid, text, integer, integer) SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.check_api_rate_limit(uuid, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_api_rate_limit(uuid, text, integer, integer) TO authenticated;
