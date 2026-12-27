-- Use a clear Brazilian Portuguese label in the Club discovery chips.
update public.swapstay_club_categories
set name='Viagens de Carro',
    description='Roteiros de carro, estradas cênicas, paradas e viagens flexíveis (road trips).',
    updated_at=now()
where slug='viagens-de-carro-road-trips';
