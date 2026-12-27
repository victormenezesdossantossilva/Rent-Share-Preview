
create or replace function app_private.protect_profile_onboarding_state()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 if auth.uid()=old.id
    and (
      new.onboarding_completed is distinct from old.onboarding_completed
      or new.account_roles is distinct from old.account_roles
    )
    and current_setting('app.allow_onboarding_update',true) is distinct from 'on' then
  raise exception 'Use complete_my_onboarding to change account roles or onboarding state' using errcode='42501';
 end if;
 return new;
end;
$$;

create or replace function app_private.enforce_host_role()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is not null and not exists(
  select 1 from public.profiles p where p.id=v_uid and p.account_roles @> array['host']::text[]
 ) then
  raise exception 'host_role_required' using errcode='42501';
 end if;
 return new;
end;
$$;
revoke all on function app_private.enforce_host_role() from public,anon,authenticated;

do $$
declare t text;
begin
 foreach t in array array['host_properties','ownerships','weeks','listings'] loop
  if to_regclass('public.'||t) is not null then
   execute format('drop trigger if exists enforce_host_role on public.%I',t);
   execute format('create trigger enforce_host_role before insert or update on public.%I for each row execute function app_private.enforce_host_role()',t);
  end if;
 end loop;
end $$;
