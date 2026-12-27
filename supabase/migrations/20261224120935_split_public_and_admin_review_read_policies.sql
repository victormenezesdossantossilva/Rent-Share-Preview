drop policy if exists user_reviews_public_read on public.user_reviews;
create policy user_reviews_public_read
on public.user_reviews
for select
to anon
using (visibility = 'published');

create policy user_reviews_authenticated_read
on public.user_reviews
for select
to authenticated
using (visibility = 'published' or app_private.is_swapstay_admin());

drop policy if exists user_review_replies_public_read on public.user_review_replies;
create policy user_review_replies_anon_read
on public.user_review_replies
for select
to anon
using (
  exists (
    select 1 from public.user_reviews ur
    where ur.id = user_review_replies.review_id
      and ur.visibility = 'published'
  )
);

create policy user_review_replies_authenticated_read
on public.user_review_replies
for select
to authenticated
using (
  exists (
    select 1 from public.user_reviews ur
    where ur.id = user_review_replies.review_id
      and (ur.visibility = 'published' or app_private.is_swapstay_admin())
  )
);