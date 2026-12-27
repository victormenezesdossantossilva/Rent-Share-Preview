create table if not exists app_private.trust_webhook_events (
  event_id text primary key,
  received_at timestamptz not null default now()
);
alter table app_private.trust_webhook_events enable row level security;
revoke all on app_private.trust_webhook_events from public, anon, authenticated;
grant all on app_private.trust_webhook_events to service_role;