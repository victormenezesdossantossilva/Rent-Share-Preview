
create or replace function app_private.swapstay_luma_invite_batch(p_limit integer default 500)
returns jsonb
language plpgsql
security invoker
set search_path = public, app_private, pg_temp
as $function$
declare v_sent integer := 0;
begin
  perform pg_advisory_xact_lock(hashtext('swapstay-luma-in-app-invites'));
  with candidates as (
    select p.id as user_id,
      coalesce(nullif(split_part(p.full_name,' ',1),''),'viajante') as first_name,
      coalesce(cr.auto_segment,'explorer') as segment,
      coalesce(np.timezone,cp.timezone,'America/Fortaleza') as tz,
      coalesce(np.quiet_hours_enabled,true) as quiet_enabled,
      coalesce(np.quiet_start,'22:00'::time) as notification_quiet_start,
      coalesce(np.quiet_end,'08:00'::time) as notification_quiet_end,
      coalesce(nullif(cp.quiet_hours->>'start','')::time,'20:00'::time) as contact_quiet_start,
      coalesce(nullif(cp.quiet_hours->>'end','')::time,'08:00'::time) as contact_quiet_end,
      coalesce(np.max_daily_alerts,5) as max_daily_alerts,
      timezone(coalesce(np.timezone,cp.timezone,'America/Fortaleza'),now())::time as local_time,
      (date_trunc('day',timezone(coalesce(np.timezone,cp.timezone,'America/Fortaleza'),now())) at time zone coalesce(np.timezone,cp.timezone,'America/Fortaleza')) as local_day_start,
      coalesce(daily.total,0) as daily_count
    from public.profiles p
    join public.luma_contact_preferences cp on cp.user_id=p.id
    join public.notification_preferences np on np.user_id=p.id
    left join public.luma_crm_records cr on cr.user_id=p.id
    left join lateral (
      select count(*)::integer as total
      from public.notifications n
      where n.user_id=p.id
        and n.created_at >= (date_trunc('day',timezone(coalesce(np.timezone,cp.timezone,'America/Fortaleza'),now())) at time zone coalesce(np.timezone,cp.timezone,'America/Fortaleza'))
    ) daily on true
    where cp.marketing_opt_in=true
      and cp.do_not_contact=false
      and cp.allowed_channels @> '["in_app"]'::jsonb
      and np.in_app_enabled=true
      and coalesce(daily.total,0)<coalesce(np.max_daily_alerts,5)
      and not exists (
        select 1 from public.notifications n
        where n.user_id=p.id and n.type='luma_invite'
          and n.created_at>now()-interval '14 days'
      )
      and (
        not coalesce(np.quiet_hours_enabled,true)
        or not (
          case
            when least(coalesce(np.quiet_start,'22:00'::time),coalesce(nullif(cp.quiet_hours->>'start','')::time,'20:00'::time))
                 < greatest(coalesce(np.quiet_end,'08:00'::time),coalesce(nullif(cp.quiet_hours->>'end','')::time,'08:00'::time))
            then timezone(coalesce(np.timezone,cp.timezone,'America/Fortaleza'),now())::time
                 between least(coalesce(np.quiet_start,'22:00'::time),coalesce(nullif(cp.quiet_hours->>'start','')::time,'20:00'::time))
                     and greatest(coalesce(np.quiet_end,'08:00'::time),coalesce(nullif(cp.quiet_hours->>'end','')::time,'08:00'::time))
            else timezone(coalesce(np.timezone,cp.timezone,'America/Fortaleza'),now())::time
                 >= least(coalesce(np.quiet_start,'22:00'::time),coalesce(nullif(cp.quiet_hours->>'start','')::time,'20:00'::time))
              or timezone(coalesce(np.timezone,cp.timezone,'America/Fortaleza'),now())::time
                 < greatest(coalesce(np.quiet_end,'08:00'::time),coalesce(nullif(cp.quiet_hours->>'end','')::time,'08:00'::time))
          end
        )
      )
    order by coalesce((select max(n.created_at) from public.notifications n where n.user_id=p.id and n.type='luma_invite'),'epoch'::timestamptz) asc
    limit least(greatest(coalesce(p_limit,500),1),2000)
  ),
  messages as (
    select user_id,
      case segment
        when 'host' then 'Oi, '||first_name||'! A Luma está por aqui para ajudar você a organizar a próxima hospedagem ou viagem. Quer conversar?'
        when 'exchange_seeker' then 'Oi, '||first_name||'! Vamos explorar possibilidades para sua próxima troca de férias? Me conta qual destino está no seu radar.'
        when 'accommodation_seeker' then 'Oi, '||first_name||'! Já pensou no próximo destino? Posso ajudar você a comparar hospedagens e encontrar caminhos para a viagem.'
        when 'returning_guest' then 'Oi, '||first_name||'! Que tal começar a sonhar com a próxima viagem? A Luma pode ajudar a planejar tudo com calma.'
        when 'travel_planner' then 'Oi, '||first_name||'! Vamos continuar planejando sua próxima viagem? Me conta quando gostaria de viajar e o que tem vontade de conhecer.'
        when 'dormant' then 'Oi, '||first_name||'! Quando bater aquela vontade de viajar, a Luma está aqui para ajudar você a descobrir novos destinos.'
        when 'new_member' then 'Boas-vindas ao SwapStay, '||first_name||'! Quer me contar qual viagem você sonha fazer? Posso ajudar a dar o primeiro passo.'
        else 'Oi, '||first_name||'! Tem uma próxima viagem nos seus planos? Converse com a Luma e vamos descobrir boas possibilidades.'
      end as message
    from candidates
  ),
  inserted as (
    insert into public.notifications(user_id,type,message)
    select user_id,'luma_invite',message from messages
    returning id
  )
  select count(*) into v_sent from inserted;
  return jsonb_build_object('sent',v_sent,'channel','in_app','frequency_cap_days',14,'ran_at',now());
end;
$function$;

revoke all on function app_private.swapstay_luma_invite_batch(integer) from public, anon, authenticated;
grant execute on function app_private.swapstay_luma_invite_batch(integer) to service_role;

do $$
begin
 if not exists(select 1 from cron.job where jobname='swapstay-luma-invite-outreach') then
  perform cron.schedule('swapstay-luma-invite-outreach','15 12 * * *',
    'select app_private.swapstay_luma_invite_batch(1000);');
 end if;
end $$;
