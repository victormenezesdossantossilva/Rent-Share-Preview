
insert into public.resorts (name,city,state,country,description,model,operational_status,website_url,source_url,is_catalog)
select v.name,'Aquiraz','CE','Brasil',v.description,'Hotel / resort','Em operação','https://beachpark.com.br/','https://vacation.beachpark.com.br/',true
from (values
('Ohana Beach Park Resort','Resort do complexo Beach Park Vacation Club. Hospedagem à beira-mar e experiências para famílias.'),
('Acqua Beach Park Resort','Resort do complexo Beach Park Vacation Club, com acesso integrado ao Aqua Park.'),
('Suites Beach Park Resort','Resort do complexo Beach Park Vacation Club, com estrutura para viagens em família.'),
('Oceani Beach Park Resort','Resort do complexo Beach Park Vacation Club, à beira-mar.'),
('Wellness Beach Park Resort','Resort do complexo Beach Park Vacation Club, com proposta de bem-estar.')
) as v(name,description)
where not exists(select 1 from public.resorts r where r.name=v.name and r.country='Brasil');

insert into public.resort_exchange_affiliations (resort_id,network,resort_code,affiliation_status,source_url,verified_at,notes)
select r.id,'RCI','DJ60','listed','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index10.html',now(),'Listagem do Wellness Beach Park Resort em diretório público RCI; disponibilidade e elegibilidade dependem do contrato e da rede.'
from public.resorts r where r.name='Wellness Beach Park Resort' and r.country='Brasil'
on conflict (resort_id,network,resort_code) do update set source_url=excluded.source_url,verified_at=excluded.verified_at,notes=excluded.notes;

insert into public.vacation_clubs (slug,name,operator,city,state,program_type,exchange_network,official_url,source_url,status,description)
values ('costao-vacation-club','Costão Vacation Club','Costão do Santinho Resort','Florianópolis','SC','Clube de férias por pontos / tempo compartilhado','RCI','https://vacation.costao.com.br/vacation','https://vacation.costao.com.br/vacation','active','Programa de férias por pontos, com utilização no Costão do Santinho e intercâmbio de destinos por meio da RCI.')
on conflict (slug) do update set name=excluded.name,operator=excluded.operator,city=excluded.city,state=excluded.state,program_type=excluded.program_type,exchange_network=excluded.exchange_network,official_url=excluded.official_url,source_url=excluded.source_url,status=excluded.status,description=excluded.description,updated_at=now();

update public.vacation_clubs
set official_url='https://juremavacationclub.com.br/',
    source_url='https://juremavacationclub.com.br/',
    updated_at=now()
where slug='jurema-vacation-club';
