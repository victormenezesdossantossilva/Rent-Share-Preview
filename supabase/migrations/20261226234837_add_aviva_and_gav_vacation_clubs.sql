
update public.vacation_clubs
set slug='gav-vacation-club',
    name='GAV Vacation Club',
    operator='GAV Resorts',
    city=null,state=null,
    program_type='Plano de férias por pontos / timeshare',
    exchange_network=null,
    official_url='https://qr.gavresorts.com.br/VacationClub/VACATION_CLUB_BOOK.pdf',
    source_url='https://qr.gavresorts.com.br/VacationClub/VACATION_CLUB_BOOK.pdf',
    status='active',
    description='Programa de férias por pontos da GAV Resorts, com uso em empreendimentos do grupo e flexibilidade de períodos conforme o contrato.',
    updated_at=now()
where slug='gav-select-club';

insert into public.vacation_clubs (slug,name,operator,city,state,program_type,exchange_network,official_url,source_url,status,description)
values ('aviva-vacation-club','Aviva Vacation Club','Aviva','Rio Quente / Costa do Sauípe',null,'Clube de férias por pontos / timeshare','RCI','https://clubedeferias.aviva.com.br/','https://www.aviva.com.br/blog/descubra-tudo-sobre-o-aviva-vacation-club','active','Clube de férias da Aviva, com destinos Rio Quente e Costa do Sauípe e possibilidade de intercâmbio com resorts afiliados à RCI.')
on conflict (slug) do update set name=excluded.name,operator=excluded.operator,city=excluded.city,state=excluded.state,program_type=excluded.program_type,exchange_network=excluded.exchange_network,official_url=excluded.official_url,source_url=excluded.source_url,status=excluded.status,description=excluded.description,updated_at=now();
