create or replace function app_private.marketplace_listings_impl()
returns table (
  listing_id uuid,
  week_id uuid,
  owner_id uuid,
  listing_type text,
  title text,
  description text,
  price numeric,
  currency text,
  resort_id uuid,
  resort_name text,
  city text,
  state text,
  cover_url text,
  start_date date,
  end_date date,
  owner_name text,
  owner_verified boolean,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication_required' using errcode = '28000';
  end if;

  return query
  select l.id, l.week_id, l.owner_id, l.listing_type, l.title, l.description,
         l.price, l.currency, r.id, r.name, r.city, r.state, r.cover_url,
         w.start_date, w.end_date, p.full_name, p.is_verified, l.created_at
  from public.listings l
  join public.weeks w on w.id = l.week_id
  join public.ownerships o on o.id = w.ownership_id
  join public.resorts r on r.id = o.resort_id
  join public.profiles p on p.id = l.owner_id
  where l.status = 'active'
  order by l.created_at desc
  limit 200;
end;
$$;

revoke all on function app_private.marketplace_listings_impl() from public, anon, authenticated;

create or replace function public.marketplace_listings()
returns table (
  listing_id uuid,
  week_id uuid,
  owner_id uuid,
  listing_type text,
  title text,
  description text,
  price numeric,
  currency text,
  resort_id uuid,
  resort_name text,
  city text,
  state text,
  cover_url text,
  start_date date,
  end_date date,
  owner_name text,
  owner_verified boolean,
  created_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$
  select * from app_private.marketplace_listings_impl();
$$;

revoke all on function public.marketplace_listings() from public, anon;
grant execute on function public.marketplace_listings() to authenticated;