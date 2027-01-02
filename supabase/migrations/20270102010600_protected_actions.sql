-- Integration only. Requires the previous release controls, terms, quotes and session checks.
begin;

-- Only the signed-in member gets a capped, coarse inventory. No raw identifiers,
-- addresses, tokens, device fingerprints or user-agent strings are returned.
create function public.my_device_sessions()
returns table (current_session boolean, platform text, started_at timestamptz, expires_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 return query
  select s.id::text=auth.jwt()->>'session_id',
   case
    when s.user_agent ~* '(iPhone|iPad|iPod)' then 'iOS'
    when s.user_agent ~* 'Android' then 'Android'
    when s.user_agent ~* 'Windows' then 'Windows'
    when s.user_agent ~* 'Macintosh' then 'macOS'
    when s.user_agent ~* 'Linux' then 'Linux'
    else 'other'
   end, s.created_at, s.not_after
  from auth.sessions s
  where s.user_id=auth.uid() and (s.not_after is null or s.not_after>statement_timestamp())
  order by 1 desc, s.created_at desc nulls last,s.id limit 20;
end $$;
revoke all on function public.my_device_sessions() from public,anon;
grant execute on function public.my_device_sessions() to authenticated;

-- A SECURITY DEFINER RPC can legitimately run outside RLS. Keep the original
-- role, version and price checks behind a separate, session-bound entry point.
alter function public.release_console(text,boolean,boolean) set schema app_private;
alter function public.accept_market_terms(text) set schema app_private;
alter function public.create_quoted_rental_booking(uuid,numeric,date,date) set schema app_private;
revoke all on function app_private.release_console(text,boolean,boolean),
 app_private.accept_market_terms(text),app_private.create_quoted_rental_booking(uuid,numeric,date,date)
 from public,anon,authenticated;

create function public.release_console(p_feature text default null,p_expected boolean default null,p_enabled boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 if p_feature is not null and not exists(
  select from auth.mfa_factors f where f.user_id=auth.uid() and f.status='verified'
 ) then raise exception 'second_factor_required' using errcode='42501'; end if;
 return app_private.release_console(p_feature,p_expected,p_enabled);
end $$;
create function public.accept_market_terms(p_version text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 perform app_private.accept_market_terms(p_version);
end $$;
create function public.create_quoted_rental_booking(
 p_listing_id uuid,p_expected_price numeric,p_start_date date,p_end_date date
) returns public.rental_bookings language plpgsql security definer set search_path='' as $$
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 return app_private.create_quoted_rental_booking(p_listing_id,p_expected_price,p_start_date,p_end_date);
end $$;
revoke all on function public.release_console(text,boolean,boolean),public.accept_market_terms(text),
 public.create_quoted_rental_booking(uuid,numeric,date,date) from public,anon;
grant execute on function public.release_console(text,boolean,boolean),public.accept_market_terms(text),
 public.create_quoted_rental_booking(uuid,numeric,date,date) to authenticated;

-- Also cover authenticated writes by older RPCs, without changing background jobs.
-- Valid member sessions may cancel during maintenance.
create function app_private.require_market_session() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if (auth.uid() is not null or auth.jwt()->>'role'='authenticated') and not public.my_session_ready()
 then raise exception 'session_required' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function app_private.require_market_session() from public,anon,authenticated;
create trigger check_member_session before insert or update on public.rental_bookings
for each row execute function app_private.require_market_session();
create trigger check_member_session before insert or update on public.exchange_requests
for each row execute function app_private.require_market_session();
commit;
