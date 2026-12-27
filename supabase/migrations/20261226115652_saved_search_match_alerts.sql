create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  query text not null check (char_length(query) between 2 and 240),
  search_terms text[] not null default '{}',
  month text check (month is null or month ~ '^(0[1-9]|1[0-2])$'),
  listing_type text check (listing_type is null or listing_type in ('rental','exchange')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, query)
);
create index if not exists saved_searches_active_idx on public.saved_searches (active, listing_type) where active = true;
alter table public.saved_searches enable row level security;
grant select, insert, update, delete on public.saved_searches to authenticated;
drop policy if exists saved_searches_select_own on public.saved_searches;
create policy saved_searches_select_own on public.saved_searches for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists saved_searches_insert_own on public.saved_searches;
create policy saved_searches_insert_own on public.saved_searches for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists saved_searches_update_own on public.saved_searches;
create policy saved_searches_update_own on public.saved_searches for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists saved_searches_delete_own on public.saved_searches;
create policy saved_searches_delete_own on public.saved_searches for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function app_private.notify_saved_search_matches()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, app_private
as $$
declare
  search_row record;
  listing_text text;
  month_start date;
  month_end date;
begin
  select lower(concat_ws(' ', new.title, new.description, new.location, r.name, r.city, r.state, r.model, array_to_string(r.amenities, ' '), array_to_string(r.differentiators, ' ')))
    into listing_text
  from public.resorts r
  where r.id = new.resort_id;

  if listing_text is null then
    listing_text := lower(concat_ws(' ', new.title, new.description, new.location));
  else
    listing_text := listing_text || ' ' || lower(concat_ws(' ', new.title, new.description, new.location));
  end if;

  for search_row in
    select s.*
    from public.saved_searches s
    where s.active = true
      and s.user_id <> new.owner_id
      and (s.listing_type is null or s.listing_type = new.listing_type)
      and (
        s.month is null
        or exists (
          select 1
          from public.weeks w
          where w.id = new.week_id
            and w.start_date <= (date_trunc('month', make_date(extract(year from w.start_date)::int, s.month::int, 1)) + interval '1 month - 1 day')::date
            and w.end_date >= make_date(extract(year from w.start_date)::int, s.month::int, 1)
        )
      )
  loop
    if coalesce(cardinality(search_row.search_terms),0) = 0
       or exists (
         select 1 from unnest(search_row.search_terms) term
         where length(term) >= 3 and listing_text like '%' || lower(term) || '%'
       )
       or listing_text like '%' || lower(search_row.query) || '%'
    then
      insert into public.notifications (user_id, actor_id, type, message)
      values (search_row.user_id, null, 'listing_match',
        'Nova oferta compatível com sua busca "' || left(search_row.query, 100) || '": ' || left(new.title, 120));
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function app_private.notify_saved_search_matches() from public, anon, authenticated;
drop trigger if exists listings_notify_saved_search_matches on public.listings;
create trigger listings_notify_saved_search_matches
after insert on public.listings
for each row execute function app_private.notify_saved_search_matches();
