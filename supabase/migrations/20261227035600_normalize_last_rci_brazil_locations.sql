update public.resorts
set city=case
 when lower(city)='cidade de barretos, brazil' then 'Barretos'
 when lower(city)='foz de iguacu, brazil' then 'Foz do Iguaçu'
 when lower(city)='guarapari, espiritu santo brazil' then 'Guarapari'
 else city end,
state=case
 when lower(city)='cidade de barretos, brazil' then 'SP'
 when lower(city)='foz de iguacu, brazil' then 'PR'
 when lower(city)='guarapari, espiritu santo brazil' then 'ES'
 else state end
where country='BR' and is_catalog=true and state is null
and lower(city) in ('cidade de barretos, brazil','foz de iguacu, brazil','guarapari, espiritu santo brazil');