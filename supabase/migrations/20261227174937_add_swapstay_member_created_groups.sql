
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to anon, authenticated;

create table if not exists public.swapstay_custom_groups (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 3 and 60),
  description text not null default '' check (char_length(description) <= 500),
  emoji text not null default '✈️',
  visibility text not null default 'public' check (visibility in ('public','private')),
  join_policy text not null default 'open' check (join_policy in ('open','approval')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists swapstay_custom_groups_public_created_idx
  on public.swapstay_custom_groups (created_at desc) where visibility='public';
create index if not exists swapstay_custom_groups_creator_idx
  on public.swapstay_custom_groups (creator_id, created_at desc);

create table if not exists public.swapstay_custom_group_members (
  group_id uuid not null references public.swapstay_custom_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  status text not null default 'active' check (status in ('active','pending')),
  invited_by uuid references auth.users(id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (group_id,user_id)
);
create index if not exists swapstay_custom_group_members_user_idx
  on public.swapstay_custom_group_members (user_id, status, joined_at desc);
create index if not exists swapstay_custom_group_members_group_idx
  on public.swapstay_custom_group_members (group_id, status, joined_at desc);

create or replace function private.is_swapstay_custom_group_member(p_group_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.swapstay_custom_group_members m
    where m.group_id = p_group_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;
create or replace function private.is_swapstay_custom_group_admin(p_group_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.swapstay_custom_group_members m
    where m.group_id = p_group_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
      and m.role in ('owner','admin')
  );
$$;
revoke all on function private.is_swapstay_custom_group_member(uuid) from public;
revoke all on function private.is_swapstay_custom_group_admin(uuid) from public;
grant execute on function private.is_swapstay_custom_group_member(uuid) to anon, authenticated;
grant execute on function private.is_swapstay_custom_group_admin(uuid) to anon, authenticated;

create table if not exists public.swapstay_custom_group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.swapstay_custom_groups(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists swapstay_custom_group_posts_feed_idx
  on public.swapstay_custom_group_posts (group_id, created_at desc);

create table if not exists public.swapstay_custom_group_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.swapstay_custom_group_posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists swapstay_custom_group_comments_post_idx
  on public.swapstay_custom_group_comments (post_id, created_at asc);

create table if not exists public.swapstay_custom_group_reactions (
  post_id uuid not null references public.swapstay_custom_group_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction text not null default 'like' check (reaction in ('like','love','celebrate')),
  created_at timestamptz not null default now(),
  primary key (post_id,user_id,reaction)
);
create index if not exists swapstay_custom_group_reactions_post_idx
  on public.swapstay_custom_group_reactions (post_id);

alter table public.swapstay_custom_groups enable row level security;
alter table public.swapstay_custom_group_members enable row level security;
alter table public.swapstay_custom_group_posts enable row level security;
alter table public.swapstay_custom_group_comments enable row level security;
alter table public.swapstay_custom_group_reactions enable row level security;

drop policy if exists "Discover public custom groups" on public.swapstay_custom_groups;
create policy "Discover public custom groups" on public.swapstay_custom_groups
for select to anon, authenticated
using (visibility='public' or creator_id=(select auth.uid()) or private.is_swapstay_custom_group_member(id));
drop policy if exists "Users create their own custom groups" on public.swapstay_custom_groups;
create policy "Users create their own custom groups" on public.swapstay_custom_groups
for insert to authenticated with check (creator_id=(select auth.uid()));
drop policy if exists "Group admins update custom groups" on public.swapstay_custom_groups;
create policy "Group admins update custom groups" on public.swapstay_custom_groups
for update to authenticated
using (private.is_swapstay_custom_group_admin(id))
with check (private.is_swapstay_custom_group_admin(id));
drop policy if exists "Group owners delete custom groups" on public.swapstay_custom_groups;
create policy "Group owners delete custom groups" on public.swapstay_custom_groups
for delete to authenticated using (creator_id=(select auth.uid()));

drop policy if exists "View visible custom group members" on public.swapstay_custom_group_members;
create policy "View visible custom group members" on public.swapstay_custom_group_members
for select to authenticated
using (user_id=(select auth.uid()) or private.is_swapstay_custom_group_member(group_id) or private.is_swapstay_custom_group_admin(group_id));
drop policy if exists "Join public groups or create owner membership" on public.swapstay_custom_group_members;
create policy "Join public groups or create owner membership" on public.swapstay_custom_group_members
for insert to authenticated
with check (
  (user_id=(select auth.uid()) and role='owner' and status='active'
    and exists(select 1 from public.swapstay_custom_groups g where g.id=group_id and g.creator_id=(select auth.uid())))
  or
  (user_id=(select auth.uid()) and role='member'
    and exists(select 1 from public.swapstay_custom_groups g where g.id=group_id and g.visibility='public'
      and ((g.join_policy='open' and status='active') or (g.join_policy='approval' and status='pending'))))
  or
  (invited_by=(select auth.uid()) and role='member' and status='active'
    and private.is_swapstay_custom_group_admin(group_id))
);
drop policy if exists "Group admins update member roles" on public.swapstay_custom_group_members;
create policy "Group admins update member roles" on public.swapstay_custom_group_members
for update to authenticated
using (private.is_swapstay_custom_group_admin(group_id))
with check (private.is_swapstay_custom_group_admin(group_id));
drop policy if exists "Members leave or admins remove members" on public.swapstay_custom_group_members;
create policy "Members leave or admins remove members" on public.swapstay_custom_group_members
for delete to authenticated
using (user_id=(select auth.uid()) or private.is_swapstay_custom_group_admin(group_id));

drop policy if exists "Read custom group posts" on public.swapstay_custom_group_posts;
create policy "Read custom group posts" on public.swapstay_custom_group_posts
for select to anon, authenticated
using (exists(select 1 from public.swapstay_custom_groups g where g.id=group_id and g.visibility='public')
  or private.is_swapstay_custom_group_member(group_id));
drop policy if exists "Members publish custom group posts" on public.swapstay_custom_group_posts;
create policy "Members publish custom group posts" on public.swapstay_custom_group_posts
for insert to authenticated
with check (author_id=(select auth.uid()) and private.is_swapstay_custom_group_member(group_id));
drop policy if exists "Authors and admins update custom group posts" on public.swapstay_custom_group_posts;
create policy "Authors and admins update custom group posts" on public.swapstay_custom_group_posts
for update to authenticated
using (author_id=(select auth.uid()) or private.is_swapstay_custom_group_admin(group_id))
with check (author_id=(select auth.uid()) or private.is_swapstay_custom_group_admin(group_id));
drop policy if exists "Authors and admins delete custom group posts" on public.swapstay_custom_group_posts;
create policy "Authors and admins delete custom group posts" on public.swapstay_custom_group_posts
for delete to authenticated
using (author_id=(select auth.uid()) or private.is_swapstay_custom_group_admin(group_id));

drop policy if exists "Read comments on visible custom group posts" on public.swapstay_custom_group_comments;
create policy "Read comments on visible custom group posts" on public.swapstay_custom_group_comments
for select to anon, authenticated
using (exists(select 1 from public.swapstay_custom_group_posts p join public.swapstay_custom_groups g on g.id=p.group_id
  where p.id=post_id and (g.visibility='public' or private.is_swapstay_custom_group_member(g.id))));
drop policy if exists "Members comment in custom groups" on public.swapstay_custom_group_comments;
create policy "Members comment in custom groups" on public.swapstay_custom_group_comments
for insert to authenticated
with check (author_id=(select auth.uid()) and exists(select 1 from public.swapstay_custom_group_posts p
  where p.id=post_id and private.is_swapstay_custom_group_member(p.group_id)));
drop policy if exists "Authors delete their custom group comments" on public.swapstay_custom_group_comments;
create policy "Authors delete their custom group comments" on public.swapstay_custom_group_comments
for delete to authenticated using (author_id=(select auth.uid()));

drop policy if exists "Read reactions on visible custom group posts" on public.swapstay_custom_group_reactions;
create policy "Read reactions on visible custom group posts" on public.swapstay_custom_group_reactions
for select to anon, authenticated
using (exists(select 1 from public.swapstay_custom_group_posts p join public.swapstay_custom_groups g on g.id=p.group_id
  where p.id=post_id and (g.visibility='public' or private.is_swapstay_custom_group_member(g.id))));
drop policy if exists "Members react to custom group posts" on public.swapstay_custom_group_reactions;
create policy "Members react to custom group posts" on public.swapstay_custom_group_reactions
for insert to authenticated
with check (user_id=(select auth.uid()) and exists(select 1 from public.swapstay_custom_group_posts p
  where p.id=post_id and private.is_swapstay_custom_group_member(p.group_id)));
drop policy if exists "Users remove their own custom group reactions" on public.swapstay_custom_group_reactions;
create policy "Users remove their own custom group reactions" on public.swapstay_custom_group_reactions
for delete to authenticated using (user_id=(select auth.uid()));

grant select on public.swapstay_custom_groups to anon, authenticated;
grant insert, update, delete on public.swapstay_custom_groups to authenticated;
grant select, insert, update, delete on public.swapstay_custom_group_members to authenticated;
grant select on public.swapstay_custom_group_posts, public.swapstay_custom_group_comments, public.swapstay_custom_group_reactions to anon, authenticated;
grant insert, update, delete on public.swapstay_custom_group_posts to authenticated;
grant insert, delete on public.swapstay_custom_group_comments, public.swapstay_custom_group_reactions to authenticated;
