
create table if not exists public.swapstay_ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Nova conversa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists swapstay_ai_conversations_user_updated_idx
  on public.swapstay_ai_conversations(user_id, updated_at desc);

create table if not exists public.swapstay_ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.swapstay_ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  created_at timestamptz not null default now()
);
create index if not exists swapstay_ai_messages_conversation_created_idx
  on public.swapstay_ai_messages(conversation_id, created_at);

create table if not exists public.swapstay_ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists swapstay_ai_usage_user_created_idx
  on public.swapstay_ai_usage(user_id, created_at desc);

alter table public.swapstay_ai_conversations enable row level security;
alter table public.swapstay_ai_messages enable row level security;
alter table public.swapstay_ai_usage enable row level security;

drop policy if exists swapstay_ai_conversations_read_own on public.swapstay_ai_conversations;
create policy swapstay_ai_conversations_read_own on public.swapstay_ai_conversations
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists swapstay_ai_messages_read_own on public.swapstay_ai_messages;
create policy swapstay_ai_messages_read_own on public.swapstay_ai_messages
  for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.swapstay_ai_conversations from anon, authenticated;
revoke all on public.swapstay_ai_messages from anon, authenticated;
revoke all on public.swapstay_ai_usage from anon, authenticated;
grant select on public.swapstay_ai_conversations to authenticated;
grant select on public.swapstay_ai_messages to authenticated;
