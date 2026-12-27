
create or replace function app_private.register_my_cpf_impl(p_cpf text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cpf text := regexp_replace(coalesce(p_cpf,''),'[^0-9]','','g');
  v_key text;
  v_fingerprint text;
begin
  if v_uid is null then raise exception 'authentication_required' using errcode='28000'; end if;
  if not app_private.is_valid_cpf(v_cpf) then raise exception 'cpf_invalid' using errcode='22023'; end if;
  select decrypted_secret into v_key
  from vault.decrypted_secrets where name='swapstay_cpf_hmac_key' limit 1;
  if v_key is null then raise exception 'cpf_service_unavailable'; end if;
  v_fingerprint := encode(extensions.hmac(v_cpf, v_key, 'sha256'),'hex');
  insert into app_private.user_identity(user_id,cpf_fingerprint)
  values(v_uid,v_fingerprint);
  return true;
exception
  when unique_violation then raise exception 'cpf_already_registered' using errcode='23505';
end;
$$;
