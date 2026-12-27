-- Snapshot of the official Interval International Brazil resort directory
-- consulted on 2026-12-27. Listing does not imply current exchange availability.
with input(resort_code,name,city,state,source_url,note) as (
 values
 ('FAZ','Fazenda Fiore Resort','Paripueira','AL','https://www.intervalworld.com/web/cs?a=1502&areaCode=887&areaName=Brazil%2C+Alagoas',null),
 ('WFR','Residence Waterfront I and II','Maceió','AL','https://www.intervalworld.com/web/cs?a=1502&areaCode=887&areaName=Brazil%2C+Alagoas',null),
 ('WFT','Residence Waterfront I and II','Maceió','AL','https://www.intervalworld.com/web/cs?a=1502&areaCode=887&areaName=Brazil%2C+Alagoas',null),
 ('PZH','Bahia Plaza Hotel','Camaçari','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('EIP','Encantos de Itaperapuã','Porto Seguro','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('TMP','HTL Terra Mar Barra Grande','Barra Grande','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('IBP','Iberostar Selection Praia do Forte','Mata de São João','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('IBA','Iberostate Subcondominio Residencial Sul','Mata de São João','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('INH','Ilhéus North Hotel','Ilhéus','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('ITA','Itacaré Village','Itacaré','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('MKR','Makaira Resort','Canavieiras','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('CZG','My Door - Casa Ilha dos Pássaros','Mata de São João','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('CZF','My Door - Casa Tulum','Mata de São João','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('BTI','Residencial Barra Trip','Maraú','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('SJJ','Sotero Hotel','Salvador','BA','https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil',null),
 ('PED','Porto D''Aldeia','Fortaleza','CE','https://www.intervalworld.com/web/cs?a=1502&areaCode=937&areaName=Brazil%2C+Ceara',null),
 ('AMK','Alta Vista Thermas Resort','Caldas Novas','GO','https://www.intervalworld.com/web/cs?a=1502&areaCode=914&areaName=Brazil%2C+Goias',null),
 ('AMW','Atrium Thermas Residence','Caldas Novas','GO','https://www.intervalworld.com/web/cs?a=1502&areaCode=914&areaName=Brazil%2C+Goias',null),
 ('LJR','Best Western Suites Le Jardin','Caldas Novas','GO','https://www.intervalworld.com/web/cs?a=1502&areaCode=914&areaName=Brazil%2C+Goias',null),
 ('END','Encontro das Águas Thermas Resort','Caldas Novas','GO','https://www.intervalworld.com/web/cs?a=1502&areaCode=914&areaName=Brazil%2C+Goias',null),
 ('ESF','Essence Thermas Resort','Caldas Novas','GO','https://www.intervalworld.com/web/cs?a=1502&areaCode=914&areaName=Brazil%2C+Goias',null),
 ('ANE','Marina Flat e Náutica','Caldas Novas','GO','https://www.intervalworld.com/web/cs?a=1502&areaCode=914&areaName=Brazil%2C+Goias',null),
 ('GRZ','Gran Solare Lençóis Resort','Barreirinhas','MA','https://www.intervalworld.com/web/cs?a=1502&areaCode=886&areaName=Brazil%2C+Maranhao',null),
 ('CKE','Canastra Resort','Cássia','MG','https://www.intervalworld.com/web/cs?a=1502&areaCode=915&areaName=Brazil%2C+Minas+Gerais',null),
 ('INF','Infinity at the Sea','João Pessoa','PB','https://www.intervalworld.com/web/cs?a=1502&areaCode=913&areaName=Brazil%2C+Paraiba',null),
 ('PER','Capivari Ecoresort','Campina Grande do Sul','PR','https://www.intervalworld.com/web/cs?a=1502&areaCode=916&areaName=Brazil%2C+Parana',null),
 ('HLN','Hotel Lancaster','Curitiba','PR','https://www.intervalworld.com/web/cs?a=1502&areaCode=916&areaName=Brazil%2C+Parana',null),
 ('LUZ','Luz Hotel','Foz do Iguaçu','PR','https://www.intervalworld.com/web/cs?a=1502&areaCode=916&areaName=Brazil%2C+Parana',null),
 ('MOJ','Morros dos Anjos Águas Quentes Resort','Bandeirantes','PR','https://www.intervalworld.com/web/cs?a=1502&areaCode=916&areaName=Brazil%2C+Parana',null),
 ('PRA','ATAPU - Praia das Caravelas','Búzios','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('AGF','Angra Beach Hotel','Angra dos Reis','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('BRP','Barra Palace','Rio de Janeiro','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro','Diretório identifica localização na Barra da Tijuca.'),
 ('CFX','Castelo de Itaipava','Petrópolis','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('CUP','Condominio Porto Prime','Angra dos Reis','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('HBQ','Hotel do Bosque Complexo Reserva do Mar','Angra dos Reis','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('LIA','Livyd Angra dos Reis Complexo Reserva do Mar','Angra dos Reis','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('MEQ','Mediterrane Hotel','Arraial do Cabo','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('PBF','Plaza Barra First','Rio de Janeiro','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('BOQ','Pousada Bomtempo I','Petrópolis','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('BOW','Pousada Bomtempo II','Petrópolis','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('PPD','Pousada do Portal','Paraty','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('SBZ','Serena Boutique Resort','Búzios','RJ','https://www.intervalworld.com/web/cs?a=1502&areaCode=911&areaName=Brazil%2C+Rio+De+Janeiro',null),
 ('AFB','Araça Flat Beira Mar by IMG','Natal','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('EFH','Elegance Hotel Beira Mar by IMG','Natal','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('GDB','Golden Dunes Beach & Lagoon by IMG','Extremoz','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('KHB','King''s Hotel Beira Mar by IMG','Natal','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('MFH','Marsallis Flat Ponta Negra by IMG','Natal','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('PDW','Paraiso das Dunas','Natal','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('RGD','Rio das Garças Eco Resort','São José do Mipibu','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('SMJ','Sonhos do Mar Eco-Village by IMG','Nísia Floresta','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('TPF','Terrazzo Ponta Negra by IMG','Natal','RN','https://www.intervalworld.com/web/cs?a=1502&areaCode=907&areaName=Brazil%2C+Rio+Grande+do+Norte',null),
 ('FHO','Flame Hotels Canela','Canela','RS','https://www.intervalworld.com/web/cs?a=1502&areaCode=888&areaName=Brazil%2C+Rio+Grande+do+Sul',null),
 ('HPF','Mercosul Palace','Jaguarão','RS','https://www.intervalworld.com/web/cs?a=1502&areaCode=888&areaName=Brazil%2C+Rio+Grande+do+Sul','Diretório oficial indica em construção ou reforma.'),
 ('PZS','Plaza São Rafael Hotel','Porto Alegre','RS','https://www.intervalworld.com/web/cs?a=1502&areaCode=888&areaName=Brazil%2C+Rio+Grande+do+Sul',null),
 ('RPD','Pousada do Serrano','Gramado','RS','https://www.intervalworld.com/web/cs?a=1502&areaCode=888&areaName=Brazil%2C+Rio+Grande+do+Sul',null),
 ('TED','Tedesco Ecopark','São Francisco de Paula','RS','https://www.intervalworld.com/web/cs?a=1502&areaCode=888&areaName=Brazil%2C+Rio+Grande+do+Sul',null),
 ('DOU','Residencial Vale Dourado','Gramado','RS','https://www.intervalworld.com/web/cs?a=1503&resortCode=DOU','Página oficial individual indica atividade de intercâmbio limitada.'),
 ('BTG','Blumenau Tower Hotel','Blumenau','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('CGJ','Complexo Hilton Garden Inn','Itapema','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('CUO','Condado de Urubici','Urubici','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('CUL','Costa Sul Beach Hotel','Balneário Camboriú','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('HOD','Holidays Weber Multipropriedades - Serra do Rio do Rastro','Bom Jardim da Serra','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('INI','Infinity Tower Flat','Itapema','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('PHR','Paradise Resort','Bombinhas','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('PZB','Plaza Blumenau Hotel','Blumenau','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('PZC','Plaza Caldas da Imperatriz Resort & Spa','Santo Amaro da Imperatriz','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('REI','Residencial Itapema Vacation Club','Itapema','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('SEJ','Slaviero Essential Ingleses Convention','Florianópolis','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('SFY','Surfland Garopaba Brasil','Garopaba','SC','https://www.intervalworld.com/web/cs?a=1502&areaCode=917&areaName=Brazil%2C+Santa+Catarina',null),
 ('CZE','My Door - Casa Riviera Noronha','Bertioga','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=889&areaName=Brazil%2C+Sao+Paulo+State%2C+Coast',null),
 ('RSJ','Residencial Sajo Vacation Club','Caraguatatuba','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=889&areaName=Brazil%2C+Sao+Paulo+State%2C+Coast',null),
 ('AAJ','Augusta Jardins','São Paulo','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=884&areaName=Brazil%2C+Sao+Paulo+State%2C+Inland',null),
 ('BWI','Beach World Park Hotel','São José do Rio Preto','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=884&areaName=Brazil%2C+Sao+Paulo+State%2C+Inland',null),
 ('HBB','Braston Augusta','São Paulo','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=884&areaName=Brazil%2C+Sao+Paulo+State%2C+Inland',null),
 ('LUG','Condominio Lugano Araucária','Campos do Jordão','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=884&areaName=Brazil%2C+Sao+Paulo+State%2C+Inland',null),
 ('CWI','Plaza Inn Week Inn','Campos do Jordão','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=884&areaName=Brazil%2C+Sao+Paulo+State%2C+Inland',null),
 ('THW','Thermas Hot World','Águas de Lindóia','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=884&areaName=Brazil%2C+Sao+Paulo+State%2C+Inland',null),
 ('TDE','Thermas da Mata','Cotia','SP','https://www.intervalworld.com/web/cs?a=1502&areaCode=884&areaName=Brazil%2C+Sao+Paulo+State%2C+Inland',null),
 ('FIS','Five Senses Resort Palmas','Palmas','TO','https://www.intervalworld.com/web/cs?a=1502&areaCode=936&areaName=Brazil%2C+Tocantins',null)
),
existing_affiliation as (
 select resort_code,resort_id from public.resort_exchange_affiliations where network='Interval International'
),
missing as (
 select distinct on(lower(btrim(i.name)),coalesce(i.state,'')) i.name,i.city,i.state,i.source_url
 from input i
 left join existing_affiliation e on e.resort_code=i.resort_code
 left join public.resorts r on lower(btrim(r.name))=lower(btrim(i.name)) and coalesce(r.state,'')=coalesce(i.state,'')
 where e.resort_id is null and r.id is null
 order by lower(btrim(i.name)),coalesce(i.state,''),i.name
),
new_resorts as (
 insert into public.resorts(name,city,state,country,model,operational_status,source_url,is_catalog)
 select name,city,state,'BR','Não informado',
  case when name='Mercosul Palace' then 'Em construção / reforma' else 'Não verificado' end,
  source_url,true from missing returning id,name,city,state
),
resort_map as (
 select i.resort_code,coalesce(e.resort_id,r.id,n.id) resort_id,i.source_url,i.note
 from input i
 left join existing_affiliation e on e.resort_code=i.resort_code
 left join public.resorts r on lower(btrim(r.name))=lower(btrim(i.name)) and coalesce(r.state,'')=coalesce(i.state,'')
 left join new_resorts n on lower(btrim(n.name))=lower(btrim(i.name)) and coalesce(n.state,'')=coalesce(i.state,'')
)
insert into public.resort_exchange_affiliations(resort_id,network,resort_code,affiliation_status,source_url,verified_at,notes)
select resort_id,'Interval International',resort_code,'listed',source_url,now(),
 coalesce(note,'Listagem consultada no diretório oficial da Interval International em 27/12/2026; disponibilidade não verificada.')
from resort_map where resort_id is not null
on conflict(resort_id,network,resort_code) do update
set affiliation_status='listed',source_url=excluded.source_url,verified_at=excluded.verified_at,notes=excluded.notes;
