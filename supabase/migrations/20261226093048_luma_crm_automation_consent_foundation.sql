
alter table public.luma_crm_records
  add column if not exists lead_score integer not null default 0,
  add column if not exists priority text not null default 'normal',
  add column if not exists last_contact_at timestamptz,
  add column if not exists next_best_action text,
  add column if not exists contact_status text not null default 'not_contacted';

do $$ begin
  if not exists (select 1 from pg_constraint where conname='luma_crm_records_lead_score_range') then
    alter table public.luma_crm_records add constraint luma_crm_records_lead_score_range check (lead_score between 0 and 100);
  end if;
  if not exists (select 1 from pg_constraint where conname='luma_crm_records_priority_check') then
    alter table public.luma_crm_records add constraint luma_crm_records_priority_check check (priority in ('low','normal','high','urgent'));
  end if;
  if not exists (select 1 from pg_constraint where conname='luma_crm_records_contact_status_check') then
    alter table public.luma_crm_records add constraint luma_crm_records_contact_status_check check (contact_status in ('not_contacted','queued','contacted','replied','do_not_contact'));
  end if;
end $$;

create table if not exists public.luma_consent_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  terms_accepted boolean not null check (terms_accepted = true),
  privacy_acknowledged boolean not null default true,
  personalization_consent boolean not null default false,
  marketing_consent boolean not null default false,
  channels jsonb not null default '[]'::jsonb,
  source text not null default 'signup',
  accepted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists luma_consent_events_user_time_idx on public.luma_consent_events(user_id, accepted_at desc);
alter table public.luma_consent_events enable row level security;
drop policy if exists luma_consent_read_own on public.luma_consent_events;
create policy luma_consent_read_own on public.luma_consent_events for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists luma_consent_insert_own on public.luma_consent_events;
create policy luma_consent_insert_own on public.luma_consent_events for insert to authenticated with check (user_id=(select auth.uid()) and terms_accepted=true);
drop policy if exists luma_consent_admin_read on public.luma_consent_events;
create policy luma_consent_admin_read on public.luma_consent_events for select to authenticated using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
grant select, insert on public.luma_consent_events to authenticated;

create table if not exists public.luma_crm_activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type text not null,
  channel text,
  direction text not null default 'internal' check (direction in ('inbound','outbound','internal')),
  subject text,
  body text,
  outcome text,
  created_by text not null default 'luma',
  occurred_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);
create index if not exists luma_crm_activities_user_time_idx on public.luma_crm_activities(user_id, occurred_at desc);
alter table public.luma_crm_activities enable row level security;
drop policy if exists luma_crm_activities_admin_all on public.luma_crm_activities;
create policy luma_crm_activities_admin_all on public.luma_crm_activities for all to authenticated
using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())))
with check (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
grant select, insert, update, delete on public.luma_crm_activities to authenticated;

create table if not exists public.luma_followup_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_type text not null default 'follow_up',
  title text not null,
  recommended_message text,
  channel text,
  due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','approved','sent','completed','cancelled','failed')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  reason text,
  requires_human_approval boolean not null default true,
  approved_at timestamptz,
  completed_at timestamptz,
  created_by text not null default 'luma',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists luma_followup_tasks_due_idx on public.luma_followup_tasks(status,due_at);
create index if not exists luma_followup_tasks_user_idx on public.luma_followup_tasks(user_id,due_at desc);
alter table public.luma_followup_tasks enable row level security;
drop policy if exists luma_followup_tasks_admin_all on public.luma_followup_tasks;
create policy luma_followup_tasks_admin_all on public.luma_followup_tasks for all to authenticated
using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())))
with check (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
grant select, insert, update, delete on public.luma_followup_tasks to authenticated;

create table if not exists public.luma_growth_insights (
  id uuid primary key default gen_random_uuid(),
  insight_type text not null,
  period_start date,
  period_end date,
  title text not null,
  finding text not null,
  recommendation text,
  supporting_metrics jsonb not null default '{}'::jsonb,
  confidence numeric(5,2),
  created_at timestamptz not null default now()
);
alter table public.luma_growth_insights enable row level security;
drop policy if exists luma_growth_insights_admin_all on public.luma_growth_insights;
create policy luma_growth_insights_admin_all on public.luma_growth_insights for all to authenticated
using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())))
with check (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
grant select, insert, update, delete on public.luma_growth_insights to authenticated;

create table if not exists public.luma_contact_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  marketing_opt_in boolean not null default false,
  allowed_channels jsonb not null default '[]'::jsonb,
  quiet_hours jsonb not null default '{"start":"20:00","end":"08:00"}'::jsonb,
  timezone text not null default 'America/Fortaleza',
  do_not_contact boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.luma_contact_preferences enable row level security;
drop policy if exists luma_contact_preferences_own_read on public.luma_contact_preferences;
create policy luma_contact_preferences_own_read on public.luma_contact_preferences for select to authenticated using (user_id=(select auth.uid()));
drop policy if exists luma_contact_preferences_own_write on public.luma_contact_preferences;
create policy luma_contact_preferences_own_write on public.luma_contact_preferences for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
drop policy if exists luma_contact_preferences_admin_read on public.luma_contact_preferences;
create policy luma_contact_preferences_admin_read on public.luma_contact_preferences for select to authenticated using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
grant select, insert, update on public.luma_contact_preferences to authenticated;
