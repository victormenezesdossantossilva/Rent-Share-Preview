
create or replace function public.swapstay_public_club_room_members(p_club_id uuid)
returns table(
 user_id uuid,
 joined_at timestamptz,
 full_name text,
 username text,
 avatar_url text,
 city text,
 is_verified boolean
)
language sql
stable
security definer
set search_path = public
as $$
 select m.user_id,m.joined_at,p.full_name,p.username,p.avatar_url,p.city,p.is_verified
 from public.swapstay_club_members m
 join public.swapstay_clubs c on c.id=m.club_id and c.is_active=true
 join public.profiles p on p.id=m.user_id
 where m.club_id=p_club_id
 order by m.joined_at desc
 limit 100
$$;
revoke all on function public.swapstay_public_club_room_members(uuid) from public;
grant execute on function public.swapstay_public_club_room_members(uuid) to anon, authenticated;
