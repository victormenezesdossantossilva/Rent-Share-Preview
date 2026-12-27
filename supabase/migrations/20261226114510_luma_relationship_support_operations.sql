
alter table public.luma_visitor_leads
  add column if not exists lead_stage text not null default 'explorando',
  add column if not exists lead_score integer not null default 0,
  add column if not exists lead_intent text,
  add column if not exists last_intent_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='luma_visitor_leads_stage_check') then
    alter table public.luma_visitor_leads add constraint luma_visitor_leads_stage_check
      check (lead_stage in ('novo','explorando','qualificado','pronto_para_cadastro','convertido','desqualificado'));
  end if;
  if not exists (select 1 from pg_constraint where conname='luma_visitor_leads_score_check') then
    alter table public.luma_visitor_leads add constraint luma_visitor_leads_score_check
      check (lead_score between 0 and 100);
  end if;
end $$;

create table if not exists public.luma_support_cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.swapstay_ai_conversations(id) on delete set null,
  case_type text not null default 'other' check (case_type in ('account','listing','rental','exchange','payment','trust','safety','technical','complaint','other')),
  subject text not null,
  summary text not null,
  status text not null default 'open' check (status in ('open','in_progress','waiting_user','resolved','closed')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  source text not null default 'luma_chat',
  requires_human boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolution_note text,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists luma_support_cases_status_created_idx
  on public.luma_support_cases(status, created_at desc);
create index if not exists luma_support_cases_user_created_idx
  on public.luma_support_cases(user_id, created_at desc);

alter table public.luma_support_cases enable row level security;
revoke all on public.luma_support_cases from anon, authenticated;
grant all on public.luma_support_cases to service_role;
