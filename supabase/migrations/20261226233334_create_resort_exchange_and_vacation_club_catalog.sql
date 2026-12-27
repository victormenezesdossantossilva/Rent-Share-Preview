
create table if not exists public.resort_exchange_affiliations (
  id uuid primary key default gen_random_uuid(),
  resort_id uuid not null references public.resorts(id) on delete cascade,
  network text not null check (network in ('RCI','Interval International','Other')),
  resort_code text,
  affiliation_status text not null default 'listed' check (affiliation_status in ('listed','pending_verification','inactive','historical')),
  source_url text not null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  unique (resort_id, network, resort_code)
);
create index if not exists resort_exchange_affiliations_network_idx on public.resort_exchange_affiliations(network, affiliation_status);
create table if not exists public.vacation_clubs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  operator text,
  home_resort_id uuid references public.resorts(id) on delete set null,
  city text,
  state text,
  program_type text not null default 'Vacation club',
  exchange_network text,
  official_url text not null,
  source_url text not null,
  status text not null default 'active' check (status in ('active','unverified','inactive')),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vacation_clubs_state_idx on public.vacation_clubs(state,status);
alter table public.resort_exchange_affiliations enable row level security;
alter table public.vacation_clubs enable row level security;
drop policy if exists "Public can read resort exchange affiliations" on public.resort_exchange_affiliations;
create policy "Public can read resort exchange affiliations" on public.resort_exchange_affiliations for select to anon, authenticated using (true);
drop policy if exists "Public can read vacation clubs" on public.vacation_clubs;
create policy "Public can read vacation clubs" on public.vacation_clubs for select to anon, authenticated using (true);
grant select on public.resort_exchange_affiliations to anon, authenticated;
grant select on public.vacation_clubs to anon, authenticated;

insert into public.resort_exchange_affiliations (resort_id,network,resort_code,affiliation_status,source_url,verified_at,notes)
select r.id,v.network,v.code,'listed',v.source_url,now(),v.notes
from (values
 ('Salinas Park Resort','RCI','D848','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index2.html','Listagem pública RCI consultada em 26/12/2026'),
 ('Dom Pedro Laguna Beach Resort & Golf','RCI','D073','https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/index4.html','Listagem pública RCI consultada em 26/12/2026'),
 ('Encontro das Águas Thermas Resort','Interval International','END','https://www.intervalworld.com/web/cs?a=1503&resortCode=END','Diretório oficial Interval International consultado em 26/12/2026'),
 ('Solar Pedra da Ilha','Other',null,'https://solarpedradailha.com.br/','Empreendimento brasileiro destacado; afiliação de intercâmbio não declarada')
) as v(resort_name,network,code,source_url,notes)
join public.resorts r on r.name=v.resort_name and r.country='Brasil'
on conflict (resort_id,network,resort_code) do update set source_url=excluded.source_url,notes=excluded.notes,verified_at=excluded.verified_at;

insert into public.vacation_clubs (slug,name,operator,home_resort_id,city,state,program_type,exchange_network,official_url,source_url,status,description)
values
('beach-park-vacation-club','Beach Park Vacation Club','Beach Park',null,'Aquiraz','CE','Clube de férias por pontos','RCI','https://vacation.beachpark.com.br/','https://vacation.beachpark.com.br/','active','Programa de férias por pontos, com uso no complexo Beach Park e possibilidade de intercâmbio pela RCI.'),
('brasil-tropical-vacation-club','Brasil Tropical Vacation Club','Brasil Tropical',(select id from public.resorts where name='Brasil Tropical Residence' limit 1),'Fortaleza','CE','Tempo compartilhado / pontos','RCI','https://www.btvc.com.br/','https://www.btvc.com.br/','active','Programa de férias com uso no Hotel Brasil Tropical e intercâmbio por meio da RCI.'),
('mabu-vacation-club','Mabu Vacation Club','Mabu Hotéis & Resorts',null,'Foz do Iguaçu','PR','Tempo compartilhado / semanas','RCI','https://www.hoteismabu.com.br/mabu-vacation-club','https://www.hoteismabu.com.br/mabu-vacation-club','active','Programa de férias Mabu com possibilidade de depósito e intercâmbio de semanas pela RCI.'),
('jurema-vacation-club','Jurema Vacation Club','Jurema Águas Quentes',null,'Iretama','PR','Clube de férias por pontos','RCI','https://juremaaguasquentes.com.br/vacation/','https://juremaaguasquentes.com.br/vacation/','active','Programa de férias com pontos e opção de intercâmbio pela RCI.'),
('manhattan-vacation-club','Manhattan Vacation Club','Grupo Manhattan',null,'Aquiraz','CE','Férias compartilhadas / multipropriedade','RCI','https://www.mvcferias.com.br/a-mvc/','https://www.mvcferias.com.br/a-mvc/','active','Operadora de férias compartilhadas com empreendimentos no Ceará e intercâmbio RCI.'),
('gav-select-club','Select Club','GAV Hotéis e Resorts',null,null,null,'Clube de viagens e benefícios',null,'https://www.gavresorts.com.br/','https://www.gavresorts.com.br/','active','Clube de viagens com serviços e benefícios associados ao ecossistema GAV; não classificado como rede de intercâmbio.')
on conflict (slug) do update set name=excluded.name,operator=excluded.operator,city=excluded.city,state=excluded.state,program_type=excluded.program_type,exchange_network=excluded.exchange_network,official_url=excluded.official_url,source_url=excluded.source_url,status=excluded.status,description=excluded.description,updated_at=now();
