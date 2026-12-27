update public.resorts
set state=case lower(city)
 when 'gramado' then 'RS' when 'caldas novas' then 'GO' when 'maceio' then 'AL' when 'olimpia' then 'SP'
 when 'recife' then 'PE' when 'porto de galinhas' then 'PE' when 'rio de janeiro' then 'RJ' when 'sauipe' then 'BA'
 when 'barra do pirai' then 'RJ' when 'florianopolis' then 'SC' when 'florianópolis., sc brazil' then 'SC'
 when 'foz de iguacu' then 'PR' when 'nova vicosa' then 'BA' when 'riberao claro' then 'PR' when 'rio quente' then 'GO'
 when 'salinopolis' then 'PA' when 'salvador' then 'BA' when 'tamandare' then 'PE' when 'alagoas' then 'AL'
 when 'alvares machado' then 'SP' when 'angra dos reis' then 'RJ' when 'aquiraz' then 'CE' when 'aracaju' then 'SE'
 when 'araxa' then 'MG' when 'balneario camboriu' then 'SC' when 'bombinhas' then 'SC' when 'buzios' then 'RJ'
 when 'caete' then 'MG' when 'camanducaia' then 'MG' when 'campos de jordao' then 'SP' when 'campos do jordao' then 'SP'
 when 'carima, foz do iguacu' then 'PR' when 'cidade de barretos' then 'SP' when 'conde, paraíba' then 'PB'
 when 'corumba' then 'MS' when 'fortaleza' then 'CE' when 'guarapari, espiritu santo' then 'ES' when 'guaruja' then 'SP'
 when 'ilheus' then 'BA' when 'ipojuca' then 'PE' when 'iretama' then 'PR' when 'itaipulandia' then 'PR'
 when 'luis correia' then 'PI' when 'manaus' then 'AM' when 'mata de sao joao' then 'BA'
 when 'nossa senhora do socorro' then 'SE' when 'pocos de caldas' then 'MG' when 'porto seguro' then 'BA'
 when 'santa clara d´oeste' then 'SP' when 'santa cruz cabralia' then 'BA' when 'sao paulo' then 'SP'
 when 'teresopolis' then 'RJ' when 'tibau do sul' then 'RN' when 'ubatuba' then 'SP' else state end,
 city=case lower(city)
 when 'florianópolis., sc brazil' then 'Florianópolis' when 'conde, paraíba' then 'Conde'
 when 'guarapari, espiritu santo' then 'Guarapari' when 'carima, foz do iguacu' then 'Foz do Iguaçu'
 when 'cidade de barretos' then 'Barretos' when 'campos de jordao' then 'Campos do Jordão'
 when 'foz de iguacu' then 'Foz do Iguaçu' else city end
where country='BR' and is_catalog=true and state is null
  and lower(city) in (
   'gramado','caldas novas','maceio','olimpia','recife','porto de galinhas','rio de janeiro','sauipe','barra do pirai',
   'florianopolis','florianópolis., sc brazil','foz de iguacu','nova vicosa','riberao claro','rio quente','salinopolis',
   'salvador','tamandare','alagoas','alvares machado','angra dos reis','aquiraz','aracaju','araxa','balneario camboriu',
   'bombinhas','buzios','caete','camanducaia','campos de jordao','campos do jordao','carima, foz do iguacu',
   'cidade de barretos','conde, paraíba','corumba','fortaleza','guarapari, espiritu santo','guaruja','ilheus','ipojuca',
   'iretama','itaipulandia','luis correia','manaus','mata de sao joao','nossa senhora do socorro','pocos de caldas',
   'porto seguro','santa clara d´oeste','santa cruz cabralia','sao paulo','teresopolis','tibau do sul','ubatuba'
  );