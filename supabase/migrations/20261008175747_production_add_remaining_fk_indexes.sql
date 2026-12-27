
create index if not exists documents_user_id_idx on public.documents(user_id);
create index if not exists post_likes_user_id_idx on public.post_likes(user_id);
