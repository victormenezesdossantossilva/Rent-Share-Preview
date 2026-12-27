
create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.luma_scheduler_runs (
 id uuid primary key default gen_random_uuid(),
 job_name text not null,
 status text not null default 'running' check (status in ('running','completed','failed')),
 result jsonb not null default '{}'::jsonb,
 error text,
 created_at timestamptz not null default now(),
 finished_at timestamptz
);
alter table public.luma_scheduler_runs enable row level security;
drop policy if exists luma_scheduler_runs_admin_read on public.luma_scheduler_runs;
create policy luma_scheduler_runs_admin_read on public.luma_scheduler_runs
 for select to authenticated
 using (exists(select 1 from public.luma_crm_admins a where a.user_id=(select auth.uid())));
revoke all on public.luma_scheduler_runs from anon, authenticated;
grant select on public.luma_scheduler_runs to authenticated;

create or replace function public.luma_verify_scheduler_token(p_token text)
returns boolean
language sql
security definer
set search_path = ''
as $$
 select exists (
   select 1
   from vault.decrypted_secrets
   where name = 'luma_scheduler_token'
     and decrypted_secret = p_token
 );
$$;
revoke all on function public.luma_verify_scheduler_token(text) from public, anon, authenticated;
grant execute on function public.luma_verify_scheduler_token(text) to service_role;

select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'luma_scheduler_token');
select vault.create_secret('https://zefkspyjhpdcsqtyobck.supabase.co','luma_project_url');
