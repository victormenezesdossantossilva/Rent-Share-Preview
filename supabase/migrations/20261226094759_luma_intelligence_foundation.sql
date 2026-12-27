
create table if not exists public.luma_knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  source_url text not null unique,
  title text not null,
  domain text,
  topic text not null default 'travel',
  trust_level text not null default 'unreviewed' check (trust_level in ('unreviewed','official','high','medium','low')),
  status text not null default 'active' check (status in ('active','stale','blocked','archived')),
  last_seen_at timestamptz not null default now(),
  verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.luma_quality_runs (
  id uuid primary key default gen_random_uuid(),
  suite_name text not null,
  test_case text not null,
  model_name text not null,
  passed boolean not null,
  score numeric check (score is null or (score >= 0 and score <= 100)),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.luma_improvement_proposals (
  id uuid primary key default gen_random_uuid(),
  area text not null,
  title text not null,
  rationale text not null,
  evidence jsonb not null default '{}'::jsonb,
  risk_level text not null default 'low' check (risk_level in ('low','medium','high','critical')),
  status text not null default 'proposed' check (status in ('proposed','approved','rejected','implemented','rolled_back')),
  implementation_notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id)
);
create index if not exists luma_knowledge_sources_topic_status_idx on public.luma_knowledge_sources(topic,status,last_seen_at desc);
create index if not exists luma_quality_runs_created_idx on public.luma_quality_runs(created_at desc);
create index if not exists luma_improvement_proposals_status_idx on public.luma_improvement_proposals(status,created_at desc);
alter table public.luma_knowledge_sources enable row level security;
alter table public.luma_quality_runs enable row level security;
alter table public.luma_improvement_proposals enable row level security;
drop policy if exists luma_knowledge_sources_admin_read on public.luma_knowledge_sources;
create policy luma_knowledge_sources_admin_read on public.luma_knowledge_sources for select to authenticated using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
drop policy if exists luma_quality_runs_admin_read on public.luma_quality_runs;
create policy luma_quality_runs_admin_read on public.luma_quality_runs for select to authenticated using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
drop policy if exists luma_improvement_proposals_admin_read on public.luma_improvement_proposals;
create policy luma_improvement_proposals_admin_read on public.luma_improvement_proposals for select to authenticated using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
revoke all on public.luma_knowledge_sources, public.luma_quality_runs, public.luma_improvement_proposals from anon, authenticated;
grant select on public.luma_knowledge_sources, public.luma_quality_runs, public.luma_improvement_proposals to authenticated;
