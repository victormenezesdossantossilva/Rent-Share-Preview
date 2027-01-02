begin;
create table app_private.market_terms (
 version text primary key check(length(btrim(version))>0),
 published_at timestamptz not null default now(),
 active boolean not null default false
);
create unique index one_active_market_terms on app_private.market_terms(active) where active;
create table app_private.market_acceptance (
 member uuid references public.profiles(id) on delete cascade,
 version text references app_private.market_terms(version),
 accepted_at timestamptz not null default now(),
 primary key(member,version)
);
create table app_private.week_clearance (
 week_id uuid primary key references public.weeks(id) on delete cascade,
 owner_id uuid not null references public.profiles(id) on delete cascade,
 ownership_id uuid not null, starts date not null, ends date not null,
 valid_until timestamptz not null, check(ends>starts)
);
alter table app_private.market_terms enable row level security;
alter table app_private.market_acceptance enable row level security;
alter table app_private.week_clearance enable row level security;
revoke all on app_private.market_terms,app_private.market_acceptance,app_private.week_clearance from public,anon,authenticated;
create function public.accept_market_terms(p_version text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select from app_private.market_terms
     where version=p_version and active and published_at<=now()) then
   raise exception 'market_terms_unavailable';
 end if;
 insert into app_private.market_acceptance(member,version) values(auth.uid(),p_version) on conflict do nothing;
end $$;
revoke all on function public.accept_market_terms(text) from public,anon;
grant execute on function public.accept_market_terms(text) to authenticated;
create function app_private.week_cleared(target uuid,actor uuid) returns boolean
language sql stable set search_path='' as $$
 select exists(select from public.weeks w join public.ownerships o on o.id=w.ownership_id
 join app_private.week_clearance c on c.week_id=w.id and c.ownership_id=o.id and c.owner_id=o.owner_id
 where w.id=target and o.owner_id=actor and w.start_date=c.starts and w.end_date=c.ends and c.valid_until>statement_timestamp())
$$;
create function app_private.guard_market_commitment() returns trigger
language plpgsql security definer set search_path='' as $$
declare host uuid; guest uuid; target uuid; offered uuid; is_swap boolean:=tg_table_name='exchange_requests';
begin
 if tg_op='UPDATE' and new.status in ('cancelled','rejected','completed') then return new; end if;
 if not app_private.feature_on(case when is_swap then 'exchanges' else 'rentals' end) then
    raise exception 'market_paused';
 end if;
 if is_swap then guest:=new.requester_id; offered:=new.offered_week_id;
 else guest:=new.renter_id; end if;
 select l.owner_id,l.week_id into host,target from public.listings l where l.id=new.listing_id;
 if not app_private.week_cleared(target,host) or (is_swap and not app_private.week_cleared(offered,guest)) then
    raise exception 'week_rights_required';
 end if;
 if not exists(select from app_private.market_terms t
   join app_private.market_acceptance h on h.version=t.version and h.member=host
   join app_private.market_acceptance g on g.version=t.version and g.member=guest
   where t.active and t.published_at<=now()) then raise exception 'market_terms_required'; end if;
 return new;
end $$;
revoke all on function app_private.week_cleared(uuid,uuid),app_private.guard_market_commitment() from public,anon,authenticated;
create trigger rental_release before insert or update of status,listing_id,renter_id on public.rental_bookings
for each row execute function app_private.guard_market_commitment();
create trigger exchange_release before insert or update of status,listing_id,requester_id,offered_week_id on public.exchange_requests
for each row execute function app_private.guard_market_commitment();
commit;
