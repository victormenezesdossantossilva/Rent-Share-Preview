
create or replace function app_private.protect_profile_onboarding_state()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if auth.uid()=old.id
    and new.onboarding_completed is distinct from old.onboarding_completed
    and current_setting('app.allow_onboarding_update',true) is distinct from 'on' then
  raise exception 'Use complete_my_onboarding to change onboarding state' using errcode='42501';
 end if;
 return new;
end;
$$;

create or replace function app_private.complete_my_onboarding_impl(p_roles text[])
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
 update public.profiles set account_roles=p_roles,onboarding_completed=true,updated_at=now() where id=v_uid;
 perform set_config('app.allow_onboarding_update','off',true);
 return true;
end;
$$;
revoke all on function app_private.complete_my_onboarding_impl(text[]) from public,anon;
grant execute on function app_private.complete_my_onboarding_impl(text[]) to authenticated;
