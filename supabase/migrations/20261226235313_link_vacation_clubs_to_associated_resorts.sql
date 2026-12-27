
create table if not exists public.vacation_club_resorts (
 id uuid primary key default gen_random_uuid(),
 vacation_club_id uuid not null references public.vacation_clubs(id) on delete cascade,
 resort_id uuid not null references public.resorts(id) on delete cascade,
 relationship_type text not null default 'associated',
 source_url text,
 status text not null default 'active' check(status in ('active','unverified','inactive')),
 created_at timestamptz not null default now(),
 unique(vacation_club_id,resort_id)
);
create index if not exists vacation_club_resorts_resort_idx on public.vacation_club_resorts(resort_id);
alter table public.vacation_club_resorts enable row level security;
drop policy if exists "Public can read vacation club resorts" on public.vacation_club_resorts;
create policy "Public can read vacation club resorts" on public.vacation_club_resorts for select to anon,authenticated using (true);
grant select on public.vacation_club_resorts to anon,authenticated;

insert into public.resorts (name,city,state,country,description,model,operational_status,website_url,source_url,is_catalog)
select v.name,v.city,v.state,'Brasil',v.description,'Resort associado a clube de férias','Dados cadastrais iniciais; confirme condições e disponibilidade com o operador',v.url,v.source_url,true
from (values
('Mabu Thermas Grand Resort','Foz do Iguaçu','PR','Resort associado ao programa Mabu Vacation Club.','https://www.hoteismabu.com.br/','https://www.hoteismabu.com.br/mabu-vacation-club'),
('Jurema Águas Quentes','Iretama','PR','Complexo de águas termais associado ao Jurema Vacation Club.','https://juremaaguasquentes.com.br/','https://juremavacationclub.com.br/'),
('Brasil Tropical Residence','Fortaleza','CE','Empreendimento associado ao Brasil Tropical Vacation Club.','https://www.btvc.com.br/','https://www.btvc.com.br/'),
('Manhattan Beach Riviera','Aquiraz','CE','Empreendimento associado ao Manhattan Vacation Club.','https://www.mvcferias.com.br/','https://www.mvcferias.com.br/a-mvc/'),
('Residence Club Fortaleza','Fortaleza','CE','Empreendimento associado ao programa Residence Club.','https://residence.club/','https://residence.club/intercambio-de-ferias/'),
('Wyndham Grand Ilha do Sol','Sertaneja','PR','Empreendimento associado ao programa Residence Club.','https://residence.club/','https://residence.club/intercambio-de-ferias/'),
('Park GAV Resort','Salinópolis','PA','Resort do portfólio GAV Vacation Club.','https://www.gavresorts.com.br/','https://qr.gavresorts.com.br/VacationClub/VACATION_CLUB_BOOK.pdf'),
('Porto 2 Life Resort','Ipojuca','PE','Resort do portfólio GAV Vacation Club.','https://www.gavresorts.com.br/','https://qr.gavresorts.com.br/Porto2Life/GAV_PORTO_2_LIFE_Book.pdf')
) as v(name,city,state,description,url,source_url)
where not exists(select 1 from public.resorts r where lower(r.name)=lower(v.name) and r.country='Brasil');

insert into public.vacation_club_resorts (vacation_club_id,resort_id,relationship_type,source_url,status)
select vc.id,r.id,'associated',v.source_url,'active'
from (values
('beach-park-vacation-club','Ohana Beach Park Resort','https://vacation.beachpark.com.br/'),
('beach-park-vacation-club','Acqua Beach Park Resort','https://vacation.beachpark.com.br/'),
('beach-park-vacation-club','Suites Beach Park Resort','https://vacation.beachpark.com.br/'),
('beach-park-vacation-club','Oceani Beach Park Resort','https://vacation.beachpark.com.br/'),
('beach-park-vacation-club','Wellness Beach Park Resort','https://vacation.beachpark.com.br/'),
('costao-vacation-club','Costão do Santinho Resort, Golf & Spa','https://vacation.costao.com.br/vacation'),
('mydest-club','Wyndham Gramado Termas Resort & Spa','https://www.mydest.club/destinos'),
('mydest-club','Pratagy Beach Resort Wyndham','https://www.mydest.club/destinos'),
('mydest-club','Aquan Prime Resort','https://www.mydest.club/destinos'),
('mydest-club','Serra Madre Hotel','https://www.mydest.club/destinos'),
('mydest-club','Wish Natal by GJP','https://www.mydest.club/destinos'),
('mydest-club','Wyndham Olímpia Royal Hotels','https://www.mydest.club/destinos'),
('mydest-club','Barretos Country Park & Resort','https://www.mydest.club/destinos'),
('aviva-vacation-club','Rio Quente Cristal Resort','https://clubedeferias.aviva.com.br/'),
('aviva-vacation-club','Hotel Turismo Rio Quente Resorts','https://clubedeferias.aviva.com.br/'),
('aviva-vacation-club','Sauipe Class','https://clubedeferias.aviva.com.br/'),
('aviva-vacation-club','Sauipe Club','https://clubedeferias.aviva.com.br/'),
('aviva-vacation-club','Sauipe Fun','https://clubedeferias.aviva.com.br/'),
('aviva-vacation-club','Sauipe Pousadas','https://clubedeferias.aviva.com.br/'),
('mabu-vacation-club','Mabu Thermas Grand Resort','https://www.hoteismabu.com.br/mabu-vacation-club'),
('jurema-vacation-club','Jurema Águas Quentes','https://juremavacationclub.com.br/'),
('brasil-tropical-vacation-club','Brasil Tropical Residence','https://www.btvc.com.br/'),
('manhattan-vacation-club','Manhattan Beach Riviera','https://www.mvcferias.com.br/a-mvc/'),
('residence-club','Residence Club Fortaleza','https://residence.club/intercambio-de-ferias/'),
('residence-club','Wyndham Grand Ilha do Sol','https://residence.club/intercambio-de-ferias/'),
('gav-vacation-club','Beach GAV Resorts','https://qr.gavresorts.com.br/VacationClub/VACATION_CLUB_BOOK.pdf'),
('gav-vacation-club','Salinas Park Resort','https://qr.gavresorts.com.br/VacationClub/VACATION_CLUB_BOOK.pdf'),
('gav-vacation-club','Park GAV Resort','https://qr.gavresorts.com.br/VacationClub/VACATION_CLUB_BOOK.pdf'),
('gav-vacation-club','Porto 2 Life Resort','https://qr.gavresorts.com.br/Porto2Life/GAV_PORTO_2_LIFE_Book.pdf')
) as v(club_slug,resort_name,source_url)
join public.vacation_clubs vc on vc.slug=v.club_slug
join public.resorts r on lower(r.name)=lower(v.resort_name) and r.country='Brasil'
on conflict (vacation_club_id,resort_id) do update set relationship_type=excluded.relationship_type,source_url=excluded.source_url,status=excluded.status;
