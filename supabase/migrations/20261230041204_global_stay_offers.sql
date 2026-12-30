-- Preserve legacy listings / weeks. Conventional stays are directly negotiated with a host.
create table public.stay_categories(
 code text primary key check(code ~ '^[a-z_]{2,32}$'),
 pt text not null,en text not null,es text not null,sort_order int not null,
 minimum_nights integer not null default 1 check(minimum_nights between 1 and 365)
);
alter table public.stay_categories enable row level security;
revoke all on public.stay_categories from public,anon,authenticated;
grant select on public.stay_categories to anon,authenticated;
create policy read_stay_categories on public.stay_categories for select to anon,authenticated using(true);
insert into public.stay_categories values
('apartment', 'Apartamento', 'Apartment', 'Apartamento', 0, 1),
('house', 'Casa', 'House', 'Casa', 1, 1),
('room', 'Quarto', 'Room', 'Habitación', 2, 1),
('cabin', 'Cabana', 'Cabin', 'Cabaña', 3, 1),
('hotel', 'Hotel', 'Hotel', 'Hotel', 4, 1),
('inn', 'Pousada', 'Inn', 'Posada', 5, 1),
('hostel', 'Hostel', 'Hostel', 'Hostal', 6, 1),
('chalet', 'Chalé', 'Chalet', 'Chalet', 7, 1),
('multiproperty', 'Multipropriedade', 'Timeshare', 'Multipropiedad', 8, 7),
('resort', 'Resort', 'Resort', 'Resort', 9, 1),
('all_inclusive', 'Resort all-inclusive', 'All-inclusive resort', 'Resort todo incluido', 10, 1),
('boutique', 'Hotel boutique', 'Boutique hotel', 'Hotel boutique', 11, 1),
('aparthotel', 'Apart-hotel', 'Aparthotel', 'Apartahotel', 12, 1),
('holiday', 'Casa de temporada', 'Vacation home', 'Casa de vacaciones', 13, 1),
('beach', 'Casa de praia', 'Beach house', 'Casa de playa', 14, 1),
('country', 'Casa de campo', 'Country house', 'Casa de campo', 15, 1),
('penthouse', 'Cobertura', 'Penthouse', 'Ático', 16, 1),
('studio', 'Studio', 'Studio', 'Estudio', 17, 1),
('loft', 'Loft', 'Loft', 'Loft', 18, 1),
('flat', 'Flat', 'Serviced apartment', 'Apartamento con servicios', 19, 1),
('villa', 'Vila', 'Villa', 'Villa', 20, 1),
('luxury', 'Casa de luxo', 'Luxury home', 'Casa de lujo', 21, 1),
('mansion', 'Mansão', 'Mansion', 'Mansión', 22, 1),
('farm', 'Fazenda', 'Farm stay', 'Granja', 23, 1),
('ranch', 'Sítio ou chácara', 'Country estate', 'Finca', 24, 1),
('rural', 'Hospedagem rural', 'Rural stay', 'Alojamiento rural', 25, 1),
('guesthouse', 'Casa de hóspedes', 'Guest house', 'Casa de huéspedes', 26, 1),
('pension', 'Pensão', 'Pension', 'Pensión', 27, 1),
('bnb', 'Bed and breakfast', 'Bed and breakfast', 'Bed and breakfast', 28, 1),
('lodge', 'Albergue', 'Lodge', 'Albergue', 29, 1),
('residence', 'Residência turística', 'Tourist residence', 'Residencia turística', 30, 1),
('motel', 'Motel', 'Motel', 'Motel', 31, 1),
('bungalow', 'Bangalô', 'Bungalow', 'Bungaló', 32, 1),
('treehouse', 'Casa na árvore', 'Tree house', 'Casa en el árbol', 33, 1),
('tiny', 'Microcasa', 'Tiny house', 'Minicasa', 34, 1),
('dome', 'Domo', 'Dome', 'Domo', 35, 1),
('glamping', 'Glamping', 'Glamping', 'Glamping', 36, 1),
('camping', 'Camping', 'Campsite', 'Camping', 37, 1),
('eco', 'Pousada ecológica', 'Eco-lodge', 'Alojamiento ecológico', 38, 1),
('floating', 'Casa flutuante', 'Floating home', 'Casa flotante', 39, 1),
('boat', 'Barco com hospedagem', 'Boat stay', 'Barco con alojamiento', 40, 1),
('rv', 'Motorhome', 'Motorhome', 'Autocaravana', 41, 1),
('trailer', 'Trailer', 'Camper trailer', 'Caravana', 42, 1),
('container', 'Contêiner adaptado', 'Container home', 'Casa contenedor', 43, 1),
('historical', 'Hospedagem histórica', 'Historic stay', 'Alojamiento histórico', 44, 1),
('castle', 'Castelo', 'Castle', 'Castillo', 45, 1),
('ryokan', 'Ryokan', 'Ryokan', 'Ryokan', 46, 1),
('riad', 'Riad', 'Riad', 'Riad', 47, 1),
('yurt', 'Iurta', 'Yurt', 'Yurta', 48, 1),
('capsule', 'Hotel cápsula', 'Capsule hotel', 'Hotel cápsula', 49, 1),
('other', 'Outra hospedagem', 'Other accommodation', 'Otro alojamiento', 50, 1);

alter table public.host_properties
 drop constraint host_properties_property_type_check,
 add constraint stay_type_fk foreign key(property_type) references public.stay_categories(code),
 add column offer_mode text check(offer_mode in ('rental','exchange','both')),
 add column space_kind text check(space_kind in ('entire','private','shared','suite','dorm')),
 add column available_from date,add column available_to date,
 add column nightly_rate numeric(12,2),add column rate_currency text,
 add column guests int, add column min_nights int,
 add column amenities text[] not null default '{}',
 add column authorized_at timestamptz,
 add constraint valid_stay_terms check (offer_mode is null or (
  space_kind is not null and available_from is not null and available_to is not null
  and guests is not null and guests between 1 and 100 and min_nights is not null
  and min_nights between 1 and 365 and available_to-available_from >= min_nights
  and length(trim(city))>0 and length(trim(country))>0
  and authorized_at is not null and cardinality(photo_urls) between 1 and 12
  and coalesce(length(description),0)<=1500 and cardinality(amenities)<=16
  and ((offer_mode='exchange' and nightly_rate is null and rate_currency is null)
    or (offer_mode in ('rental','both') and nightly_rate is not null and nightly_rate>0 and nightly_rate<'Infinity'::numeric
      and rate_currency is not null and rate_currency in ('BRL','USD','EUR','GBP','CAD','ARS','MXN','JPY')))
 ));
create or replace function public.validate_stay_offer()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='UPDATE' and old.offer_mode is not null and new.offer_mode is null then
  raise exception 'offer_mode_required';
 end if;
 if new.offer_mode is not null then
  if new.min_nights < (select minimum_nights from public.stay_categories where code=new.property_type) then
   raise exception 'minimum_nights_required';
  end if;
  if exists(select 1 from unnest(new.photo_urls) as photo(url)
   where url is null or not starts_with(url,'https://zefkspyjhpdcsqtyobck.supabase.co/storage/v1/object/public/listing-images/'||new.owner_id::text||'/')
   or url ~ '(%|[?]|#|[.][.]|[[:space:]])') then raise exception 'invalid_owner_photo';end if;
  if tg_op='INSERT' or old.authorized_at is null then new.authorized_at=now();else new.authorized_at=old.authorized_at;end if;
 end if;
 return new;
end;$$;
revoke execute on function public.validate_stay_offer() from public,anon,authenticated;
create trigger validate_stay_offer before insert or update on public.host_properties for each row execute function public.validate_stay_offer();
create index host_stays_type_idx on public.host_properties(property_type,available_to) where publication_status='published';
-- Display only city/region. Existing private addresses stay in storage, out of the public projection.
revoke select on public.host_properties from public,anon,authenticated;
grant select (id,owner_id,property_type,title,description,city,state,country,photo_urls,resort_id,publication_status,created_at,updated_at,offer_mode,space_kind,available_from,available_to,nightly_rate,rate_currency,guests,min_nights,amenities) on public.host_properties to anon,authenticated;
