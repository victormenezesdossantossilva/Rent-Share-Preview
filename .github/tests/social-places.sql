-- Run as database owner in a single transaction. All fixtures and queued events roll back.
begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true), set_config('test.other',gen_random_uuid()::text,true);
insert into auth.users(id,email,role,aud,raw_user_meta_data,raw_app_meta_data,created_at,updated_at) select id,id::text||'@example.invalid','authenticated','authenticated',jsonb_build_object('full_name','QA SwapStay','username','qa'||left(id::text,8)),'{}',now(),now() from unnest(array[auth.uid(),current_setting('test.other')::uuid]) id;
insert into public.profiles(id,full_name,username) select id,'QA SwapStay','qa'||left(id::text,8) from unnest(array[auth.uid(),current_setting('test.other')::uuid]) id on conflict(id) do nothing;
set local role authenticated;

do $$declare g uuid;p uuid;s uuid;begin
 g:=public.create_swapstay_custom_group('Grupo teste','Teste isolado','🌴','private','approval');
 if not exists(select from public.swapstay_custom_groups c join public.swapstay_custom_group_members m on c.id=m.group_id where c.id=g and m.user_id=auth.uid() and m.status='active' and m.role='owner') then raise exception 'missing owner';end if;
 insert into public.swapstay_custom_group_posts(group_id,author_id,content) values(g,auth.uid(),'QA');
 insert into public.posts(author_id,content,visibility,location) values(auth.uid(),'QA','public','Praia QA-Água, Fortaleza') returning id into p;
 if not exists(select from public.search_public_places('qa-agua') x where x.id=p) then raise exception 'missing place';end if;
 perform set_config('test.post',p::text,true);
 insert into public.stories(author_id,media_url,media_type,expires_at) values(auth.uid(),'https://example.invalid/a.jpg','image',now()+interval '1 hour') returning id into s;
 perform set_config('test.story',s::text,true);
 if not public.register_my_cpf_with_consent('52998224725',true,'swapstay-cpf-v1') then raise exception 'missing CPF';end if;
 begin perform public.register_my_cpf_with_consent('52998224725',true,'swapstay-cpf-v1');exception when others then if sqlerrm<>'cpf_already_linked' then raise;end if;end;
end$$;
reset role;
select set_config('test.owner',auth.uid()::text,true);
do $$begin
 if (select sum(request_count) from app_private.api_rate_limits where user_id=auth.uid() and action='cpf_registration')<>1 then raise exception 'duplicate charge';end if;
end$$;
insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values(auth.uid(),'https://example.invalid/'||auth.uid(),'fixture','fixture');
select set_config('request.jwt.claim.sub',current_setting('test.other'),true);
set local role authenticated;
insert into public.follows(follower_id,following_id) values(auth.uid(),current_setting('test.owner')::uuid);
insert into public.comments(author_id,post_id,content) values(auth.uid(),current_setting('test.post')::uuid,'teste');
insert into public.post_likes(user_id,post_id) values(auth.uid(),current_setting('test.post')::uuid);
insert into public.story_interactions(story_id,kind,body) values(current_setting('test.story')::uuid,'like',null),(current_setting('test.story')::uuid,'comment','teste');
reset role;
select set_config('request.jwt.claim.sub','',true);
do $$declare a uuid:=current_setting('test.owner')::uuid;b uuid:=current_setting('test.other')::uuid;c uuid;r uuid;o uuid;w uuid;l uuid;begin
 insert into public.conversations default values returning id into c;
 insert into public.conversation_members(conversation_id,user_id) values(c,a),(c,b);
 insert into public.messages(conversation_id,sender_id,content) values(c,b,'teste');
 insert into public.resorts(name,city) values('Teste QA','Teste QA') returning id into r;
 insert into public.ownerships(owner_id,resort_id) values(a,r) returning id into o;
 insert into public.weeks(ownership_id,start_date,end_date) values(o,current_date+100,current_date+107) returning id into w;
 insert into public.listings(week_id,owner_id,listing_type,title) values(w,a,'exchange','teste') returning id into l;
 insert into public.exchange_requests(listing_id,requester_id) values(l,b);
 update public.exchange_requests set status='rejected' where listing_id=l;
 insert into public.weeks(ownership_id,start_date,end_date) values(o,current_date+110,current_date+117) returning id into w;
 insert into public.listings(week_id,owner_id,listing_type,title,price) values(w,a,'rental','teste',100) returning id into l;
 insert into public.rental_bookings(listing_id,renter_id,amount,start_date,end_date) values(l,b,100,current_date+110,current_date+117);
 update public.rental_bookings set status='rejected' where listing_id=l;
 if current_setting('swapstay.worker_requested',true) is distinct from 'yes' then raise exception 'worker not invoked';end if;
 if (select count(distinct n.type) from public.notifications n join pgmq.q_swapstay_push_dispatch q on q.message->>'notification_id'=n.id::text where n.user_id in (a,b) and n.type in ('message','follow','like','comment','story_like','story_comment','exchange_request','exchange_status','rental_request','rental_status'))<>10 then raise exception 'missing events';end if;
end$$;
select 'passed' result;
rollback;
