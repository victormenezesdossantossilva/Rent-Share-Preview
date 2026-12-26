-- Include active, publicly available listings even when their resort is not in the public catalog.
-- Only catalog resorts or resorts tied to an active available listing are returned.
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
  left join public.posts p
    on p.visibility='public'
   and (
     p.resort_id=r.id
     or lower(trim(coalesce(p.location,'')))=lower(trim(r.city))
     or lower(trim(coalesce(p.location,''))) like lower(trim(r.city))||',%'
   )
  where (r.is_catalog=true or l.id is not null)
    and r.latitude is not null and r.longitude is not null
  group by r.id,r.name,r.city,r.state,r.country,r.latitude,r.longitude
  order by count(distinct l.id) desc,count(distinct p.id) desc,r.name
  limit 200;
$$;
revoke all on function app_private.swapstay_public_destination_map_impl() from public,anon,authenticated;
grant execute on function app_private.swapstay_public_destination_map_impl() to anon,authenticated;
