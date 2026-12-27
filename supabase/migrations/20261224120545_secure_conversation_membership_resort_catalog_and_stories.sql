-- Private conversations can only be created and joined through validated RPCs.
drop policy if exists conversation_creator_add_members on public.conversation_members;
drop policy if exists members_create_conversations on public.conversations;
revoke insert, update, delete on table public.conversation_members from anon, authenticated;
revoke insert, update, delete on table public.conversations from anon, authenticated;
grant select on table public.conversation_members to authenticated;
grant select on table public.conversations to authenticated;

-- Regular users may suggest a resort, but cannot publish it directly into the shared catalog.
drop policy if exists authenticated_create_resorts on public.resorts;
create policy authenticated_create_resorts
on public.resorts
for insert
to authenticated
with check (
  (select auth.uid()) is not null
  and (is_catalog = false or app_private.is_swapstay_admin())
);

-- Stories must remain within the intended 24-hour lifecycle.
drop policy if exists stories_insert_own on public.stories;
create policy stories_insert_own
on public.stories
for insert
to authenticated
with check (
  author_id = (select auth.uid())
  and expires_at > now()
  and expires_at <= now() + interval '25 hours'
);

drop policy if exists stories_update_own on public.stories;
create policy stories_update_own
on public.stories
for update
to authenticated
using (author_id = (select auth.uid()))
with check (
  author_id = (select auth.uid())
  and expires_at > now()
  and expires_at <= now() + interval '25 hours'
);

drop policy if exists "Users register their own story views" on public.story_views;
create policy story_views_insert_active
on public.story_views
for insert
to authenticated
with check (
  viewer_id = (select auth.uid())
  and exists (
    select 1 from public.stories s
    where s.id = story_views.story_id
      and s.expires_at > now()
      and s.author_id <> (select auth.uid())
  )
);