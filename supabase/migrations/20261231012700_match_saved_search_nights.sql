create or replace function app_private.notify_saved_search_matches()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog','public','app_private'
as $function$
declare
  search_row record;
  listing_text text;
begin
  if new.status <> 'active' then return new; end if;
  select lower(concat_ws(' ', new.title, new.description, new.location, r.name, r.city, r.state, r.model, array_to_string(r.amenities, ' '), array_to_string(r.differentiators, ' ')))
    into listing_text
  from public.resorts r
  where r.id = new.resort_id;
  listing_text := coalesce(listing_text, '') || ' ' || lower(concat_ws(' ', new.title, new.description, new.location));
  for search_row in
    select s.*
    from public.saved_searches s
    where s.active = true
      and s.user_id <> new.owner_id
      and coalesce((select np.match_alerts_enabled from public.notification_preferences np where np.user_id=s.user_id), true) = true
      and (s.listing_type is null or s.listing_type = new.listing_type)
      and (
        s.month is null
        or (
          new.week_id is not null
          and exists (
            select 1 from public.weeks w
            where w.id = new.week_id
              and w.start_date is not null
              and w.end_date is not null
              and w.start_date < w.end_date
              -- Months are stored as 01 through 12. Choose the first possible
              -- occurrence, including a January after a December check-in.
              -- A guest leaving on day 1 has no night in the new month.
              and case when s.month ~ '^(0[1-9]|1[0-2])$' then
                make_date(
                  extract(year from w.start_date)::int +
                    case when extract(month from w.start_date) > s.month::int then 1 else 0 end,
                  s.month::int, 1
                ) < w.end_date
              else false end
          )
        )
      )
  loop
    if (
      coalesce(cardinality(search_row.search_terms),0) = 0
      and nullif(btrim(search_row.query),'') is not null
      and listing_text like '%' || lower(btrim(search_row.query)) || '%'
    ) or exists (
      select 1 from unnest(coalesce(search_row.search_terms,'{}'::text[])) term
      where length(btrim(term)) >= 3 and listing_text like '%' || lower(btrim(term)) || '%'
    ) or (
      coalesce(cardinality(search_row.search_terms),0) = 0
      and nullif(btrim(search_row.query),'') is null
    ) then
      insert into public.notifications(user_id,actor_id,type,message,listing_id,saved_search_id)
      select search_row.user_id,null,'listing_match',
        'Nova oferta compatível com sua busca "' || left(search_row.query,100) || '": ' || left(new.title,120),
        new.id,search_row.id
      where not exists (
        select 1 from public.notifications n
        where n.user_id=search_row.user_id
          and n.type='listing_match'
          and n.listing_id=new.id
          and n.saved_search_id=search_row.id
      );
    end if;
  end loop;
  return new;
end;
$function$;

revoke all on function app_private.notify_saved_search_matches() from public, anon, authenticated;
