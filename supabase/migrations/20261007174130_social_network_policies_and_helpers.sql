
create index if not exists follows_following_idx on public.follows(following_id);
create index if not exists follows_follower_idx on public.follows(follower_id);
create index if not exists comments_post_created_idx on public.comments(post_id, created_at desc);
create index if not exists posts_author_created_idx on public.posts(author_id, created_at desc);

drop policy if exists "Users can view profiles" on public.profiles;
create policy "Users can view profiles" on public.profiles for select to authenticated using (true);

drop policy if exists "Users can view posts" on public.posts;
create policy "Users can view posts" on public.posts for select to authenticated using (true);

drop policy if exists "Users can create posts" on public.posts;
create policy "Users can create posts" on public.posts for insert to authenticated with check ((select auth.uid()) = author_id);

drop policy if exists "Users can update own posts" on public.posts;
create policy "Users can update own posts" on public.posts for update to authenticated using ((select auth.uid()) = author_id) with check ((select auth.uid()) = author_id);

drop policy if exists "Users can delete own posts" on public.posts;
create policy "Users can delete own posts" on public.posts for delete to authenticated using ((select auth.uid()) = author_id);

drop policy if exists "Users can view likes" on public.post_likes;
create policy "Users can view likes" on public.post_likes for select to authenticated using (true);

drop policy if exists "Users can like posts" on public.post_likes;
create policy "Users can like posts" on public.post_likes for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can unlike own likes" on public.post_likes;
create policy "Users can unlike own likes" on public.post_likes for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can view comments" on public.comments;
create policy "Users can view comments" on public.comments for select to authenticated using (true);

drop policy if exists "Users can create comments" on public.comments;
create policy "Users can create comments" on public.comments for insert to authenticated with check ((select auth.uid()) = author_id);

drop policy if exists "Users can delete own comments" on public.comments;
create policy "Users can delete own comments" on public.comments for delete to authenticated using ((select auth.uid()) = author_id);

drop policy if exists "Users can view follows" on public.follows;
create policy "Users can view follows" on public.follows for select to authenticated using (true);

drop policy if exists "Users can follow" on public.follows;
create policy "Users can follow" on public.follows for insert to authenticated with check ((select auth.uid()) = follower_id and follower_id <> following_id);

drop policy if exists "Users can unfollow" on public.follows;
create policy "Users can unfollow" on public.follows for delete to authenticated using ((select auth.uid()) = follower_id);
