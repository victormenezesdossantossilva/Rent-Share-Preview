
update public.vacation_clubs set city=null,state=null,updated_at=now() where slug='mydest-club';
insert into public.resorts (name,city,state,country,description,model,operational_status,website_url,source_url,is_catalog)
select v.name,v.city,v.state,'Brasil',v.description,'Hotel / resort associado a clube de férias','Listagem pública de rede/operadora; confirmar disponibilidade e elegibilidade',v.url,'https://www.mydest.club/quemsomos',true
from (values
('Wyndham Gramado Termas Resort & Spa','Gramado','RS','Destino principal associado ao ecossistema Mydest Club.','https://www.mydest.club/destinos'),
('Pratagy Beach Resort Wyndham','Maceió','AL','Destino principal associado ao ecossistema Mydest Club.','https://www.mydest.club/destinos'),
('Aquan Prime Resort','Foz do Iguaçu','PR','Destino principal associado ao ecossistema Mydest Club.','https://www.mydest.club/destinos'),
('Serra Madre Hotel','Rio Quente','GO','Destino principal associado ao ecossistema Mydest Club.','https://www.mydest.club/destinos')
) as v(name,city,state,description,url)
where not exists(select 1 from public.resorts r where lower(r.name)=lower(v.name) and r.country='Brasil');

insert into public.resort_exchange_affiliations (resort_id,network,resort_code,affiliation_status,source_url,verified_at,notes)
select r.id,'RCI',v.code,'listed',v.source_url,now(),'Código listado em diretório público RCI; confirme contrato, elegibilidade e disponibilidade.'
from (values
('Barretos Country Park & Resort','Barretos','DG49','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index8.html'),
('Wyndham Olímpia Royal Hotels','Olímpia','DD50','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index7.html'),
('Wyndham Gramado Termas Resort & Spa','Gramado','DN46','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index11.html'),
('Pratagy Beach Resort Wyndham','Maceió','DB08','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index6.html'),
('Aquan Prime Resort','Foz do Iguaçu','DN43','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index11.html')
) as v(resort_name,city,code,source_url)
join public.resorts r on lower(r.name)=lower(v.resort_name) and r.city=v.city and r.country='Brasil'
on conflict (resort_id,network,resort_code) do update set source_url=excluded.source_url,verified_at=excluded.verified_at,notes=excluded.notes;
