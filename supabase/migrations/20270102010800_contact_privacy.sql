-- Integration only. Blocking stops new private contacts, not access to public
-- pages or the history/evidence needed for existing trips and reports.
begin;
create table app_private.contact_blocks(
 owner_id uuid not null references public.profiles(id) on delete cascade,
 member_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 check (owner_id<>member_id), primary key(owner_id,member_id)
);
create index contact_blocks_member on app_private.contact_blocks(member_id);
alter table app_private.contact_blocks enable row level security;
revoke all on app_private.contact_blocks from public,anon,authenticated;

create function app_private.lock_contact_pair(a uuid,b uuid) returns void
language sql set search_path='' as $$
 select pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(a,b)::text||':'||greatest(a,b)::text,0))
$$;
create function app_private.contact_closed(a uuid,b uuid) returns boolean
language sql set search_path='' as $$
 select exists(select from app_private.contact_blocks
   where (owner_id=a and member_id=b) or (owner_id=b and member_id=a))
$$;
revoke all on function app_private.lock_contact_pair(uuid,uuid),app_private.contact_closed(uuid,uuid) from public,anon,authenticated;

-- No caller-controlled owner, no indication of the other person's decision.
create function public.my_contact_preference(p_member uuid,p_block boolean default null,p_expected_owner uuid default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 if p_member is null or me=p_member or not exists(select from public.profiles where id=p_member)
 then raise exception 'contact_unavailable' using errcode='22023'; end if;
 if p_block is not null then
  if p_expected_owner is distinct from me then raise exception 'session_required' using errcode='42501'; end if;
  perform app_private.lock_contact_pair(me,p_member);
  if p_block then
   insert into app_private.contact_blocks(owner_id,member_id) values(me,p_member) on conflict do nothing;
  else
   delete from app_private.contact_blocks where owner_id=me and member_id=p_member;
  end if;
 end if;
 return exists(select from app_private.contact_blocks where owner_id=me and member_id=p_member);
end $$;
create function public.my_blocked_contacts(p_after uuid default null)
returns table(member_id uuid,username text,full_name text) language plpgsql stable security definer set search_path='' as $$
begin
 if not public.my_session_ready() then raise exception 'session_required' using errcode='42501'; end if;
 return query select b.member_id,p.username::text,p.full_name::text
  from app_private.contact_blocks b join public.profiles p on p.id=b.member_id
  where b.owner_id=auth.uid() and (p_after is null or b.member_id>p_after)
  order by b.member_id limit 26;
end $$;
revoke all on function public.my_contact_preference(uuid,boolean,uuid),public.my_blocked_contacts(uuid) from public,anon;
grant execute on function public.my_contact_preference(uuid,boolean,uuid),public.my_blocked_contacts(uuid) to authenticated;

create function app_private.guard_contact() returns trigger language plpgsql security definer set search_path='' as $$
declare actor uuid; other_member uuid;
begin
 if tg_table_name='messages' then
  actor:=new.sender_id;
  if actor is null or new.message_type='system' then return new; end if;
  -- Direct rooms only. Do not disable whole groups or moderation history.
  select cm.user_id into other_member from public.conversation_members cm
    where cm.conversation_id=new.conversation_id and cm.user_id<>actor
    and (select count(*) from public.conversation_members x where x.conversation_id=new.conversation_id)=2
    and exists(select from public.conversation_members y where y.conversation_id=new.conversation_id and y.user_id=actor)
    limit 1;
 elsif tg_table_name='follows' then
  actor:=new.follower_id;other_member:=new.following_id;
 elsif tg_table_name='exchange_requests' then
  actor:=new.requester_id;
  select l.owner_id into other_member from public.listings l where l.id=new.listing_id;
 else
  if new.type::text not in ('follow','like','comment','mention','message') then return new; end if;
  actor:=new.actor_id;other_member:=new.user_id;
 end if;
 if actor is null or other_member is null or actor=other_member then return new; end if;
 if tg_table_name<>'notifications' then
  if auth.uid() is not null and not public.my_session_ready() then
   raise exception 'session_required' using errcode='42501';
  end if;
  perform app_private.lock_contact_pair(actor,other_member);
 end if;
 if app_private.contact_closed(actor,other_member) then
  if tg_table_name='notifications' then return null; end if;
  raise exception 'contact_unavailable' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function app_private.guard_contact() from public,anon,authenticated;
create trigger contact_privacy before insert or update of sender_id,conversation_id,content on public.messages
 for each row execute function app_private.guard_contact();
create trigger contact_privacy before insert or update of follower_id,following_id on public.follows
 for each row execute function app_private.guard_contact();
create trigger contact_privacy before insert or update of requester_id,listing_id,message on public.exchange_requests
 for each row execute function app_private.guard_contact();
create trigger contact_privacy before insert on public.notifications
 for each row execute function app_private.guard_contact();
commit;
