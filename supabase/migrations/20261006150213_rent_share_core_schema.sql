
create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  username text unique,
  avatar_url text,
  bio text,
  phone text,
  city text,
  state text,
  country text default 'BR',
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.resorts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  state text,
  country text not null default 'BR',
  description text,
  cover_url text,
  created_at timestamptz not null default now()
);

create table public.ownerships (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  resort_id uuid not null references public.resorts(id) on delete cascade,
  unit_identifier text,
  ownership_type text not null default 'fractional' check (ownership_type in ('fractional','timeshare','other')),
  purchase_reference text,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.weeks (
  id uuid primary key default gen_random_uuid(),
  ownership_id uuid not null references public.ownerships(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  status text not null default 'available' check (status in ('available','reserved','completed','cancelled')),
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  week_id uuid not null references public.weeks(id) on delete cascade,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  listing_type text not null check (listing_type in ('rental','exchange')),
  title text not null,
  description text,
  price numeric(12,2),
  currency text not null default 'BRL',
  status text not null default 'active' check (status in ('active','paused','booked','closed')),
  created_at timestamptz not null default now()
);

create table public.exchange_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  offered_week_id uuid references public.weeks(id) on delete set null,
  message text,
  status text not null default 'pending' check (status in ('pending','accepted','rejected','cancelled')),
  created_at timestamptz not null default now()
);

create table public.rental_bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  renter_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(12,2) not null,
  status text not null default 'pending' check (status in ('pending','confirmed','cancelled','completed')),
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  resort_id uuid references public.resorts(id) on delete set null,
  content text,
  media_url text,
  created_at timestamptz not null default now()
);

create table public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id,user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id,following_id),
  check (follower_id <> following_id)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id,user_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('identity','ownership','address','other')),
  storage_path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index ownerships_owner_idx on public.ownerships(owner_id);
create index ownerships_resort_idx on public.ownerships(resort_id);
create index weeks_ownership_idx on public.weeks(ownership_id);
create index listings_owner_idx on public.listings(owner_id);
create index listings_type_status_idx on public.listings(listing_type,status);
create index exchange_requests_listing_idx on public.exchange_requests(listing_id);
create index rental_bookings_listing_idx on public.rental_bookings(listing_id);
create index posts_author_created_idx on public.posts(author_id,created_at desc);
create index messages_conversation_created_idx on public.messages(conversation_id,created_at);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.resorts enable row level security;
alter table public.ownerships enable row level security;
alter table public.weeks enable row level security;
alter table public.listings enable row level security;
alter table public.exchange_requests enable row level security;
alter table public.rental_bookings enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.documents enable row level security;
alter table public.verification_requests enable row level security;

create policy "profiles_select" on public.profiles for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

create policy "resorts_select" on public.resorts for select to authenticated using (true);

create policy "ownerships_own" on public.ownerships for all to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "weeks_own" on public.weeks for all to authenticated using (
  exists (select 1 from public.ownerships o where o.id=ownership_id and o.owner_id=auth.uid())
) with check (
  exists (select 1 from public.ownerships o where o.id=ownership_id and o.owner_id=auth.uid())
);

create policy "listings_select" on public.listings for select to authenticated using (true);
create policy "listings_insert_own" on public.listings for insert to authenticated with check (owner_id=auth.uid());
create policy "listings_update_own" on public.listings for update to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
create policy "listings_delete_own" on public.listings for delete to authenticated using (owner_id=auth.uid());

create policy "exchange_requests_parties" on public.exchange_requests for all to authenticated using (
  requester_id=auth.uid() or exists (select 1 from public.listings l where l.id=listing_id and l.owner_id=auth.uid())
) with check (requester_id=auth.uid());

create policy "rental_bookings_parties" on public.rental_bookings for all to authenticated using (
  renter_id=auth.uid() or exists (select 1 from public.listings l where l.id=listing_id and l.owner_id=auth.uid())
) with check (renter_id=auth.uid());

create policy "posts_public_read" on public.posts for select to authenticated using (true);
create policy "posts_own_write" on public.posts for insert to authenticated with check (author_id=auth.uid());
create policy "posts_own_update" on public.posts for update to authenticated using (author_id=auth.uid()) with check (author_id=auth.uid());
create policy "posts_own_delete" on public.posts for delete to authenticated using (author_id=auth.uid());

create policy "likes_read" on public.post_likes for select to authenticated using (true);
create policy "likes_own" on public.post_likes for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create policy "comments_read" on public.comments for select to authenticated using (true);
create policy "comments_own" on public.comments for all to authenticated using (author_id=auth.uid()) with check (author_id=auth.uid());

create policy "follows_read" on public.follows for select to authenticated using (true);
create policy "follows_own" on public.follows for all to authenticated using (follower_id=auth.uid()) with check (follower_id=auth.uid());

create policy "conversation_members_read" on public.conversation_members for select to authenticated using (user_id=auth.uid());
create policy "conversation_members_insert" on public.conversation_members for insert to authenticated with check (user_id=auth.uid());

create policy "conversations_members" on public.conversations for select to authenticated using (
  exists (select 1 from public.conversation_members cm where cm.conversation_id=id and cm.user_id=auth.uid())
);
create policy "messages_members" on public.messages for select to authenticated using (
  exists (select 1 from public.conversation_members cm where cm.conversation_id=conversation_id and cm.user_id=auth.uid())
);
create policy "messages_send" on public.messages for insert to authenticated with check (
  sender_id=auth.uid() and exists (select 1 from public.conversation_members cm where cm.conversation_id=conversation_id and cm.user_id=auth.uid())
);

create policy "documents_own" on public.documents for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "verification_own" on public.verification_requests for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;
