import assert from 'node:assert/strict';
export async function verifyMarketIntegrity(c,other,read,a,b){
 const q=(sql,args)=>c.query(sql,args);
 const value=async(sql,args)=>Object.values((await q(sql,args)).rows[0])[0];
 const as=async id=>{
  await q('reset role');
  await q("select set_config('fixture.user_id',$1,false),set_config('fixture.claims',$2,false)",[id,JSON.stringify({role:'authenticated',session_id:id,aal:'aal1'})]);
  await q('set role authenticated');
 };
 await q(`alter table ownerships add column resort_id uuid,add column unit_identifier text,
  add column ownership_type text,add column purchase_reference text,add column verified boolean default false;
  update weeks set end_date='2030-04-08' where id='${a}';
  update app_private.release_controls set enabled=false where feature='maintenance'`);
 await q(read('supabase/migrations/20270102010900_market_integrity.sql'));
 const current=()=>value('select public.my_market_terms()');
 const accept=(version,owner=a)=>value('select public.confirm_market_terms($1,$2)',[version,owner]);
 const cleared=()=>value('select app_private.week_cleared($1,$1)',[a]);
 const publish=v=>q("insert into app_private.market_terms(version,active,terms_text,cancellation_text,responsibility_text) values($1,true,'Fixture only','Cancellation fixture','Responsibilities fixture')",[v]);
 const market=()=>value("select app_private.feature_on('rentals')");
 assert.equal(await market(),false);
 await q('set role anon');await assert.rejects(current(),{code:'42501'});
 await as(a);assert.equal(await current(),null);
 await assert.rejects(accept('v1'),/market_terms_unavailable/);
 await assert.rejects(q("select accept_market_terms('v1')"),{code:'42501'});
 await q("reset role;update app_private.market_terms set active=false");
 await assert.rejects(q("insert into app_private.market_terms(version,active) values('empty',true)"),/terms_incomplete/);
 await publish('QA2');
 await assert.rejects(q("update app_private.market_terms set terms_text='changed' where active"),/terms_version_immutable/);
 await assert.rejects(q("delete from app_private.market_terms where active"),/terms_version_immutable/);
 await as(a);
 assert.equal((await current()).version,'QA2');assert.equal((await current()).accepted,null);
 await assert.rejects(accept('QA2',b),{code:'42501'});
 const first=await accept('QA2');assert.equal(+first,+await accept('QA2'));
 await as(b);assert.equal((await current()).accepted,null);
 const rental="insert into rental_bookings(listing_id,renter_id,status) select id,'"+a+"','pending' from listings";
 await q('reset role');await assert.rejects(q(rental),/market_terms_required/);
 await as(b);await accept('QA2',b);
 await q('reset role');await q(rental);
 await q("update app_private.market_terms set active=false");await publish('QA3');
 await as(a);await assert.rejects(accept('QA2'),/market_terms_unavailable/);
 assert.equal((await current()).accepted,null);
 await q('reset role');await assert.rejects(q(rental),/market_terms_required/);
 assert.equal(await cleared(),true);
 await as(b);assert.equal(await value('select my_week_readiness($1)',[a]),null);
 await as(a);assert.equal((await value('select my_week_readiness($1)',[a])).cleared,true);
 await q('reset role');
 const reset=async()=>q("update app_private.week_clearance set invalidated_at=null,valid_until=now()+interval '1 day' where week_id=$1",[a]);
 await q("update weeks set end_date=end_date where id=$1",[a]);
 assert.equal(await cleared(),true);
 for(const sql of [
  "update weeks set end_date=end_date+1 where id=$1","update weeks set end_date=end_date-1 where id=$1"
 ])await q(sql,[a]);
 assert.equal(await cleared(),false);
 await as(a);assert.equal((await value('select my_week_readiness($1)',[a])).cleared,false);
 await q('reset role');await reset();
 for(const [key,next,old] of [['unit_identifier',"'unit'","null"],['ownership_type',"'share'","null"],['resort_id',"'"+b+"'","null"],['owner_id',"'"+b+"'","'"+a+"'"],['verified','true','false'],['purchase_reference',"'ref'",'null']]){
  for(const v of [next,old])await q('update ownerships set '+key+'='+v+' where id=$1',[a]);
  assert.equal(await cleared(),false,key);await reset();
 }
 await q("update app_private.week_clearance set valid_until='infinity' where week_id=$1",[a]);
 assert.equal(await cleared(),false);
 await q("update rental_bookings set status='cancelled'");
 console.log('Terms: immutable versions, no acceptance reuse, bilateral consent. Rights: reverted dates, unit, owner and eligibility changes require revalidation');
}
