-- Read only, scoped by the authenticated principal, existing RLS and a live session.
-- No arbitrary selectors, filters or projections are accepted from the browser.
begin;
create function public.my_export_page(p_section text,p_after uuid default null)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare member uuid:=auth.uid(); result jsonb;
begin
 if member is null or not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 if p_section is null or p_section not in ('profile','notifications','consent','searches','posts','comments','sent','listings','rentals','exchanges')
 then raise exception 'invalid_section' using errcode='22023'; end if;
 with page as materialized (
   select * from (
    select p.id key,jsonb_build_object('name',p.full_name,'username',p.username,'bio',p.bio,
      'city',p.city,'state',p.state,'country',p.country,'created_at',p.created_at,'updated_at',p.updated_at) item
    from public.profiles p where p_section='profile' and p.id=member
    union all
    select n.user_id,jsonb_build_object('in_app',n.in_app_enabled,'push',n.push_enabled,'email',n.email_enabled,
      'matches',n.match_alerts_enabled,'digest',n.community_digest_enabled,'quiet_hours',n.quiet_hours_enabled,
      'quiet_start',n.quiet_start,'quiet_end',n.quiet_end,'timezone',n.timezone)
    from public.notification_preferences n where p_section='notifications' and n.user_id=member
    union all
    select l.user_id,jsonb_build_object('consented',l.consented,'version',l.consent_version,
      'accepted_at',l.accepted_at,'revoked_at',l.revoked_at)
    from public.luma_personalization_consents l where p_section='consent' and l.user_id=member
    union all
    select s.id,jsonb_build_object('query',s.query,'month',s.month,'type',s.listing_type,'active',s.active,'created_at',s.created_at)
    from public.saved_searches s where p_section='searches' and s.user_id=member
    union all
    select p.id,jsonb_build_object('content',p.content,'created_at',p.created_at)
    from public.posts p where p_section='posts' and p.author_id=member
    union all
    select c.id,jsonb_build_object('content',c.content,'created_at',c.created_at)
    from public.comments c where p_section='comments' and c.author_id=member
    union all
    select m.id,jsonb_build_object('content',m.content,'created_at',m.created_at)
    from public.messages m where p_section='sent' and m.sender_id=member
    union all
    select l.id,jsonb_build_object('title',l.title,'description',l.description,'type',l.listing_type,
      'price',l.price,'currency',l.currency,'status',l.status)
    from public.listings l where p_section='listings' and l.owner_id=member
    union all
    select r.id,jsonb_build_object('start',r.start_date,'end',r.end_date,'amount',r.amount,'status',r.status,'created_at',r.created_at)
    from public.rental_bookings r where p_section='rentals' and r.renter_id=member
    union all
    select e.id,jsonb_build_object('message',e.message,'status',e.status,'created_at',e.created_at)
    from public.exchange_requests e where p_section='exchanges' and e.requester_id=member
   ) records where p_after is null or key>p_after order by key limit 51
 )
 select jsonb_build_object('subject',member,'section',p_section,
   'items',coalesce((select jsonb_agg(item order by key) from (select * from page order by key limit 50) picked),'[]'::jsonb),
   'next',case when (select count(*) from page)>50 then (select key from page order by key offset 49 limit 1) end)
 into result;
 return result;
end $$;
revoke all on function public.my_export_page(text,uuid) from public,anon;
grant execute on function public.my_export_page(text,uuid) to authenticated;
commit;
