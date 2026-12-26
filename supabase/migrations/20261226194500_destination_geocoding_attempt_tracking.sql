-- Track destination geocoding attempts so unresolved names do not block later batches.
alter table public.resorts
  add column if not exists geo_status text,
  add column if not exists geo_attempted_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='resorts_geo_status_check' and conrelid='public.resorts'::regclass) then
    alter table public.resorts add constraint resorts_geo_status_check
      check (geo_status is null or geo_status in ('verified','not_found','retry'));
  end if;
end $$;

create index if not exists resorts_geo_pending_idx
  on public.resorts (geo_status, city, state)
  where is_catalog=true and latitude is null;
