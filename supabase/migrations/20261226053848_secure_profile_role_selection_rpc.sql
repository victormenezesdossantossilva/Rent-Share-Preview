
create or replace function app_private.set_my_account_roles_impl(p_roles text[])
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null then raise exception 'authentication_required' using errcode='28000'; end if;
 if not exists(select 1 from app_private.user_identity where user_id=v_uid) then raise exception 'cpf_registration_required' using errcode='42501'; end if;
 if coalesce(cardinality(p_roles),0)<1 or cardinality(p_roles)>2 or not (p_roles <@ array['traveler','host']::text[]) then
  raise exception 'invalid_account_roles' using errcode='22023';
 end if;
 perform set_config('app.allow_onboarding_update','on',true);
 update public.profiles set account_roles=p_roles,updated_at=now() where id=v_uid;
 perform set_config('app.allow_onboarding_update','off',true);
 return true;
end;
$$;
revoke all on function app_private.set_my_account_roles_impl(text[]) from public,anon;
grant execute on function app_private.set_my_account_roles_impl(text[]) to authenticated;
create or replace function public.set_my_account_roles(p_roles text[])
returns boolean language sql security invoker set search_path=''
as $$ select app_private.set_my_account_roles_impl(p_roles); $$;
revoke all on function public.set_my_account_roles(text[]) from public,anon;
grant execute on function public.set_my_account_roles(text[]) to authenticated;
