
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  type text not null,
  post_id uuid references public.posts(id) on delete cascade,
  message text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_created_idx on public.notifications(user_id, created_at desc);
create index if not exists notifications_user_unread_idx on public.notifications(user_id) where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications" on public.notifications for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications" on public.notifications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create or replace function public.notify_social_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'follows' then
    if new.following_id <> new.follower_id then
      insert into public.notifications(user_id, actor_id, type, message)
      values(new.following_id, new.follower_id, 'follow', 'começou a seguir você');
    end if;
  elsif tg_table_name = 'post_likes' then
    insert into public.notifications(user_id, actor_id, type, post_id, message)
    select p.author_id, new.user_id, 'like', p.id, 'curtiu sua publicação'
    from public.posts p
    where p.id = new.post_id and p.author_id <> new.user_id;
  elsif tg_table_name = 'comments' then
    insert into public.notifications(user_id, actor_id, type, post_id, message)
    select p.author_id, new.author_id, 'comment', p.id, 'comentou na sua publicação'
    from public.posts p
    where p.id = new.post_id and p.author_id <> new.author_id;
  end if;
  return new;
end;
$$;

drop trigger if exists follows_notification_trigger on public.follows;
create trigger follows_notification_trigger after insert on public.follows for each row execute function public.notify_social_event();
drop trigger if exists likes_notification_trigger on public.post_likes;
create trigger likes_notification_trigger after insert on public.post_likes for each row execute function public.notify_social_event();
drop trigger if exists comments_notification_trigger on public.comments;
create trigger comments_notification_trigger after insert on public.comments for each row execute function public.notify_social_event();

create or replace function public.recommendation_scores(p_user_id uuid)
returns table(destination text, resort_id uuid, score numeric, reason text)
language sql
security invoker
as $$
with recent as (
  select destination, resort_id, count(*)::numeric as events
  from public.user_events
  where user_id = p_user_id
    and created_at >= now() - interval '30 days'
    and (destination is not null or resort_id is not null)
  group by destination, resort_id
),
dest as (
  select destination, sum(events) score
  from recent
  where destination is not null
  group by destination
),
res as (
  select resort_id, sum(events) score
  from recent
  where resort_id is not null
  group by resort_id
)
select d.destination, r.resort_id,
       coalesce(d.score,0) * 3 + coalesce(r.score,0) * 5 as score,
       case
         when d.destination is not null and r.resort_id is not null then 'Porque você demonstrou interesse neste destino e resort'
         when d.destination is not null then 'Porque você pesquisou este destino'
         else 'Porque você interagiu com este resort'
       end as reason
from dest d
full join res r on true
order by score desc
limit 20;
$$;

revoke execute on function public.recommendation_scores(uuid) from anon;
grant execute on function public.recommendation_scores(uuid) to authenticated;
