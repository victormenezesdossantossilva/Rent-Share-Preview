
create table if not exists public.luma_visitor_leads (
 id uuid primary key default gen_random_uuid(),
 session_id text not null unique check (length(session_id) between 12 and 80),
 travel_preferences jsonb not null default '{}'::jsonb,
 consented boolean not null default true check (consented = true),
 consent_version text not null default '1.0',
 consented_at timestamptz not null default now(),
 first_seen_at timestamptz not null default now(),
 last_interaction_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists luma_visitor_leads_last_seen_idx on public.luma_visitor_leads(last_interaction_at desc);
alter table public.luma_visitor_leads enable row level security;
revoke all on public.luma_visitor_leads from anon, authenticated;
