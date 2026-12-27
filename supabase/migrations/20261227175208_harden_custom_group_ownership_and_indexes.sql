
create index if not exists swapstay_custom_group_comments_author_idx
  on public.swapstay_custom_group_comments(author_id);
create index if not exists swapstay_custom_group_members_invited_by_idx
  on public.swapstay_custom_group_members(invited_by);
create index if not exists swapstay_custom_group_posts_author_idx
  on public.swapstay_custom_group_posts(author_id);
create index if not exists swapstay_custom_group_reactions_user_idx
  on public.swapstay_custom_group_reactions(user_id);

drop policy if exists "Group admins update custom groups" on public.swapstay_custom_groups;
create policy "Group owners update custom groups" on public.swapstay_custom_groups
for update to authenticated
using (creator_id=(select auth.uid()))
with check (creator_id=(select auth.uid()));

drop policy if exists "Members leave or admins remove members" on public.swapstay_custom_group_members;
create policy "Members leave or admins remove members" on public.swapstay_custom_group_members
for delete to authenticated
using (
  (user_id=(select auth.uid()) and role <> 'owner')
  or
  (private.is_swapstay_custom_group_admin(group_id)
    and user_id <> (select g.creator_id from public.swapstay_custom_groups g where g.id=group_id))
);

drop policy if exists "Group admins update member roles" on public.swapstay_custom_group_members;
create policy "Group admins update member roles" on public.swapstay_custom_group_members
for update to authenticated
using (private.is_swapstay_custom_group_admin(group_id))
with check (
  private.is_swapstay_custom_group_admin(group_id)
  and (
    user_id <> (select g.creator_id from public.swapstay_custom_groups g where g.id=group_id)
    or (role='owner' and status='active')
  )
);
