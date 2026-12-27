
do $$
declare t text;
begin
 foreach t in array array[
  'comments','conversations','conversation_members','documents','follows','post_likes',
  'post_media','posts','saved_listings','saved_posts','stories','story_views',
  'resort_reviews','user_review_replies','verification_requests','push_subscriptions','user_events','user_preferences'
 ] loop
  if to_regclass('public.'||t) is not null then
   execute format('drop trigger if exists enforce_cpf_registered on public.%I',t);
   execute format('create trigger enforce_cpf_registered before insert or update or delete on public.%I for each row execute function app_private.enforce_cpf_registered()',t);
  end if;
 end loop;
end $$;
