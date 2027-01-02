begin;
insert into public.stay_categories(code,pt,en,es,sort_order) values
('kitnet','Kitnet','Efficiency apartment','Monoambiente',51),
('private_room','Quarto privativo','Private room','Habitación privada',52),
('shared_room','Quarto compartilhado','Shared room','Habitación compartida',53),
('small_farm','Chácara','Small farm','Chacra',54);
update public.stay_categories set pt=case code when 'ranch' then 'Sítio' when 'villa' then 'Villa' when 'other' then 'Outros' end
where code in ('ranch','villa','other');
update public.stay_categories set sort_order=case code when 'multiproperty' then -1 else 999 end where code in ('multiproperty','other');
commit;
