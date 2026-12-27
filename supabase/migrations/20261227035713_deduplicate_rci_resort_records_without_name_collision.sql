create temporary table swapstay_rci_resort_merge_map on commit drop as
with base as (
 select r.id,r.name,r.city,r.state,r.cover_url,r.description,r.created_at,
  regexp_replace(lower(translate(r.name,'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc')),'[^a-z0-9]+',' ','g') as name_key,
  regexp_replace(lower(translate(regexp_replace(regexp_replace(r.city,'[[:space:]]*,?[[:space:]]*Brazil[[:space:]]*$','','i'),',[[:space:]]*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO|Bahia|Ceará|Ceara|Alagoas|Pernambuco|Paraná|Parana|Paraíba|Paraiba|Goiás|Goias|Minas Gerais|Rio de Janeiro|Rio Grande do Sul|Rio Grande do Norte|Santa Catarina|São Paulo|Sao Paulo|Espírito Santo|Espirito Santo|Amazonas|Maranhão|Maranhao|Mato Grosso|Mato Grosso do Sul|Pará|Para|Piauí|Piaui|Sergipe|Tocantins)[[:space:]]*$','','i'),'áàãâäéèêëíìîïóòõôöúùûüç','aaaaaeeeeiiiiooooouuuuc')),'[^a-z0-9]+',' ','g') as city_key,
  regexp_replace(regexp_replace(r.city,'[[:space:]]*,?[[:space:]]*Brazil[[:space:]]*$','','i'),',[[:space:]]*(AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO|Bahia|Ceará|Ceara|Alagoas|Pernambuco|Paraná|Parana|Paraíba|Paraiba|Goiás|Goias|Minas Gerais|Rio de Janeiro|Rio Grande do Sul|Rio Grande do Norte|Santa Catarina|São Paulo|Sao Paulo|Espírito Santo|Espirito Santo|Amazonas|Maranhão|Maranhao|Mato Grosso|Mato Grosso do Sul|Pará|Para|Piauí|Piaui|Sergipe|Tocantins)[[:space:]]*$','','i') as clean_city
 from public.resorts r where r.country='BR' and r.is_catalog=true
), ranked as (
 select *,
  row_number() over(partition by name_key,city_key order by (state is not null) desc,(cover_url is not null) desc,(description is not null) desc,created_at asc,id) as rn,
  first_value(id) over(partition by name_key,city_key order by (state is not null) desc,(cover_url is not null) desc,(description is not null) desc,created_at asc,id) as canonical_id,
  first_value(clean_city) over(partition by name_key,city_key order by (state is not null) desc,(cover_url is not null) desc,(description is not null) desc,created_at asc,id) as canonical_city,
  max(state) over(partition by name_key,city_key) as group_state,
  count(*) over(partition by name_key,city_key) as group_count
 from base
)
select id as duplicate_id,canonical_id,canonical_city,group_state
from ranked where group_count>1 and rn>1 and id<>canonical_id;

update public.resorts canonical
set city=coalesce(nullif(m.canonical_city,''),canonical.city),
    state=coalesce(canonical.state,m.group_state)
from (select distinct canonical_id,canonical_city,group_state from swapstay_rci_resort_merge_map) m
where canonical.id=m.canonical_id;

with aff_source as (
 select distinct on (m.canonical_id,a.network,a.resort_code)
  m.canonical_id,a.network,a.resort_code,a.affiliation_status,a.source_url,a.verified_at,a.notes
 from public.resort_exchange_affiliations a
 join swapstay_rci_resort_merge_map m on m.duplicate_id=a.resort_id
 order by m.canonical_id,a.network,a.resort_code,(a.source_url ilike '%rci.com%') desc,a.verified_at desc nulls last
)
insert into public.resort_exchange_affiliations(resort_id,network,resort_code,affiliation_status,source_url,verified_at,notes)
select canonical_id,network,resort_code,affiliation_status,source_url,verified_at,notes from aff_source
on conflict (resort_id,network,resort_code) do update set
 affiliation_status=coalesce(public.resort_exchange_affiliations.affiliation_status,excluded.affiliation_status),
 source_url=case when public.resort_exchange_affiliations.source_url ilike '%rci.com%' then public.resort_exchange_affiliations.source_url else coalesce(excluded.source_url,public.resort_exchange_affiliations.source_url) end,
 verified_at=greatest(public.resort_exchange_affiliations.verified_at,excluded.verified_at),
 notes=coalesce(public.resort_exchange_affiliations.notes,excluded.notes);

update public.host_properties x set resort_id=m.canonical_id from swapstay_rci_resort_merge_map m where x.resort_id=m.duplicate_id;
update public.listings x set resort_id=m.canonical_id from swapstay_rci_resort_merge_map m where x.resort_id=m.duplicate_id;
update public.ownerships x set resort_id=m.canonical_id from swapstay_rci_resort_merge_map m where x.resort_id=m.duplicate_id;
update public.posts x set resort_id=m.canonical_id from swapstay_rci_resort_merge_map m where x.resort_id=m.duplicate_id;
update public.resort_reviews x set resort_id=m.canonical_id from swapstay_rci_resort_merge_map m where x.resort_id=m.duplicate_id;
update public.user_events x set resort_id=m.canonical_id from swapstay_rci_resort_merge_map m where x.resort_id=m.duplicate_id;
update public.vacation_clubs x set home_resort_id=m.canonical_id from swapstay_rci_resort_merge_map m where x.home_resort_id=m.duplicate_id;
insert into public.vacation_club_resorts(vacation_club_id,resort_id)
select v.vacation_club_id,m.canonical_id from public.vacation_club_resorts v join swapstay_rci_resort_merge_map m on m.duplicate_id=v.resort_id on conflict do nothing;
delete from public.vacation_club_resorts v using swapstay_rci_resort_merge_map m where v.resort_id=m.duplicate_id;
delete from public.resort_exchange_affiliations a using swapstay_rci_resort_merge_map m where a.resort_id=m.duplicate_id;
delete from public.resorts r using swapstay_rci_resort_merge_map m where r.id=m.duplicate_id;
