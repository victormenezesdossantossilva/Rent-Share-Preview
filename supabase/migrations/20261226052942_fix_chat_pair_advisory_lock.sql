
create or replace function app_private.start_conversation_impl(p_other_user_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_uid uuid:=auth.uid(); v_conversation uuid; v_pair text;
begin
 if v_uid is null then raise exception 'authentication_required'; end if;
 if p_other_user_id is null or p_other_user_id=v_uid then raise exception 'invalid_recipient'; end if;
 if not exists(select 1 from public.profiles where id=p_other_user_id) then raise exception 'recipient_not_found'; end if;
 v_pair:=case when v_uid::text<p_other_user_id::text then v_uid::text||':'||p_other_user_id::text else p_other_user_id::text||':'||v_uid::text end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_pair,0));
 select cm1.conversation_id into v_conversation from public.conversation_members cm1
 join public.conversation_members cm2 on cm2.conversation_id=cm1.conversation_id
 where cm1.user_id=v_uid and cm2.user_id=p_other_user_id
 and (select count(*) from public.conversation_members x where x.conversation_id=cm1.conversation_id)=2 limit 1;
 if v_conversation is null then
  insert into public.conversations default values returning id into v_conversation;
  insert into public.conversation_members(conversation_id,user_id) values(v_conversation,v_uid),(v_conversation,p_other_user_id);
 end if;
 return v_conversation;
end;
$$;

create or replace function app_private.start_direct_conversation_impl(other_user uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare me uuid:=auth.uid(); cid uuid; v_pair text;
begin
 if me is null or other_user is null or me=other_user then raise exception 'Usuário inválido'; end if;
 if not exists(select 1 from public.profiles p where p.id=other_user) then raise exception 'Usuário não encontrado'; end if;
 v_pair:=case when me::text<other_user::text then me::text||':'||other_user::text else other_user::text||':'||me::text end;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_pair,0));
 select cm.conversation_id into cid from public.conversation_members cm
 where cm.user_id=me and exists(select 1 from public.conversation_members cm2 where cm2.conversation_id=cm.conversation_id and cm2.user_id=other_user)
 and (select count(*) from public.conversation_members x where x.conversation_id=cm.conversation_id)=2 limit 1;
 if cid is null then
  insert into public.conversations default values returning id into cid;
  insert into public.conversation_members(conversation_id,user_id) values(cid,me),(cid,other_user);
 end if;
 return cid;
end;
$$;
