-- Run as database owner in a single transaction. All fixtures and queued events roll back.
begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true), set_config('test.other',gen_random_uuid()::text,true);
insert into auth.users(id,email,role,aud,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) select id,id::text||'@example.invalid','authenticated','authenticated',jsonb_build_object('full_name','QA SwapStay','username','qa'||left(id::text,8)),'{}',now(),now() from unnest(array[auth.uid(),current_setting('test.other')::uuid]) id;
insert into public.profiles(id,full_name,username) select id,'QA SwapStay','qa'||left(id::text,8) from unnest(array[auth.uid(),current_setting('test.other')::uuid]) id on conflict(id) do nothing;
set local role authenticated;
insert into public.follows(follower_id,following_id) values(auth.uid(),current_setting('test.other')::uuid);
reset role;
select set_config('test.first',auth.uid()::text,true);
select set_config('request.jwt.claim.sub',current_setting('test.other'),true);
set local role authenticated;

do $$begin
 if public.has_registered_cpf() then raise exception 'not fresh';end if;
 insert into public.follows(follower_id,following_id) values(auth.uid(),current_setting('test.first')::uuid);
 if (select count(*) from public.follows where follower_id=auth.uid())<>1 then raise exception 'follow missing';end if;
end$$;reset role;
do $$begin
 begin
 insert into public.rental_bookings(renter_id) values(auth.uid());raise exception 'missing rental check';
 exception when insufficient_privilege then if sqlerrm <> 'cpf_registration_required' then raise;end if;end;
 begin
 insert into public.exchange_requests(requester_id) values(auth.uid());raise exception 'missing exchange check';
 exception when insufficient_privilege then if sqlerrm <> 'cpf_registration_required' then raise;end if;end;
end$$;set local role authenticated;
do $$begin
 if not public.register_my_cpf_with_consent('52998224725',true,'swapstay-cpf-v1') or not public.has_registered_cpf() then raise exception 'cpf error';end if;
end$$;
reset role;
do $$begin if (select count(*) from pgmq.q_swapstay_push_dispatch q join notifications n on n.id::text=q.message->>'notification_id' where n.user_id in (auth.uid(),current_setting('test.first')::uuid)) <> 2 then raise exception 'follow notifications missing';end if;end$$;
rollback;
