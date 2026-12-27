create or replace function app_private.is_valid_cpf(p_cpf text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := regexp_replace(coalesce(p_cpf,''),'[^0-9]','','g');
  i integer;
  total integer;
  digit integer;
begin
  if length(v) <> 11 or v = repeat(substr(v,1,1),11) then
    return false;
  end if;

  total := 0;
  for i in 1..9 loop
    total := total + substring(v from i for 1)::integer * (11-i);
  end loop;
  digit := (total * 10) % 11;
  if digit = 10 then digit := 0; end if;
  if digit <> substring(v from 10 for 1)::integer then return false; end if;

  total := 0;
  for i in 1..10 loop
    total := total + substring(v from i for 1)::integer * (12-i);
  end loop;
  digit := (total * 10) % 11;
  if digit = 10 then digit := 0; end if;
  return digit = substring(v from 11 for 1)::integer;
end;
$$;