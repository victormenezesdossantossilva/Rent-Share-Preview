-- Create a custom travel group and its owner membership in one transaction.
-- SECURITY INVOKER preserves the existing RLS policies on both tables.
create or replace function public.create_swapstay_custom_group(
  p_name text,
  p_description text default '',
  p_emoji text default '✈️',
  p_visibility text default 'public',
  p_join_policy text default 'open'
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_group_id uuid;
begin
  if v_user_id is null then
    raise exception 'É necessário entrar na sua conta para criar um grupo.'
      using errcode = '42501';
  end if;

  insert into public.swapstay_custom_groups
    (creator_id, name, description, emoji, visibility, join_policy)
  values
    (v_user_id, btrim(p_name), coalesce(p_description, ''), coalesce(nullif(p_emoji, ''), '✈️'),
     coalesce(nullif(p_visibility, ''), 'public'), coalesce(nullif(p_join_policy, ''), 'open'))
  returning id into v_group_id;

  insert into public.swapstay_custom_group_members
    (group_id, user_id, role, status)
  values
    (v_group_id, v_user_id, 'owner', 'active');

  return v_group_id;
end;
$$;

revoke all on function public.create_swapstay_custom_group(text, text, text, text, text) from public, anon;
grant execute on function public.create_swapstay_custom_group(text, text, text, text, text) to authenticated;

comment on function public.create_swapstay_custom_group(text, text, text, text, text)
is 'Atomically creates a custom group and its authenticated creator owner membership under RLS.';