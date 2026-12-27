-- Move privileged merit computation into app_private.
-- Public RPC wrappers run as invoker and expose only sanitized aggregates.
create or replace function app_private.swapstay_refresh_club_weekly_highlight_impl(p_club_id uuid)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_week_start date; v_post_id uuid;
begin
 if (select auth.uid()) is null then raise exception 'Autenticação necessária.'; end if;
 if not exists(select 1 from public.swapstay_club_members m where m.club_id=p_club_id and m.user_id=(select auth.uid())) then
  raise exception 'Entre no Club para atualizar o destaque semanal.';
 end if;
 if not exists(select 1 from public.swapstay_clubs c where c.id=p_club_id and c.is_active=true) then
  raise exception 'Club indisponível.';
 end if;
 v_week_start:=date_trunc('week',now() at time zone 'America/Sao_Paulo')::date;
 with candidates as (
  select p.id as post_id,p.author_id,count(distinct sp.user_id)::integer as saves,
   count(distinct hm.actor_user_id)::integer as helpful,count(distinct pl.user_id)::integer as likes,p.created_at
  from public.posts p
  left join public.saved_posts sp on sp.post_id=p.id and sp.user_id<>p.author_id
  left join public.club_helpful_marks hm on hm.post_id=p.id and hm.actor_user_id<>p.author_id
  left join public.post_likes pl on pl.post_id=p.id and pl.user_id<>p.author_id
  where p.club_id=p_club_id and p.visibility='public'
   and p.created_at >= (v_week_start::timestamp at time zone 'America/Sao_Paulo')
   and p.created_at < ((v_week_start+7)::timestamp at time zone 'America/Sao_Paulo')
  group by p.id,p.author_id,p.created_at having count(distinct sp.user_id)>=3
 )
 select c.post_id into v_post_id from candidates c
 order by c.saves desc,c.helpful desc,(c.helpful::numeric/greatest(c.saves+c.helpful+c.likes,1)) desc,c.created_at asc limit 1;
 if v_post_id is null then
  delete from app_private.club_weekly_highlights h where h.club_id=p_club_id and h.week_start=v_week_start;
  return null;
 end if;
 insert into app_private.club_weekly_highlights
 (club_id,week_start,post_id,author_id,save_count,helpful_count,like_count,score,computed_at)
 select p_club_id,v_week_start,p.id,p.author_id,count(distinct sp.user_id)::integer,
  count(distinct hm.actor_user_id)::integer,count(distinct pl.user_id)::integer,
  (count(distinct sp.user_id)*5+count(distinct hm.actor_user_id)*3+count(distinct pl.user_id))::integer,now()
 from public.posts p
 left join public.saved_posts sp on sp.post_id=p.id and sp.user_id<>p.author_id
 left join public.club_helpful_marks hm on hm.post_id=p.id and hm.actor_user_id<>p.author_id
 left join public.post_likes pl on pl.post_id=p.id and pl.user_id<>p.author_id
 where p.id=v_post_id group by p.id,p.author_id
 on conflict(club_id,week_start) do update set post_id=excluded.post_id,author_id=excluded.author_id,
  save_count=excluded.save_count,helpful_count=excluded.helpful_count,like_count=excluded.like_count,
  score=excluded.score,computed_at=now()
 returning post_id into v_post_id;
 return v_post_id;
end;
$$;
create or replace function public.swapstay_refresh_club_weekly_highlight(p_club_id uuid)
returns uuid language sql security invoker set search_path=''
as $$ select app_private.swapstay_refresh_club_weekly_highlight_impl(p_club_id); $$;
revoke all on function public.swapstay_refresh_club_weekly_highlight(uuid) from public,anon;
grant usage on schema app_private to authenticated;
revoke all on function app_private.swapstay_refresh_club_weekly_highlight_impl(uuid) from public,anon;
grant execute on function app_private.swapstay_refresh_club_weekly_highlight_impl(uuid) to authenticated;
grant execute on function public.swapstay_refresh_club_weekly_highlight(uuid) to authenticated;

create or replace function app_private.swapstay_club_merit_impl(p_club_id uuid)
returns table(post_id uuid,helpful_count integer,save_count integer,like_count integer,merit_score integer,my_helpful boolean,my_saved boolean,author_points integer,author_badge text,is_golden_tip boolean)
language sql stable security definer set search_path=''
as $$
with visible_posts as (
 select p.id,p.author_id,p.created_at from public.posts p
 join public.swapstay_clubs c on c.id=p.club_id
 where p.club_id=p_club_id and c.is_active=true and p.visibility='public'
),
metrics as (
 select vp.id as post_id,vp.author_id,
  (select count(distinct sp.user_id)::integer from public.saved_posts sp where sp.post_id=vp.id and sp.user_id<>vp.author_id) as saves,
  (select count(distinct hm.actor_user_id)::integer from public.club_helpful_marks hm where hm.post_id=vp.id and hm.actor_user_id<>vp.author_id) as helpful,
  (select count(distinct pl.user_id)::integer from public.post_likes pl where pl.post_id=vp.id and pl.user_id<>vp.author_id) as likes,
  exists(select 1 from public.club_helpful_marks hm where hm.post_id=vp.id and hm.actor_user_id=(select auth.uid())) as mine_helpful,
  exists(select 1 from public.saved_posts sp where sp.post_id=vp.id and sp.user_id=(select auth.uid())) as mine_saved
 from visible_posts vp
),
author_totals as (
 select m.author_id,sum(m.saves*5+m.helpful*3+m.likes)::integer as points,
  sum(m.saves)::integer as total_saves,(count(*) filter(where m.helpful>0))::integer as useful_posts
 from metrics m group by m.author_id
),
author_savers as (
 select p.author_id,count(distinct sp.user_id)::integer as unique_savers
 from public.posts p join public.saved_posts sp on sp.post_id=p.id and sp.user_id<>p.author_id
 where p.club_id=p_club_id and p.visibility='public' group by p.author_id
),
activity as (
 select activity_rows.author_id,count(distinct activity_rows.activity_day)::integer as active_days
 from (
  select p.author_id,(p.created_at at time zone 'America/Sao_Paulo')::date as activity_day
  from public.posts p where p.club_id=p_club_id and p.visibility='public'
  union all
  select p.author_id,(pl.created_at at time zone 'America/Sao_Paulo')::date
  from public.post_likes pl join public.posts p on p.id=pl.post_id
  where p.club_id=p_club_id and p.visibility='public' and pl.user_id<>p.author_id
  union all
  select p.author_id,(sp.created_at at time zone 'America/Sao_Paulo')::date
  from public.saved_posts sp join public.posts p on p.id=sp.post_id
  where p.club_id=p_club_id and p.visibility='public' and sp.user_id<>p.author_id
  union all
  select p.author_id,(hm.created_at at time zone 'America/Sao_Paulo')::date
  from public.club_helpful_marks hm join public.posts p on p.id=hm.post_id
  where p.club_id=p_club_id and p.visibility='public' and hm.actor_user_id<>p.author_id
 ) activity_rows group by activity_rows.author_id
),
golden as (
 select h.post_id from app_private.club_weekly_highlights h
 where h.club_id=p_club_id and h.week_start=date_trunc('week',now() at time zone 'America/Sao_Paulo')::date
)
select m.post_id,m.helpful,m.saves,m.likes,(m.saves*5+m.helpful*3+m.likes)::integer,
 m.mine_helpful,m.mine_saved,coalesce(at.points,0)::integer,
 case
  when coalesce(at.points,0)>=250 and coalesce(at.total_saves,0)>=15 and coalesce(asv.unique_savers,0)>=8 then 'Embaixador do Clube'
  when coalesce(at.points,0)>=75 and coalesce(at.total_saves,0)>=5 and coalesce(asv.unique_savers,0)>=3 and coalesce(at.useful_posts,0)>=3 then 'Especialista Local'
  when coalesce(at.points,0)>=10 and coalesce(act.active_days,0)>=2 then 'Membro Ativo'
  else null end,
 exists(select 1 from golden g where g.post_id=m.post_id)
from metrics m left join author_totals at on at.author_id=m.author_id
left join author_savers asv on asv.author_id=m.author_id
left join activity act on act.author_id=m.author_id;
$$;
create or replace function public.swapstay_club_merit(p_club_id uuid)
returns table(post_id uuid,helpful_count integer,save_count integer,like_count integer,merit_score integer,my_helpful boolean,my_saved boolean,author_points integer,author_badge text,is_golden_tip boolean)
language sql stable security invoker set search_path=''
as $$ select * from app_private.swapstay_club_merit_impl(p_club_id); $$;
revoke all on function public.swapstay_club_merit(uuid) from public;
grant usage on schema app_private to anon,authenticated;
revoke all on function app_private.swapstay_club_merit_impl(uuid) from public;
grant execute on function app_private.swapstay_club_merit_impl(uuid) to anon,authenticated;
grant execute on function public.swapstay_club_merit(uuid) to anon,authenticated;
