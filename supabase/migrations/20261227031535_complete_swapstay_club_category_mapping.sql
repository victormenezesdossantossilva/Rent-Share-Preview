-- Complete the 20-category taxonomy by linking every active category
-- to one or more of the six existing Clubs. Existing IDs and memberships remain unchanged.
insert into public.swapstay_club_category_map (club_id, category_id, is_primary)
select c.id, cat.id, false
from (values
 ('viajando-sozinho-solo','sabores-do-mundo'),
 ('viajando-sozinho-solo','frio-montanha'),
 ('turma-de-amigos','alma-praiana'),
 ('turma-de-amigos','frio-montanha'),
 ('turma-de-amigos','sabores-do-mundo'),
 ('terceira-idade-ativa','frio-montanha'),
 ('terceira-idade-ativa','viajar-em-familia'),
 ('viagem-com-pets','alma-praiana'),
 ('viagem-com-pets','viajar-em-familia'),
 ('luxo-e-all-inclusive','alma-praiana'),
 ('luxo-e-all-inclusive','universo-multipropriedade'),
 ('trabalho-remoto-nomades','viajar-bem-gastando-menos'),
 ('trabalho-remoto-nomades','sabores-do-mundo'),
 ('esportes-e-bem-estar','frio-montanha'),
 ('esportes-e-bem-estar','alma-praiana')
) as mapping(category_slug,club_slug)
join public.swapstay_club_categories cat
  on cat.slug=mapping.category_slug and cat.is_active=true
join public.swapstay_clubs c
  on c.slug=mapping.club_slug and c.is_active=true
on conflict (club_id,category_id) do nothing;
