
create or replace function app_private.register_my_cpf_impl(p_cpf text)
returns boolean language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_cpf text:=regexp_replace(coalesce(p_cpf,''),'[^0-9]','','g'); v_key text; v_fingerprint text; v_existing text;
begin
 if v_uid is null then raise exception 'authentication_required' using errcode='28000'; end if;
 if not app_private.is_valid_cpf(v_cpf) then raise exception 'cpf_invalid' using errcode='22023'; end if;
 select decrypted_secret into v_key from vault.decrypted_secrets where name='swapstay_cpf_hmac_key' limit 1;
 if v_key is null then raise exception 'cpf_service_unavailable'; end if;
 v_fingerprint:=encode(extensions.hmac(v_cpf,v_key,'sha256'),'hex');
 select cpf_fingerprint into v_existing from app_private.user_identity where user_id=v_uid;
 if v_existing is not null then
  if v_existing=v_fingerprint then return true; end if;
  raise exception 'cpf_already_registered' using errcode='23505';
 end if;
 insert into app_private.user_identity(user_id,cpf_fingerprint) values(v_uid,v_fingerprint);
 return true;
exception when unique_violation then raise exception 'cpf_already_registered' using errcode='23505';
end;
$$;
revoke all on function app_private.register_my_cpf_impl(text) from public,anon;
grant execute on function app_private.register_my_cpf_impl(text) to authenticated;

create or replace function app_private.protect_profile_onboarding_state()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if auth.uid()=old.id and new.onboarding_completed is distinct from old.onboarding_completed then
  raise exception 'Use complete_my_onboarding to change onboarding state' using errcode='42501';
 end if;
 return new;
end;
$$;
drop trigger if exists protect_profile_onboarding_state on public.profiles;
create trigger protect_profile_onboarding_state before update on public.profiles
for each row execute function app_private.protect_profile_onboarding_state();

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
 update public.profiles set account_roles=p_roles,onboarding_completed=true,updated_at=now() where id=v_uid;
 return true;
end;
$$;
revoke all on function app_private.complete_my_onboarding_impl(text[]) from public,anon;
grant execute on function app_private.complete_my_onboarding_impl(text[]) to authenticated;
create or replace function public.complete_my_onboarding(p_roles text[])
returns boolean language sql security invoker set search_path=''
as $$ select app_private.complete_my_onboarding_impl(p_roles); $$;
revoke all on function public.complete_my_onboarding(text[]) from public,anon;
grant execute on function public.complete_my_onboarding(text[]) to authenticated;

create or replace function app_private.enforce_cpf_registered()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is not null and not exists(select 1 from app_private.user_identity where user_id=v_uid) then
  raise exception 'cpf_registration_required' using errcode='42501';
 end if;
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$$;
revoke all on function app_private.enforce_cpf_registered() from public,anon,authenticated;

do $$
declare t text;
begin
 foreach t in array array['listings','weeks','ownerships','exchange_requests','rental_bookings','messages','host_properties','user_reviews'] loop
  if to_regclass('public.'||t) is not null then
   execute format('drop trigger if exists enforce_cpf_registered on public.%I',t);
   execute format('create trigger enforce_cpf_registered before insert or update or delete on public.%I for each row execute function app_private.enforce_cpf_registered()',t);
  end if;
 end loop;
end $$;
