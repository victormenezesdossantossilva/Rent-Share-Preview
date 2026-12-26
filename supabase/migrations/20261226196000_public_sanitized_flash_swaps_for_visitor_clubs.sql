-- Public Clubs Flash Swaps payload: only active and available public offer fields.
-- Deliberately excludes owner_id, profile fields, reservations and private proposals.
create or replace function app_private.swapstay_public_flash_swaps_impl()
returns table (
  listing_id uuid,week_id uuid,listing_type text,title text,description text,
  price numeric,currency text,resort_id uuid,resort_name text,city text,state text,
  cover_url text,start_date date,end_date date,created_at timestamptz
)
language sql stable security definer set search_path=''
as $$
  select l.id,l.week_id,l.listing_type,l.title,l.description,
         case when l.listing_type='rental' then l.price else null end,
         l.currency,r.id,r.name,r.city,r.state,
         coalesce(l.image_urls[1],r.cover_url),
         w.start_date,w.end_date,l.created_at
  from public.listings l
  join public.weeks w on w.id=l.week_id and w.status='available'
  join public.ownerships o on o.id=w.ownership_id and o.owner_id=l.owner_id
  join public.resorts r on r.id=o.resort_id
  where l.status='active'
  order by l.created_at desc
  limit 100;
$$;
revoke all on function app_private.swapstay_public_flash_swaps_impl() from public,anon,authenticated;
grant execute on function app_private.swapstay_public_flash_swaps_impl() to anon,authenticated;

create or replace function public.swapstay_public_flash_swaps()
returns table (
  listing_id uuid,week_id uuid,listing_type text,title text,description text,
  price numeric,currency text,resort_id uuid,resort_name text,city text,state text,
  cover_url text,start_date date,end_date date,created_at timestamptz
)
language sql stable security invoker set search_path=''
as $$ select * from app_private.swapstay_public_flash_swaps_impl(); $$;
revoke all on function public.swapstay_public_flash_swaps() from public;
grant execute on function public.swapstay_public_flash_swaps() to anon,authenticated;
grant execute on function app_private.swapstay_public_flash_swaps_impl() to anon,authenticated;
