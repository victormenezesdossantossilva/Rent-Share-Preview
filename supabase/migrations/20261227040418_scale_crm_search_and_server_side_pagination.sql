
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

create index if not exists profiles_full_name_trgm_idx
 on public.profiles using gin (lower(full_name) extensions.gin_trgm_ops);
create index if not exists profiles_username_trgm_idx
 on public.profiles using gin (lower(username) extensions.gin_trgm_ops);
create index if not exists luma_crm_records_segment_idx
 on public.luma_crm_records (lower(auto_segment));
create index if not exists luma_crm_records_intent_idx
 on public.luma_crm_records (lower(auto_intent));
create index if not exists luma_crm_records_recent_page_idx
 on public.luma_crm_records (auto_classified_at desc nulls last,user_id);

create or replace function public.swapstay_crm_classification_records(
 p_search text default null,
 p_page integer default 0,
 p_page_size integer default 50
)
returns jsonb
language sql
security definer
set search_path = pg_catalog, public, auth, extensions
as $function$
with params as (
 select lower(trim(coalesce(p_search,''))) as q,
        least(greatest(coalesce(p_page_size,50),10),100) as page_size,
        greatest(coalesce(p_page,0),0) as page
),
filtered as materialized (
 select r.user_id,r.auto_segment,r.auto_intent,r.auto_confidence,r.auto_reasons,
        r.auto_uses_preferences,r.auto_classified_at,
        p.full_name,p.username,u.email
 from public.luma_crm_records r
 join public.profiles p on p.id=r.user_id
 left join auth.users u on u.id=r.user_id
 cross join params x
 where x.q=''
    or lower(coalesce(p.full_name,'')) like '%'||x.q||'%'
    or lower(coalesce(p.username,'')) like '%'||replace(x.q,'@','')||'%'
    or u.email=x.q
    or lower(coalesce(r.auto_segment,''))=x.q
    or lower(coalesce(r.auto_intent,''))=x.q
),
paged as (
 select f.* from filtered f
 order by f.auto_classified_at desc nulls last,f.user_id
 limit (select page_size from params)
 offset (select page*page_size from params)
)
select jsonb_build_object(
 'total',(select count(*) from filtered),
 'records',coalesce((select jsonb_agg(to_jsonb(paged)) from paged),'[]'::jsonb)
);
$function$;

revoke all on function public.swapstay_crm_classification_records(text,integer,integer) from public,anon,authenticated;
grant execute on function public.swapstay_crm_classification_records(text,integer,integer) to service_role;
