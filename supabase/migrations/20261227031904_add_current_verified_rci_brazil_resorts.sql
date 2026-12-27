-- Additional current RCI Brazil listings verified against RCI's official directory pages.
with input(resort_code,name,city,state,source_url,note) as (
 values
 ('D853','Grand Palladium Imbassai Resort & Spa','Mata de São João','BA','https://www.rci.com/pre-rci/br/pt/special-offers/centro-sudamerica/brazil-d853-grand-palladium-imbassai','Resort ID e oferta publicados no site oficial da RCI em 2026.'),
 ('DW90','Alchymist Luxury Resort','Vila de Jericoacoara','CE','https://b2b.rci.com/resort-directory/DVC/list-view?recCount=10&regionName=SA&resortFilter=&searchKey=Ne%3D4294942695%2B4294945349%2B4294966866%2B34%2B%26N%3D2876459038%2B4294942579&sortKey=P_ResortName%3A1','Listado no diretório oficial RCI South America.'),
 ('DI76','Nautico Clube Fronteira','Fronteira','MG','https://www.rci.com/pre-rci/us/en/resort-directory/resortdetails?resortCode=DI76','Página oficial RCI identifica o código DI76 e o resort em Fronteira, MG.'),
 ('F861','Barretos Country','Barretos','SP','https://b2b.rci.com/resort-directory/DVC/list-view?recCount=10&regionName=SA&resortFilter=&searchKey=Ne%3D4294942695%2B4294945349%2B4294966866%2B34%2B%26N%3D2876459038%2B4294942579&sortKey=P_ResortName%3A1','Listado no diretório oficial RCI South America.')
),
existing as (select resort_code,resort_id from public.resort_exchange_affiliations where network='RCI'),
missing as (
 select i.* from input i
 left join existing e on e.resort_code=i.resort_code
 left join public.resorts r on lower(btrim(r.name))=lower(btrim(i.name)) and coalesce(r.state,'')=coalesce(i.state,'')
 where e.resort_id is null and r.id is null
),
new_resorts as (
 insert into public.resorts(name,city,state,country,model,operational_status,source_url,is_catalog)
 select name,city,state,'BR','Não informado','Não verificado',source_url,true from missing
 returning id,name,state
),
resort_map as (
 select i.resort_code,i.source_url,i.note,coalesce(e.resort_id,r.id,n.id) resort_id
 from input i
 left join existing e on e.resort_code=i.resort_code
 left join public.resorts r on lower(btrim(r.name))=lower(btrim(i.name)) and coalesce(r.state,'')=coalesce(i.state,'')
 left join new_resorts n on lower(btrim(n.name))=lower(btrim(i.name)) and coalesce(n.state,'')=coalesce(i.state,'')
)
insert into public.resort_exchange_affiliations(resort_id,network,resort_code,affiliation_status,source_url,verified_at,notes)
select resort_id,'RCI',resort_code,'listed',source_url,now(),note
from resort_map where resort_id is not null
on conflict(resort_id,network,resort_code) do update
set affiliation_status='listed',source_url=excluded.source_url,verified_at=excluded.verified_at,notes=excluded.notes;
