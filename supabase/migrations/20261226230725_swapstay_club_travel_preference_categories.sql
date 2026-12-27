-- SwapStay travel-preference categories for Clubs.
-- Additive: preserves existing club IDs, members, posts and conversation history.

create table if not exists public.swapstay_club_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  family text not null check (family in ('destination_style','company_moment','budget_profile','experiences','swapstay_ecosystem')),
  name text not null unique,
  description text not null,
  icon text not null default '✈️',
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists swapstay_club_categories_discovery_idx
  on public.swapstay_club_categories (is_active, family, sort_order, name);
create table if not exists public.swapstay_club_category_map (
  club_id uuid not null references public.swapstay_clubs(id) on delete cascade,
  category_id uuid not null references public.swapstay_club_categories(id) on delete restrict,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (club_id, category_id)
);
create index if not exists swapstay_club_category_map_category_idx
  on public.swapstay_club_category_map (category_id, club_id);
create unique index if not exists swapstay_club_category_map_one_primary_idx
  on public.swapstay_club_category_map (club_id) where is_primary;
alter table public.swapstay_club_categories enable row level security;
alter table public.swapstay_club_category_map enable row level security;
drop policy if exists swapstay_club_categories_public_read on public.swapstay_club_categories;
create policy swapstay_club_categories_public_read
  on public.swapstay_club_categories for select to anon, authenticated
  using (is_active = true);
drop policy if exists swapstay_club_category_map_public_read on public.swapstay_club_category_map;
create policy swapstay_club_category_map_public_read
  on public.swapstay_club_category_map for select to anon, authenticated
  using (
    exists (select 1 from public.swapstay_clubs c where c.id = club_id and c.is_active = true)
    and exists (select 1 from public.swapstay_club_categories cat where cat.id = category_id and cat.is_active = true)
  );
revoke all on table public.swapstay_club_categories, public.swapstay_club_category_map from public, anon, authenticated;
grant select on table public.swapstay_club_categories, public.swapstay_club_category_map to anon, authenticated;
grant all on table public.swapstay_club_categories, public.swapstay_club_category_map to service_role;

insert into public.swapstay_club_categories (slug,family,name,description,icon,sort_order) values
('praia-e-sol','destination_style','Praia e Sol','Praias, ilhas, mar, piscinas naturais e dias ao ar livre.','🏖️',10),
('serra-e-frio','destination_style','Serra e Frio','Montanhas, neve, chalés, lareiras e destinos de clima frio.','🏔️',20),
('natureza-e-aventura','destination_style','Natureza e Aventura','Trilhas, cachoeiras, parques naturais, ecoturismo e aventura.','🌿',30),
('cultura-e-cidades','destination_style','Cultura e Cidades','Centros históricos, arquitetura, museus, arte e vida urbana.','🏙️',40),
('familia-com-criancas','company_moment','Família com Crianças','Viagens com crianças, atividades para todas as idades e conforto familiar.','👨‍👩‍👧‍👦',50),
('viagem-a-dois','company_moment','Viagem a Dois','Escapadas românticas, celebrações e experiências para compartilhar.','💑',60),
('viajando-sozinho-solo','company_moment','Viajando Sozinho (Solo)','Liberdade, autonomia, novas amizades e roteiros solo.','🧭',70),
('turma-de-amigos','company_moment','Turma de Amigos','Viagens em grupo, encontros, diversão e experiências coletivas.','🧑‍🤝‍🧑',80),
('terceira-idade-ativa','company_moment','Terceira Idade Ativa','Viagens tranquilas ou cheias de atividade, com conforto e boa companhia.','🌅',90),
('viagem-com-pets','company_moment','Viagem com Pets','Hospedagens pet-friendly, passeios e dicas para viajar com animais.','🐾',100),
('luxo-e-all-inclusive','budget_profile','Luxo e All-Inclusive','Resorts premium, serviço completo, conforto e experiências especiais.','✨',110),
('luxo-acessivel','budget_profile','Luxo Acessível','Boas experiências, conforto e qualidade com escolhas inteligentes.','💎',120),
('viagem-economica','budget_profile','Viagem Econômica','Economia inteligente, alertas, planejamento e ótimo custo-benefício.','💰',130),
('trabalho-remoto-nomades','budget_profile','Trabalho Remoto (Nômades)','Destinos com boa estrutura para trabalhar e viver em movimento.','💻',140),
('boa-mesa-e-vinhos','experiences','Boa Mesa e Vinhos','Gastronomia local, mercados, cafés, restaurantes e experiências à mesa.','🍷',150),
('viagens-de-carro-road-trips','experiences','Viagens de Carro (Road Trips)','Roteiros de carro, estradas cênicas, paradas e viagens flexíveis.','🚗',160),
('esportes-e-bem-estar','experiences','Esportes e Bem-Estar','Esportes, caminhadas, spas, retiros e atividades ao ar livre.','🧘',170),
('feriados-e-curtas-temporadas','experiences','Feriados e Curtas Temporadas','Fins de semana, feriados prolongados e viagens rápidas.','🗓️',180),
('donos-de-cotas-e-multipropriedade','swapstay_ecosystem','Donos de Cotas e Multipropriedade','Cotistas que compartilham experiências, semanas, resorts e possibilidades de troca.','🔑',190),
('troca-de-experiencias-duvidas-ajuda','swapstay_ecosystem','Troca de Experiências (Dúvidas e Ajuda)','Dicas práticas, dúvidas, aprendizados e apoio entre viajantes e anfitriões.','🤝',200)
on conflict (slug) do update set
  family=excluded.family, name=excluded.name, description=excluded.description,
  icon=excluded.icon, sort_order=excluded.sort_order, is_active=true, updated_at=now();

insert into public.swapstay_club_category_map (club_id,category_id,is_primary)
select c.id, cat.id, m.is_primary
from (values
  ('alma-praiana','praia-e-sol',true),
  ('alma-praiana','natureza-e-aventura',false),
  ('alma-praiana','viagem-a-dois',false),
  ('frio-montanha','serra-e-frio',true),
  ('frio-montanha','natureza-e-aventura',false),
  ('frio-montanha','viagens-de-carro-road-trips',false),
  ('viajar-em-familia','familia-com-criancas',true),
  ('viajar-em-familia','feriados-e-curtas-temporadas',false),
  ('viajar-em-familia','praia-e-sol',false),
  ('universo-multipropriedade','donos-de-cotas-e-multipropriedade',true),
  ('universo-multipropriedade','troca-de-experiencias-duvidas-ajuda',false),
  ('universo-multipropriedade','luxo-acessivel',false),
  ('viajar-bem-gastando-menos','viagem-economica',true),
  ('viajar-bem-gastando-menos','viagens-de-carro-road-trips',false),
  ('viajar-bem-gastando-menos','feriados-e-curtas-temporadas',false),
  ('sabores-do-mundo','boa-mesa-e-vinhos',true),
  ('sabores-do-mundo','cultura-e-cidades',false),
  ('sabores-do-mundo','viagem-a-dois',false)
) as m(club_slug,category_slug,is_primary)
join public.swapstay_clubs c on c.slug=m.club_slug
join public.swapstay_club_categories cat on cat.slug=m.category_slug
on conflict (club_id,category_id) do update set is_primary=excluded.is_primary;
