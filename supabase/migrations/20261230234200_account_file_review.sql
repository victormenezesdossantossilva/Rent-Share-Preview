-- This queue records requests for human review, never authorization to delete.
-- Install after the erasure guard and before the matching Edge Function.
begin;
create table app_private.erasure_file_reviews (
  subject uuid primary key references auth.users(id) on delete cascade,
  requested_at timestamptz not null default now()
);
alter table app_private.erasure_file_reviews enable row level security;
revoke all on app_private.erasure_file_reviews from public, anon, authenticated, service_role;

create function public.erasure_prepare(subject uuid, login_session uuid)
returns text language plpgsql security definer set search_path='' as $$
declare verdict text;
begin
  verdict := public.erasure_check(subject, login_session);
  if verdict is distinct from 'ready' then return verdict; end if;
  -- A managed Auth deletion can be refused while the user owns objects.
  -- Keep the account and files intact, including on a repeated request.
  if exists (select from storage.objects o where o.owner_id=subject::text or o.owner=subject) then
    insert into app_private.erasure_file_reviews(subject) values ($1) on conflict do nothing;
    return 'files_review';
  end if;
  return 'ready';
end $$;
revoke all on function public.erasure_prepare(uuid,uuid) from public, anon, authenticated;
grant execute on function public.erasure_prepare(uuid,uuid) to service_role;
commit;
