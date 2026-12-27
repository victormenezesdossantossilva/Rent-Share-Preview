create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  media_url text not null,
  media_type text not null default 'image' check (media_type in ('image','video')),
  caption text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists stories_author_created_idx on public.stories (author_id, created_at desc);
create index if not exists stories_expires_at_idx on public.stories (expires_at);

alter table public.stories enable row level security;

drop policy if exists stories_read_active on public.stories;
create policy stories_read_active on public.stories
for select to authenticated
using (expires_at > now());

drop policy if exists stories_insert_own on public.stories;
create policy stories_insert_own on public.stories
for insert to authenticated
with check (author_id = (select auth.uid()));

drop policy if exists stories_delete_own on public.stories;
create policy stories_delete_own on public.stories
for delete to authenticated
using (author_id = (select auth.uid()));