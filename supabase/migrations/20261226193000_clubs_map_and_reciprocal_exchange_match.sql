-- SwapStay: verified destination map + reciprocal exchange matching.
-- Coordinates are city centers sourced from Open-Meteo/GeoNames, never member locations.

alter table public.resorts
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists geo_precision text,
  add column if not exists geo_source text,
  add column if not exists geo_updated_at timestamptz,
  add column if not exists geo_status text,
  add column if not exists geo_attempted_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='resorts_geo_latitude_range' and conrelid='public.resorts'::regclass) then
    alter table public.resorts add constraint resorts_geo_latitude_range check (latitude is null or latitude between -90 and 90);
  end if;
  if not exists (select 1 from pg_constraint where conname='resorts_geo_longitude_range' and conrelid='public.resorts'::regclass) then
    alter table public.resorts add constraint resorts_geo_longitude_range check (longitude is null or longitude between -180 and 180);
  end if;
end $$;

alter table public.listings
  add column if not exists desired_resort_ids uuid[] not null default '{}',
  add column if not exists desired_regions text[] not null default '{}',
  add column if not exists date_flexibility_days integer not null default 7;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='listings_date_flexibility_range' and conrelid='public.listings'::regclass) then
    alter table public.listings add constraint listings_date_flexibility_range check (date_flexibility_days between 0 and 60);
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='resorts_geo_status_check' and conrelid='public.resorts'::regclass) then
    alter table public.resorts add constraint resorts_geo_status_check
      check (geo_status is null or geo_status in ('verified','not_found','retry'));
  end if;
end $$;
create index if not exists resorts_geo_pending_idx
  on public.resorts (geo_status, city, state)
  where is_catalog=true and latitude is null;
create index if not exists resorts_catalog_geo_idx
  on public.resorts (is_catalog, latitude, longitude)
  where latitude is not null and longitude is not null;
create index if not exists listings_desired_resort_ids_gin
  on public.listings using gin (desired_resort_ids);
create index if not exists listings_exchange_match_idx
  on public.listings (status, listing_type, created_at desc)
  where status='active' and listing_type='exchange';

create or replace function app_private.swapstay_public_destination_map_impl()
returns table (
  resort_id uuid,resort_name text,city text,state text,country text,
  latitude double precision,longitude double precision,
  active_listing_count bigint,public_post_count bigint
)
language sql stable security definer set search_path=''
as $$
  select r.id,r.name,r.city,r.state,r.country,r.latitude,r.longitude,
         count(distinct l.id),count(distinct p.id)
  from public.resorts r
  left join public.ownerships o on o.resort_id=r.id
  left join public.weeks w on w.ownership_id=o.id and w.status='available'
  left join public.listings l on l.week_id=w.id and l.owner_id=o.owner_id and l.status='active'
  left join public.posts p on p.resort_id=r.id and p.visibility='public'
  where r.is_catalog=true and r.latitude is not null and r.longitude is not null
  group by r.id,r.name,r.city,r.state,r.country,r.latitude,r.longitude
  order by count(distinct l.id) desc,count(distinct p.id) desc,r.name
  limit 200;
$$;
revoke all on function app_private.swapstay_public_destination_map_impl() from public,anon,authenticated;

create or replace function public.swapstay_public_destination_map()
returns table (
  resort_id uuid,resort_name text,city text,state text,country text,
  latitude double precision,longitude double precision,
  active_listing_count bigint,public_post_count bigint
)
language sql stable security invoker set search_path=''
as $$ select * from app_private.swapstay_public_destination_map_impl(); $$;
revoke all on function public.swapstay_public_destination_map() from public;
grant execute on function public.swapstay_public_destination_map() to anon,authenticated;

create or replace function app_private.swapstay_find_exchange_matches_impl(p_listing_id uuid)
returns table (
  listing_id uuid,title text,resort_name text,city text,state text,
  start_date date,end_date date,cover_url text,
  compatibility_score integer,match_reasons text[]
)
language plpgsql stable security definer set search_path=''
as $$
declare
  v_uid uuid := auth.uid();
  v_source record;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode='28000'; end if;
  select l.id,l.owner_id,l.listing_type,l.status,l.desired_resort_ids,l.desired_regions,
         l.date_flexibility_days,l.image_urls,w.start_date,w.end_date,w.status as week_status,
         r.id as source_resort_id,r.city as source_city,r.state as source_state
  into v_source
  from public.listings l
  join public.weeks w on w.id=l.week_id
  join public.ownerships o on o.id=w.ownership_id and o.owner_id=l.owner_id
  join public.resorts r on r.id=o.resort_id
  where l.id=p_listing_id and l.owner_id=v_uid;
  if not found then raise exception 'listing_not_found_or_not_owned' using errcode='P0002'; end if;
  if v_source.listing_type<>'exchange' or v_source.status<>'active' or v_source.week_status<>'available' then
    raise exception 'source_listing_must_be_active_exchange' using errcode='22023';
  end if;

  return query
  select candidate.id,candidate.title,target_resort.name,target_resort.city,target_resort.state,
         target_week.start_date,target_week.end_date,
         coalesce(candidate.image_urls[1],target_resort.cover_url),
         least(100,greatest(0,
           30
           + greatest(0,25-(abs(v_source.start_date-target_week.start_date)+abs(v_source.end_date-target_week.end_date))::integer)
           + 15
           + case when candidate.description is not null and length(candidate.description)>=80 then 10 else 5 end
           + case when coalesce(candidate.image_urls[1],target_resort.cover_url) is not null then 10 else 0 end
           + 10
         ))::integer,
         array_remove(array[
           'Preferências de destino recíprocas',
           case when v_source.start_date=target_week.start_date and v_source.end_date=target_week.end_date then 'Períodos idênticos' else 'Datas dentro da flexibilidade declarada por ambas as partes' end,
           case when coalesce(candidate.image_urls[1],target_resort.cover_url) is not null then 'Oferta com foto' else null end,
           case when candidate.description is not null and length(candidate.description)>=80 then 'Descrição detalhada' else null end
         ],null)
  from public.listings candidate
  join public.weeks target_week on target_week.id=candidate.week_id and target_week.status='available'
  join public.ownerships target_ownership on target_ownership.id=target_week.ownership_id and target_ownership.owner_id=candidate.owner_id
  join public.resorts target_resort on target_resort.id=target_ownership.resort_id
  where candidate.status='active' and candidate.listing_type='exchange' and candidate.owner_id<>v_uid
    and (
      v_source.desired_resort_ids @> array[target_resort.id]::uuid[]
      or exists(select 1 from unnest(coalesce(v_source.desired_regions,'{}'::text[])) wanted(region)
        where lower(wanted.region) in (lower(target_resort.city),lower(coalesce(target_resort.state,'')),lower(target_resort.city||', '||coalesce(target_resort.state,''))))
    )
    and (
      candidate.desired_resort_ids @> array[v_source.source_resort_id]::uuid[]
      or exists(select 1 from unnest(coalesce(candidate.desired_regions,'{}'::text[])) wanted(region)
        where lower(wanted.region) in (lower(v_source.source_city),lower(coalesce(v_source.source_state,'')),lower(v_source.source_city||', '||coalesce(v_source.source_state,''))))
    )
    and abs(v_source.start_date-target_week.start_date)<=v_source.date_flexibility_days
    and abs(v_source.end_date-target_week.end_date)<=v_source.date_flexibility_days
    and abs(v_source.start_date-target_week.start_date)<=candidate.date_flexibility_days
    and abs(v_source.end_date-target_week.end_date)<=candidate.date_flexibility_days
  order by (abs(v_source.start_date-target_week.start_date)+abs(v_source.end_date-target_week.end_date)) asc,candidate.created_at desc
  limit 50;
end;
$$;
revoke all on function app_private.swapstay_find_exchange_matches_impl(uuid) from public,anon,authenticated;

create or replace function public.swapstay_find_exchange_matches(p_listing_id uuid)
returns table (
  listing_id uuid,title text,resort_name text,city text,state text,
  start_date date,end_date date,cover_url text,
  compatibility_score integer,match_reasons text[]
)
language sql stable security invoker set search_path=''
as $$ select * from app_private.swapstay_find_exchange_matches_impl(p_listing_id); $$;
revoke all on function public.swapstay_find_exchange_matches(uuid) from public,anon;
grant execute on function public.swapstay_find_exchange_matches(uuid) to authenticated;

-- The app_private schema is not exposed through the Data API. These grants let
-- the public SECURITY INVOKER wrappers call only the two explicitly granted helpers.
grant usage on schema app_private to anon,authenticated;
grant execute on function app_private.swapstay_public_destination_map_impl() to anon,authenticated;
grant execute on function app_private.swapstay_find_exchange_matches_impl(uuid) to authenticated;
