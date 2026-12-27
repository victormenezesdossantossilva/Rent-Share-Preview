
-- Prevent clients from self-assigning privileged or verified profile state.
REVOKE INSERT (account_roles, onboarding_completed, is_verified, phone)
ON TABLE public.profiles FROM authenticated;
REVOKE UPDATE (account_roles, onboarding_completed, is_verified, phone)
ON TABLE public.profiles FROM authenticated;
