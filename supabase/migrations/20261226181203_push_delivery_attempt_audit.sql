
create table if not exists public.push_delivery_attempts (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid references public.push_subscriptions(id) on delete set null,
  provider text not null default 'webpush' check (provider in ('webpush','fcm','apns')),
  endpoint_fingerprint text,
  status text not null default 'pending' check (status in ('pending','sending','sent','retry','invalid_subscription','permanent_failure','opened')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  next_attempt_at timestamptz not null default now(),
  last_attempt_at timestamptz,
  response_status integer,
  error_code text,
  error_message text,
  sent_at timestamptz,
  delivered_at timestamptz,
  opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint push_delivery_attempts_notification_subscription_key unique (notification_id, subscription_id)
);
create index if not exists push_delivery_attempts_due_idx
  on public.push_delivery_attempts(status, next_attempt_at)
  where status in ('pending','retry');
create index if not exists push_delivery_attempts_user_created_idx
  on public.push_delivery_attempts(user_id, created_at desc);
alter table public.push_delivery_attempts enable row level security;
revoke all on public.push_delivery_attempts from anon, authenticated;
grant all on public.push_delivery_attempts to service_role;
