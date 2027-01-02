-- Integration only. Add restrictions to existing policies without granting access.
begin;
create function public.my_session_ready() returns boolean language sql
stable security definer set search_path='' as $$
 select exists(
   select from auth.sessions s join auth.users u on u.id=s.user_id
   where s.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
   and (s.not_after is null or s.not_after>statement_timestamp())
   and (u.banned_until is null or u.banned_until<=statement_timestamp())
   and (not exists(select from auth.mfa_factors f where f.user_id=s.user_id and f.status='verified')
        or (s.aal::text='aal2' and auth.jwt()->>'aal'='aal2'))
 )
$$;
revoke all on function public.my_session_ready() from public,anon;
grant execute on function public.my_session_ready() to authenticated;

-- Applies to authenticated callers only. Existing ownership rules remain necessary.
do $$
declare rel text;
begin
 foreach rel in array array['messages','conversations','notifications','push_subscriptions',
 'luma_crm_admins','luma_crm_records','luma_support_cases','luma_travel_profiles',
 'luma_personalization_consents','swapstay_ai_messages','rental_bookings','exchange_requests']
 loop
  if to_regclass(format('public.%I',rel)) is not null then
   execute format('create policy session_assurance on public.%I as restrictive for all to authenticated
      using ((select public.my_session_ready())) with check ((select public.my_session_ready()))',rel);
  end if;
 end loop;
end $$;

-- A temporary password sign-in for erasure must also complete any enrolled factor.
-- Validate against the live Auth session. No client-provided assurance value.
create or replace function public.erasure_check(subject uuid,login_session uuid)
returns text language plpgsql security definer set search_path='' as $$
begin
 if not exists(
   select from auth.sessions s join auth.users u on u.id=s.user_id
   join public.profiles p on p.id=u.id
   where s.user_id=subject and s.id=login_session and u.email_confirmed_at is not null
   and (s.not_after is null or s.not_after>now()) and (u.banned_until is null or u.banned_until<now())
   and s.created_at between now()-interval '2 minutes' and now()
   and (s.aal::text='aal2' or not exists(select from auth.mfa_factors f where f.user_id=subject and f.status='verified'))
 ) then return 'reauth'; end if;
 return app_private.erasure_blocker(subject);
end $$;
revoke all on function public.erasure_check(uuid,uuid) from public,anon,authenticated;
grant execute on function public.erasure_check(uuid,uuid) to service_role;
commit;
