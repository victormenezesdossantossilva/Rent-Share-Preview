-- Device-level push permission and registration state.
alter table public.push_subscriptions
  add column if not exists device_id uuid;

create table if not exists public.push_device_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  provider text not null check (provider in ('webpush','fcm','apns')),
  platform text not null check (platform in ('web','android','ios')),
  permission_state text not null default 'unknown'
    check (permission_state in ('granted','denied','default','unknown')),
  registration_state text not null default 'pending'
    check (registration_state in ('pending','active','blocked','failed','unregistered')),
  last_error_code text,
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, device_id)
);

create index if not exists push_device_states_user_idx
  on public.push_device_states(user_id, updated_at desc);

alter table public.push_device_states enable row level security;
revoke all on public.push_device_states from anon, authenticated;
grant select, insert, update, delete on public.push_device_states to service_role;
