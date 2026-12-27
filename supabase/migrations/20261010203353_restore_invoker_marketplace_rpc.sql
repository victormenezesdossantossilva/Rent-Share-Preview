grant usage on schema app_private to authenticated;
grant execute on function app_private.marketplace_listings_impl() to authenticated;
grant execute on function app_private.my_conversations_impl() to authenticated;

create or replace function public.marketplace_listings()
returns table (
  listing_id uuid, week_id uuid, owner_id uuid, listing_type text, title text,
  description text, price numeric, currency text, resort_id uuid, resort_name text,
  city text, state text, cover_url text, start_date date, end_date date,
  owner_name text, owner_verified boolean, created_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$ select * from app_private.marketplace_listings_impl(); $$;

revoke all on function public.marketplace_listings() from public, anon;
grant execute on function public.marketplace_listings() to authenticated;

create or replace function public.my_conversations()
returns table (
  conversation_id uuid, other_user_id uuid, other_user_name text,
  updated_at timestamptz, last_message text, last_message_at timestamptz
)
language sql
security invoker
set search_path = ''
as $$ select * from app_private.my_conversations_impl(); $$;

revoke all on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;