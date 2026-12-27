-- Push lifecycle audit and authenticated device registration foundation.
create table if not exists public.push_delivery_events (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  subscription_id uuid references public.push_subscriptions(id) on delete set null,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('webpush','fcm','apns')),
  event_type text not null check (event_type in (
    'queued','processing','provider_accepted','delivered','opened','dismissed',
    'invalid_token','permission_denied','retry_scheduled','permanent_failure'
  )),
  provider_message_id text,
  error_code text,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create index if not exists push_delivery_events_notification_idx
  on public.push_delivery_events(notification_id, occurred_at desc);
create index if not exists push_delivery_events_user_idx
  on public.push_delivery_events(user_id, occurred_at desc);
create index if not exists push_delivery_events_subscription_idx
  on public.push_delivery_events(subscription_id, occurred_at desc);

alter table public.push_delivery_events enable row level security;
revoke all on public.push_delivery_events from anon, authenticated;
grant select, insert, update, delete on public.push_delivery_events to service_role;

create or replace function app_private.audit_push_queued()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.push_delivery_events(
    notification_id, user_id, provider, event_type, metadata
  ) values (
    new.id, new.user_id, 'webpush', 'queued',
    jsonb_build_object('notification_type', new.type)
  );
  return new;
end;
$$;

drop trigger if exists notifications_push_audit_queued on public.notifications;
create trigger notifications_push_audit_queued
after insert on public.notifications
for each row execute function app_private.audit_push_queued();

revoke all on function app_private.audit_push_queued() from public, anon, authenticated;
