
insert into public.vacation_clubs (slug,name,operator,city,state,program_type,exchange_network,official_url,source_url,status,description)
values
('mydest-club','Mydest Club','GR Group','Brasil','BR','Clube de férias por assinatura / pontos','RCI','https://www.mydest.club/','https://www.mydest.club/quemsomos','active','Clube de férias do GR Group, com sete destinos principais no Brasil e My Travel Agency para ampliar as opções de hospedagem. O site do clube informa associação à RCI.'),
('residence-club','Residence Club','Residence Club','Fortaleza','CE','Tempo compartilhado / semanas','RCI','https://residence.club/','https://residence.club/intercambio-de-ferias/','active','Programa de férias compartilhadas com empreendimentos como Residence Club Fortaleza e Wyndham Grand Ilha do Sol, com semanas que podem ser depositadas para intercâmbio RCI.')
on conflict (slug) do update set name=excluded.name,operator=excluded.operator,city=excluded.city,state=excluded.state,program_type=excluded.program_type,exchange_network=excluded.exchange_network,official_url=excluded.official_url,source_url=excluded.source_url,status=excluded.status,description=excluded.description,updated_at=now();
