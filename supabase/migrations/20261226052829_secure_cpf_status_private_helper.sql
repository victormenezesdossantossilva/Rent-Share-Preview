
create or replace function app_private.has_registered_cpf_impl()
returns boolean
language sql
security definer
set search_path = ''
as $$ select exists(select 1 from app_private.user_identity where user_id=auth.uid()); $$;
revoke all on function app_private.has_registered_cpf_impl() from public, anon;
grant execute on function app_private.has_registered_cpf_impl() to authenticated;

create or replace function public.has_registered_cpf()
returns boolean
language sql
security invoker
set search_path = ''
as $$ select app_private.has_registered_cpf_impl(); $$;
revoke all on function public.has_registered_cpf() from public, anon;
grant execute on function public.has_registered_cpf() to authenticated;
