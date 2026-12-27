
create table if not exists public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  media_url text not null,
  media_type text not null default 'image' check (media_type in ('image','video')),
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  constraint post_media_unique_position unique(post_id, position)
);
create index if not exists post_media_post_position_idx on public.post_media(post_id, position);
alter table public.post_media enable row level security;
drop policy if exists post_media_public_read on public.post_media;
create policy post_media_public_read on public.post_media for select to anon, authenticated using (true);
drop policy if exists post_media_insert_own on public.post_media;
create policy post_media_insert_own on public.post_media for insert to authenticated
with check (author_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id and p.author_id = (select auth.uid())));
drop policy if exists post_media_delete_own on public.post_media;
create policy post_media_delete_own on public.post_media for delete to authenticated
using (author_id = (select auth.uid()));
grant select on public.post_media to anon, authenticated;
grant insert, delete on public.post_media to authenticated;
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='posts') then alter publication supabase_realtime add table public.posts; end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='stories') then alter publication supabase_realtime add table public.stories; end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='post_likes') then alter publication supabase_realtime add table public.post_likes; end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='comments') then alter publication supabase_realtime add table public.comments; end if;
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='post_media') then alter publication supabase_realtime add table public.post_media; end if;
end $$;
update storage.buckets
set file_size_limit=26214400,
    allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime']
where id='post-media';
