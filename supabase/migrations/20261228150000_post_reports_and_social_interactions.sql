create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('spam','scam','harassment','hate','sexual','violence','misinformation','privacy','copyright','other')),
  details text,
  status text not null default 'pending' check (status in ('pending','reviewing','actioned','dismissed')),
  created_at timestamptz not null default now(),
  constraint post_reports_details_length check (details is null or char_length(details) <= 1000),
  constraint post_reports_one_per_user unique (post_id, reporter_id)
);

alter table public.post_reports enable row level security;
revoke all on public.post_reports from anon, authenticated;
grant select, insert on public.post_reports to authenticated;

drop policy if exists "Users submit their own post reports" on public.post_reports;
create policy "Users submit their own post reports"
  on public.post_reports for insert to authenticated
  with check ((select auth.uid()) = reporter_id);

drop policy if exists "Users read their own post reports" on public.post_reports;
create policy "Users read their own post reports"
  on public.post_reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

create index if not exists post_reports_created_at_idx
  on public.post_reports (created_at desc);
