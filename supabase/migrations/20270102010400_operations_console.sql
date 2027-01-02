begin;
-- An existing administrator and an active session are both required.
create function public.release_console(p_feature text default null,p_expected boolean default null,p_enabled boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if not exists(select from public.luma_crm_admins a join auth.sessions s on s.user_id=a.user_id
    join auth.users u on u.id=a.user_id where a.user_id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
    and (s.not_after is null or s.not_after>now()) and (u.banned_until is null or u.banned_until<=now()))
 then raise exception 'admin_required' using errcode='42501'; end if;
 if p_feature is not null then
  if auth.jwt()->>'aal' is distinct from 'aal2' then raise exception 'second_factor_required' using errcode='42501'; end if;
  if p_feature in ('exchanges','rentals') and p_enabled and not exists(select from app_private.market_terms where active and published_at<=now())
  then raise exception 'market_terms_required'; end if;
  update app_private.release_controls set enabled=p_enabled where feature=p_feature and enabled=p_expected;
  if not found then raise exception 'refresh_required'; end if;
 end if;
 select jsonb_build_object('flags',(select jsonb_object_agg(feature,enabled) from app_private.release_controls),
    'history',(select coalesce(jsonb_agg(h order by h.id desc),'[]') from
       (select id,feature,enabled,changed_at from app_private.release_history order by id desc limit 10) h))
 into result;
 return result;
end $$;
revoke all on function public.release_console(text,boolean,boolean) from public,anon;
grant execute on function public.release_console(text,boolean,boolean) to authenticated;
commit;
