-- The existing grants and author checks still apply. Unknown audiences are owner-only.
-- This does not make public Storage URLs private or launch private media sharing.
begin;
create policy posts_visible_to_guests on public.posts as restrictive
  for select to anon using (visibility = 'public');
create policy posts_visible_to_members on public.posts as restrictive
  for select to authenticated using (
    visibility = 'public' or author_id = (select auth.uid())
  );

-- All checks use the caller's SELECT policy on posts. Keep restrictive policies
-- separate from the existing ownership checks, including the reporter's identity.
do $$
declare
  child text;
begin
  foreach child in array array[
    'comments', 'post_likes', 'post_media', 'saved_posts', 'post_reports',
    'club_helpful_marks', 'swapstay_daily_challenge_completions'
  ] loop
    execute format(
      'create policy visible_parent_read on public.%1$I as restrictive
       for select to anon, authenticated
       using (exists (select from public.posts p where p.id = %1$I.post_id))',
      child
    );
    execute format(
      'create policy visible_parent_insert on public.%1$I as restrictive
       for insert to authenticated
       with check (exists (select from public.posts p where p.id = %1$I.post_id))',
      child
    );
  end loop;
end $$;

-- Existing upload clients publish to a public bucket. Do not attach such files
-- to a new restricted post. Keep already issued URLs out of private workflows.
create policy public_cover_only on public.posts as restrictive
  for insert to authenticated with check (visibility = 'public' or media_url is null);
create policy public_cover_changes on public.posts as restrictive
  for update to authenticated with check (visibility = 'public' or media_url is null);

-- Do not query post_media in a posts policy. That would create a cycle with
-- visible_parent_read. Serialize gallery inserts with audience changes instead.
create function app_private.check_public_gallery() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if tg_table_name = 'post_media' then
    perform 1 from public.posts p
      where p.id = new.post_id and p.author_id = new.author_id and p.visibility = 'public'
      for share;
    if not found then
      raise exception 'A public gallery requires a public post' using errcode = '42501';
    end if;
  elsif exists (select from public.post_media m where m.post_id = old.id) then
    raise exception 'Remove public gallery media before restricting the post' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function app_private.check_public_gallery() from public, anon, authenticated;
create trigger check_gallery_parent before insert on public.post_media
  for each row execute function app_private.check_public_gallery();
create trigger check_post_gallery before update of visibility on public.posts
  for each row when (old.visibility = 'public' and new.visibility <> 'public')
  execute function app_private.check_public_gallery();

-- Keep unrelated notifications visible. Avoid enqueuing an alert or a Club
-- highlight for an unpublished post even when a trigger runs as its owner.
create policy visible_notification_post on public.notifications as restrictive
  for select to authenticated using (
    post_id is null or exists (select from public.posts p where p.id = notifications.post_id)
  );
create or replace trigger posts_notification_trigger after insert on public.posts
  for each row when (new.visibility = 'public')
  execute function app_private.notify_marketplace_event();
create or replace trigger swapstay_club_post_notify_members after insert on public.posts
  for each row when (new.visibility = 'public')
  execute function app_private.notify_swapstay_club_post();
create or replace trigger social_booking_post_event after insert on public.posts
  for each row when (new.visibility = 'public')
  execute function app_private.enqueue_social_booking_change();
commit;
