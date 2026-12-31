-- Apply after match_saved_search_nights, before enabling saved_search_destination.
-- Older clients continue to save their text terms. Never infer an old user's choice of city.
alter table public.saved_searches add column destination_filter jsonb
  constraint saved_search_destination_shape check (
    destination_filter is null or (
      jsonb_typeof(destination_filter) = 'object' and destination_filter <> '{}'::jsonb
      and destination_filter - array['city','state','country']::text[] = '{}'::jsonb
      and (not (destination_filter ? 'city') or
        (jsonb_typeof(destination_filter->'city')='string' and length(btrim(destination_filter->>'city')) between 1 and 160))
      and (not (destination_filter ? 'state') or
        (jsonb_typeof(destination_filter->'state')='string' and length(btrim(destination_filter->>'state')) between 1 and 160))
      and (not (destination_filter ? 'country') or
        (jsonb_typeof(destination_filter->'country')='string' and length(btrim(destination_filter->>'country')) between 1 and 160))
    )
  );

create or replace function app_private.search_place_text(value text) returns text
language sql immutable parallel safe set search_path = pg_catalog as $$
  select btrim(regexp_replace(lower(translate(normalize(coalesce(value,''), NFC),
    'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ',
    'AAAAAEEEEIIIIOOOOOUUUUCNaaaaaeeeeiiiiooooouuuucn')), '[^a-z0-9]+', ' ', 'g'));
$$;
create or replace function app_private.search_state_code(value text) returns text
language sql immutable parallel safe set search_path = pg_catalog as $$
  select case value
    when 'acre' then 'ac'
    when 'alagoas' then 'al'
    when 'amapa' then 'ap'
    when 'amazonas' then 'am'
    when 'bahia' then 'ba'
    when 'ceara' then 'ce'
    when 'distrito federal' then 'df'
    when 'espirito santo' then 'es'
    when 'goias' then 'go'
    when 'maranhao' then 'ma'
    when 'mato grosso' then 'mt'
    when 'mato grosso do sul' then 'ms'
    when 'minas gerais' then 'mg'
    when 'para' then 'pa'
    when 'paraiba' then 'pb'
    when 'parana' then 'pr'
    when 'pernambuco' then 'pe'
    when 'piaui' then 'pi'
    when 'rio de janeiro' then 'rj'
    when 'rio grande do norte' then 'rn'
    when 'rio grande do sul' then 'rs'
    when 'rondonia' then 'ro'
    when 'roraima' then 'rr'
    when 'santa catarina' then 'sc'
    when 'sao paulo' then 'sp'
    when 'sergipe' then 'se'
    when 'tocantins' then 'to'
    else value end;
$$;
revoke all on function app_private.search_place_text(text), app_private.search_state_code(text) from public, anon, authenticated;

create or replace function app_private.notify_saved_search_matches()
returns trigger
language plpgsql
security definer
set search_path to 'pg_catalog','public','app_private'
as $function$
declare
  search_row record;
  listing_text text;
  city_key text;
  state_key text;
  country_key text;
  location_keys jsonb;
  is_match boolean;
begin
  if new.status <> 'active' then return new; end if;
  select app_private.search_place_text(concat_ws(' ',new.title,new.description,new.location,
    r.name,r.city,r.state,r.model,array_to_string(r.amenities,' '),array_to_string(r.differentiators,' '))),
    app_private.search_place_text(r.city), app_private.search_place_text(r.state),
    app_private.search_place_text(r.country)
    into listing_text,city_key,state_key,country_key
  from public.resorts r where r.id=new.resort_id;
  if not found then
    listing_text:=app_private.search_place_text(concat_ws(' ',new.title,new.description,new.location));
  end if;
  if country_key in ('br','brazil') then country_key:='brasil'; end if;
  if country_key in ('us','usa','eua','united states') then country_key:='estados unidos'; end if;
  if country_key='brasil' then state_key:=app_private.search_state_code(state_key); end if;
  location_keys:=jsonb_build_object('city',city_key,'state',state_key,'country',country_key);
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
    if search_row.destination_filter is not null then
      -- Exact fields first. A description naming another city cannot override its location.
      if not (location_keys @> search_row.destination_filter) then continue; end if;
      is_match := coalesce(cardinality(search_row.search_terms),0)=0;
    else
      -- Legacy searches have only text. Keep matching by their original terms.
      is_match := coalesce(cardinality(search_row.search_terms),0)=0
        and length(app_private.search_place_text(search_row.query))>0
        and strpos(listing_text,app_private.search_place_text(search_row.query))>0;
      if not is_match and country_key='brasil' and length(state_key)=2
         and app_private.search_place_text(search_row.query)=state_key then is_match:=true; end if;
    end if;
    if is_match or exists (
      select 1 from unnest(search_row.search_terms) t(term)
      cross join lateral (select app_private.search_place_text(t.term) as word) k
      where length(k.word)>=3 and case when k.word='mar'
        then strpos(' '||listing_text||' ',' mar ')>0
        else strpos(listing_text,k.word)>0 end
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
