-- Integration only. No text, approval or acceptance is seeded here.
begin;

-- A previously approved week must not regain eligibility if old values are restored.
alter table app_private.week_clearance add column invalidated_at timestamptz;
create function app_private.invalidate_clearance() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_table_name='weeks' then
  update app_private.week_clearance set invalidated_at=clock_timestamp()
   where week_id=old.id and invalidated_at is null;
 else
  update app_private.week_clearance set invalidated_at=clock_timestamp()
   where ownership_id=old.id and invalidated_at is null;
 end if;
 return new;
end $$;
revoke all on function app_private.invalidate_clearance() from public,anon,authenticated;
create index week_clearance_ownership on app_private.week_clearance(ownership_id);
create trigger recheck_period after update of start_date,end_date,ownership_id on public.weeks
 for each row when ((old.start_date,old.end_date,old.ownership_id) is distinct from (new.start_date,new.end_date,new.ownership_id))
 execute function app_private.invalidate_clearance();
create trigger recheck_property after update of owner_id,resort_id,unit_identifier,ownership_type,purchase_reference,verified on public.ownerships
 for each row when ((old.owner_id,old.resort_id,old.unit_identifier,old.ownership_type,old.purchase_reference,old.verified)
 is distinct from (new.owner_id,new.resort_id,new.unit_identifier,new.ownership_type,new.purchase_reference,new.verified))
 execute function app_private.invalidate_clearance();
create or replace function app_private.week_cleared(target uuid,actor uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(select from public.weeks w join public.ownerships o on o.id=w.ownership_id
 join app_private.week_clearance c on c.week_id=w.id and c.ownership_id=o.id and c.owner_id=o.owner_id
 where w.id=target and o.owner_id=actor and w.start_date=c.starts and w.end_date=c.ends
  and c.invalidated_at is null and isfinite(c.valid_until) and c.valid_until>statement_timestamp())
$$;

-- Published terms are append-only. Prior drafts without approved text are ineligible.
alter table app_private.market_terms add column terms_text text,add column cancellation_text text,add column responsibility_text text;
create function app_private.freeze_terms() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='DELETE' then raise exception 'terms_version_immutable'; end if;
 if tg_op='UPDATE' and (old.version,old.published_at,old.terms_text,old.cancellation_text,old.responsibility_text)
  is distinct from (new.version,new.published_at,new.terms_text,new.cancellation_text,new.responsibility_text)
 then raise exception 'terms_version_immutable'; end if;
 if new.active and (nullif(btrim(new.terms_text),'') is null or nullif(btrim(new.cancellation_text),'') is null or
  nullif(btrim(new.responsibility_text),'') is null or not isfinite(new.published_at))
 then raise exception 'terms_incomplete'; end if;
 return new;
end $$;
revoke all on function app_private.freeze_terms() from public,anon,authenticated;
create trigger preserve_market_terms before insert or update or delete on app_private.market_terms
for each row execute function app_private.freeze_terms();

create function app_private.current_market_version() returns text language sql stable set search_path='' as $$
 select version from app_private.market_terms where active and published_at<=statement_timestamp()
  and isfinite(published_at) and nullif(btrim(terms_text),'') is not null
  and nullif(btrim(cancellation_text),'') is not null and nullif(btrim(responsibility_text),'') is not null
$$;
revoke all on function app_private.current_market_version() from public,anon,authenticated;
create or replace function app_private.feature_on(key text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from app_private.release_controls where feature=key and enabled)
 and exists(select from app_private.release_controls where feature='maintenance' and not enabled)
 and (key not in ('rentals','exchanges') or app_private.current_market_version() is not null)
$$;
create or replace function public.release_console(p_feature text default null,p_expected boolean default null,p_enabled boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 if p_feature is not null and not exists(select from auth.mfa_factors where user_id=auth.uid() and status='verified')
 then raise exception 'second_factor_required' using errcode='42501'; end if;
 if p_feature in ('rentals','exchanges') and p_enabled and app_private.current_market_version() is null
 then raise exception 'market_terms_required'; end if;
 return app_private.release_console(p_feature,p_expected,p_enabled);
end $$;

create function public.my_market_terms() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 return (select jsonb_build_object('version',t.version,'published',t.published_at,
   'terms',t.terms_text,'cancellation',t.cancellation_text,'responsibilities',t.responsibility_text,
   'accepted',a.accepted_at,'subject',auth.uid())
   from app_private.market_terms t left join app_private.market_acceptance a on a.version=t.version and a.member=auth.uid()
   where t.version=app_private.current_market_version());
end $$;
-- No older client can implicitly accept a version without the corresponding document.
revoke all on function public.accept_market_terms(text) from public,anon,authenticated;
create function public.confirm_market_terms(p_version text,p_expected_owner uuid) returns timestamptz
language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if not public.my_session_ready() or me is distinct from p_expected_owner
 then raise exception 'session_required' using errcode='42501'; end if;
 perform 1 from app_private.market_terms where version=p_version and active for share;
 if not found or p_version is distinct from app_private.current_market_version() then raise exception 'market_terms_unavailable'; end if;
 perform app_private.accept_market_terms(p_version);
 return (select accepted_at from app_private.market_acceptance where member=me and version=p_version);
end $$;
revoke all on function public.my_market_terms(),public.confirm_market_terms(text,uuid) from public,anon;
grant execute on function public.my_market_terms(),public.confirm_market_terms(text,uuid) to authenticated;
-- Only the owner can inspect readiness. No third-party evidence or identifiers.
create function public.my_week_readiness(p_week uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 return (select jsonb_build_object('subject',me,'week',w.id,'cleared',app_private.week_cleared(w.id,me))
  from public.weeks w join public.ownerships o on o.id=w.ownership_id where w.id=p_week and o.owner_id=me);
end $$;
revoke all on function public.my_week_readiness(uuid) from public,anon;
grant execute on function public.my_week_readiness(uuid) to authenticated;
commit;
