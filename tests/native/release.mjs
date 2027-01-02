import assert from 'node:assert/strict';
export async function verifyRelease(c,read,a,b){
 const query=async(sql,args)=> (await c.query(sql,args)).rows;
 const one=async sql=>Object.values((await query(sql))[0])[0];
 await query("select set_config('fixture.user_id',$1,false)",[a]);
 await query(read('supabase/migrations/20270102010000_release_controls.sql'));
 await query('alter table profiles add column full_name text,add column username text,add column avatar_url text,add column bio text,add column city text,add column state text,add column country text,add column created_at timestamptz,add column updated_at timestamptz,add column phone text');
 await query('grant select(id,full_name,username,avatar_url,bio,city,state,country,created_at,updated_at) on profiles to authenticated,anon');
 await query(read('supabase/migrations/20270102010300_badge_directory.sql'));
 const badge=()=>one("select has_verified_badge from profile_directory where id='"+a+"'");

 for(const role of ['anon','authenticated']){
  await query('set role '+role);
  assert.equal(await badge(),false);
  await assert.rejects(query('select phone from profiles'),{code:'42501'});
  for(const name of ['release_controls','release_history','badge_grants'])
   await assert.rejects(query('select * from app_private.'+name),{code:'42501'});
  await query('reset role');
 }
 await query("insert into app_private.badge_grants(member,paid_from,paid_until) values ($1,now()-interval '1 day',now()+interval '1 day')",[a]);
 await query("update app_private.release_controls set enabled=true where feature='verified_badge'");
 assert.equal(await badge(),false);
 await query('update app_private.badge_grants set identity_approved_at=now(),document_ok=true,face_ok=true');
 assert.equal(await badge(),false);
 await query('update app_private.badge_grants set live_ok=true');
 assert.equal(await badge(),true);
 await query("update app_private.badge_grants set paid_until=now()");
 assert.equal(await badge(),false);
 assert.equal(await one('select identity_approved_at is not null from app_private.badge_grants'),true);
 await query("update app_private.badge_grants set global_ambassador=true,paid_from=null,paid_until=null");
 assert.equal(await badge(),true);
 await query("update app_private.badge_grants set identity_approved_at=null");
 assert.equal(await badge(),false);
 assert.equal(await one('select count(*)::int from app_private.release_history'),1);
 console.log('Phase 1: role isolation, switch audit, identity, expiry and Global exemption passed');
 await query(read('supabase/migrations/20270102010100_week_rights_and_terms.sql'));
 const rental="insert into rental_bookings(listing_id,renter_id,status) select id,'"+a+"','pending' from listings";
 const swap="insert into exchange_requests(listing_id,requester_id,status,offered_week_id) select id,'"+a+"','pending','"+a+"' from listings";
 for(const sql of [rental,swap])await assert.rejects(query(sql),/market_paused/);
 await query("update rental_bookings set status='cancelled'");
 await query("update app_private.release_controls set enabled=true where feature in ('rentals','exchanges')");
 await assert.rejects(query(rental),/week_rights_required/);
 const clear="insert into app_private.week_clearance select w.id,o.owner_id,o.id,w.start_date,w.end_date,now()+interval '5 days' from weeks w join ownerships o on o.id=w.ownership_id on conflict do nothing";
 await query(clear);
 await assert.rejects(query(rental),/market_terms_required/);
 await query("insert into app_private.market_terms(version,active) values ('v1',true)");
 for(const id of [a,b]){
  await query("select set_config('fixture.user_id',$1,false)",[id]);
  await query('set role authenticated');
  await assert.rejects(query("select accept_market_terms('old')"),/market_terms_unavailable/);
  await query("select accept_market_terms('v1')");
  await query('reset role');
  if(id===a)await assert.rejects(query(rental),/market_terms_required/);
 }
 await query(rental);
 await assert.rejects(query(swap),/week_rights_required/);
 await query("insert into ownerships values($1,$1)",[a]);
 await query("insert into weeks values($1,$1,'2030-04-01','2030-04-08','available')",[a]);
 await query(clear);await query(swap);
 await query("update weeks set end_date=end_date+1 where id=$1",[a]);
 await assert.rejects(query("update exchange_requests set status='accepted'"),/week_rights_required/);
 await query("update app_private.release_controls set enabled=true where feature='maintenance'");
 await assert.rejects(query(rental),/market_paused/);
 await query("update exchange_requests set status='cancelled'");
 console.log('Phase 2: paused markets, bilateral terms and week rights, changed dates, maintenance and cancellation passed');
}
