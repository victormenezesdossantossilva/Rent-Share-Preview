
alter table public.luma_crm_records
  add column if not exists auto_segment text not null default 'unclassified',
  add column if not exists auto_intent text not null default 'unknown',
  add column if not exists auto_confidence numeric(4,3) not null default 0,
  add column if not exists auto_reasons jsonb not null default '[]'::jsonb,
  add column if not exists auto_uses_preferences boolean not null default false,
  add column if not exists auto_classified_at timestamptz,
  add column if not exists auto_classification_version text;

create index if not exists luma_crm_auto_classification_queue_idx
  on public.luma_crm_records (auto_classified_at nulls first, created_at);

create or replace function app_private.swapstay_classify_crm_batch(p_limit integer default 500)
returns jsonb
language plpgsql
security invoker
set search_path = public, app_private, pg_temp
as $function$
declare v_processed integer := 0;
begin
  with analytics as (
    select user_id,
      count(*) filter (where event_name = 'search')::integer as searches,
      count(*) filter (where event_name in ('listing_view','resort_view'))::integer as listing_views,
      count(*) filter (where event_name = 'chat_open')::integer as luma_opens,
      count(*) filter (where event_name = 'page_view')::integer as page_views,
      max(created_at) as last_event
    from public.luma_analytics_events
    where user_id is not null and created_at >= now() - interval '90 days'
    group by user_id
  ),
  listings as (
    select owner_id as user_id, count(*)::integer as owned_listings
    from public.listings where owner_id is not null group by owner_id
  ),
  exchanges as (
    select requester_id as user_id, count(*)::integer as exchange_requests
    from public.exchange_requests where requester_id is not null group by requester_id
  ),
  bookings as (
    select renter_id as user_id, count(*)::integer as bookings
    from public.rental_bookings where renter_id is not null group by renter_id
  ),
  conversations as (
    select user_id, count(*)::integer as conversations, max(updated_at) as last_conversation
    from public.swapstay_ai_conversations group by user_id
  ),
  consented_preferences as (
    select c.user_id, coalesce(t.travel_preferences, '{}'::jsonb) as travel_preferences
    from public.luma_personalization_consents c
    left join public.luma_travel_profiles t on t.user_id = c.user_id
    where c.consented = true and c.revoked_at is null
  ),
  candidates as (
    select p.id as user_id, p.created_at,
      coalesce(a.searches,0) as searches, coalesce(a.listing_views,0) as listing_views,
      coalesce(a.luma_opens,0) as luma_opens, coalesce(a.page_views,0) as page_views,
      coalesce(l.owned_listings,0) as owned_listings,
      coalesce(e.exchange_requests,0) as exchange_requests,
      coalesce(b.bookings,0) as bookings, coalesce(c.conversations,0) as conversations,
      cp.user_id is not null as preferences_allowed,
      coalesce(cp.travel_preferences, '{}'::jsonb) as travel_preferences,
      greatest(a.last_event, c.last_conversation) as last_activity, r.auto_classified_at
    from public.profiles p
    left join public.luma_crm_records r on r.user_id = p.id
    left join analytics a on a.user_id = p.id
    left join listings l on l.user_id = p.id
    left join exchanges e on e.user_id = p.id
    left join bookings b on b.user_id = p.id
    left join conversations c on c.user_id = p.id
    left join consented_preferences cp on cp.user_id = p.id
    where r.user_id is null or r.auto_classified_at is null or r.auto_classified_at < now() - interval '60 minutes'
    order by r.auto_classified_at nulls first, p.created_at asc
    limit least(greatest(coalesce(p_limit,500),1),2000)
  ),
  scored as (
    select *,
      least(100, searches*7 + listing_views*5 + luma_opens*8 + owned_listings*12 + exchange_requests*10 + bookings*15 + least(page_views,20))::integer as calculated_score,
      (case when searches>0 then 1 else 0 end + case when listing_views>0 then 1 else 0 end +
       case when luma_opens>0 then 1 else 0 end + case when owned_listings>0 then 1 else 0 end +
       case when exchange_requests>0 then 1 else 0 end + case when bookings>0 then 1 else 0 end +
       case when preferences_allowed and travel_preferences<>'{}'::jsonb then 1 else 0 end) as signal_count
    from candidates
  ),
  classified as (
    select *,
      case when owned_listings>0 then 'host'
       when exchange_requests>0 then 'exchange_seeker'
       when bookings>0 then 'returning_guest'
       when searches>0 or listing_views>0 then 'accommodation_seeker'
       when preferences_allowed and travel_preferences<>'{}'::jsonb then 'travel_planner'
       when conversations>0 or luma_opens>0 then 'luma_engaged'
       when last_activity is null or last_activity<now()-interval '60 days' then 'dormant'
       when created_at>now()-interval '7 days' then 'new_member' else 'explorer' end as segment,
      case when owned_listings>0 then 'publish_or_manage_listing'
       when exchange_requests>0 then 'exchange' when bookings>0 then 'rental'
       when searches>0 or listing_views>0 then 'find_accommodation'
       when preferences_allowed and travel_preferences<>'{}'::jsonb then 'plan_trip'
       when conversations>0 or luma_opens>0 then 'travel_assistance' else 'discover_platform' end as intent,
      least(0.95,0.20+signal_count*0.10)::numeric(4,3) as confidence
    from scored
  ),
  upserted as (
    insert into public.luma_crm_records(user_id,auto_segment,auto_intent,auto_confidence,auto_reasons,auto_uses_preferences,auto_classified_at,auto_classification_version)
    select user_id,segment,intent,confidence,
      jsonb_build_array(
       jsonb_build_object('signal','searches_90d','count',searches),
       jsonb_build_object('signal','listing_views_90d','count',listing_views),
       jsonb_build_object('signal','luma_opens_90d','count',luma_opens),
       jsonb_build_object('signal','owned_listings','count',owned_listings),
       jsonb_build_object('signal','exchange_requests','count',exchange_requests),
       jsonb_build_object('signal','rental_bookings','count',bookings),
       jsonb_build_object('signal','travel_preferences_used','value',preferences_allowed and travel_preferences<>'{}'::jsonb)
      ),
      preferences_allowed and travel_preferences<>'{}'::jsonb,now(),'swapstay-crm-auto-v1'
    from classified
    on conflict(user_id) do update set auto_segment=excluded.auto_segment,auto_intent=excluded.auto_intent,
      auto_confidence=excluded.auto_confidence,auto_reasons=excluded.auto_reasons,
      auto_uses_preferences=excluded.auto_uses_preferences,auto_classified_at=excluded.auto_classified_at,
      auto_classification_version=excluded.auto_classification_version,updated_at=now()
    returning 1
  )
  select count(*) into v_processed from upserted;
  return jsonb_build_object('processed',v_processed,'version','swapstay-crm-auto-v1','ran_at',now());
end;
$function$;

revoke all on function app_private.swapstay_classify_crm_batch(integer) from public, anon, authenticated;
grant execute on function app_private.swapstay_classify_crm_batch(integer) to service_role;

do $$
begin
 if not exists(select 1 from cron.job where jobname='swapstay-luma-crm-auto-classification') then
  perform cron.schedule('swapstay-luma-crm-auto-classification','*/5 * * * *','select app_private.swapstay_classify_crm_batch(1000);');
 end if;
end $$;
