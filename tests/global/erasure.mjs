import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {cleanFiles,makeHandler} from '../../supabase/functions/erase-account/handler.mjs';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const db=new PGlite();
try{
 await db.exec(`create schema app_private;create schema auth;create schema storage;
 create role service_role;create role authenticated;create role anon;
 create function auth.uid() returns uuid language sql stable as $$select '${a}'::uuid$$;
 grant usage on schema storage,auth to authenticated;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz default now(),banned_until timestamptz);
 create table auth.sessions(id uuid,user_id uuid,created_at timestamptz default now(),not_after timestamptz);
 create table auth.mfa_factors(user_id uuid,status text);
 create table profiles(id uuid primary key references auth.users(id) on delete cascade);
 create table conversations(created_by uuid not null references profiles(id));
 create table luma_analytics_events(user_id uuid references auth.users(id) on delete set null);
 create table notifications(actor_id uuid references profiles(id) on delete set null);
 create table swapstay_custom_groups(creator_id uuid);create table luma_crm_admins(user_id uuid);
 create table luma_improvement_proposals(reviewed_by uuid);create table luma_admin_directives(updated_by uuid);
 create table luma_support_cases(user_id uuid,resolved_at timestamptz);
 create table app_private.social_booking_credit_ledger(user_id uuid);
 create table app_private.social_booking_credit_clicks(user_id uuid, listing_id uuid);
 create table app_private.social_booking_credit_conversions(user_id uuid, listing_id uuid);
 create table listings(id uuid,owner_id uuid);
 create table rental_bookings(listing_id uuid,renter_id uuid,status text);
 create table exchange_requests(listing_id uuid,requester_id uuid,status text,offered_week_id uuid);
 create table weeks(id uuid,ownership_id uuid); create table ownerships(id uuid,owner_id uuid);
 create table posts(id uuid,author_id uuid);create table post_reports(post_id uuid,reporter_id uuid,status text);
 create table storage.objects(bucket_id text,name text,owner_id text,owner uuid);
 grant select(id) on profiles to authenticated;
 grant insert on storage.objects to authenticated;
 alter table storage.objects enable row level security;
 create policy fixture_owner on storage.objects for insert to authenticated with check(split_part(name,'/',1)=auth.uid()::text);
 insert into auth.users(id) values('${a}'),('${b}'); insert into profiles values('${a}'),('${b}');
 insert into auth.sessions(id,user_id) values('${a}','${a}');insert into conversations values('${a}');
 insert into luma_analytics_events values('${a}'),('${b}');insert into notifications values('${a}'),('${b}');
 insert into storage.objects values('post-media','${a}/a.jpg','${a}',null),('post-media','${b}/b.jpg','${b}',null);`);
 await db.exec(readFileSync('supabase/migrations/20261230041206_account_erasure_guard.sql','utf8'));
 const q=async sql=>Object.values((await db.query(sql)).rows[0])[0];
 const check=()=>q(`select erasure_check('${a}','${a}')`);
 for(const role of ['anon','authenticated']){
  await db.exec('set role '+role);await assert.rejects(check,/permission denied/);
  await assert.rejects(q(`select erasure_files('${a}')`),/permission denied/);await db.exec('reset role');
 }
 const upload=()=>db.exec(`insert into storage.objects values('post-media','${a}/active.jpg','${a}',null)`);
 await db.exec('set role authenticated');await upload();await db.exec("reset role;delete from storage.objects where name like '%/active.jpg'");
 assert.equal(await check(),'ready');assert.equal(await q(`select erasure_check('${a}','${b}')`),'reauth');
 for(const [table,val,code] of [
  ['swapstay_custom_groups',`'${a}'`,'groups'],['luma_crm_admins',`'${a}'`,'review'],
  ['rental_bookings',`null,'${a}','confirmed'`,'review'],['auth.mfa_factors',`'${a}','verified'`,'reauth'],
  ['app_private.social_booking_credit_ledger',`'${a}'`,'review']]){
  await db.exec('insert into '+table+' values('+val+')');assert.equal(await check(),code);
  if(code!=='reauth')await assert.rejects(db.exec(`delete from auth.users where id='${a}'`),/review/);
  await db.exec('delete from '+table);
 }
 await db.exec(`update storage.objects set owner='${b}' where owner_id='${a}'`);
 assert.equal(await check(),'review');await db.exec('update storage.objects set owner=null');
 await assert.rejects(q(`select erasure_files('${a}')`),/not authorized/);
 await db.exec(`delete from auth.users where id='${a}'`);
 await db.exec('set role authenticated');await assert.rejects(upload(),/row-level security/);await db.exec('reset role');
 assert.equal(await q('select created_by from conversations'),null);
 for(const [table,col] of [['profiles','id'],['notifications','actor_id'],['luma_analytics_events','user_id']]){
  assert.deepEqual((await db.query('select '+col+' as id from '+table)).rows,[{id:b}]);
 }
 assert.deepEqual(await q(`select erasure_files('${a}')`),[{bucket_id:'post-media',name:a+'/a.jpg'}]);
 await db.exec(`delete from storage.objects where owner_id='${a}'`);assert.deepEqual(await q(`select erasure_files('${a}')`),[]);
 assert.equal(await q('select count(*)::int from app_private.erasure_outbox'),0);
 assert.equal(await q('select owner_id from storage.objects'),b);
 console.log('Postgres guard, failed transaction rollback, other account, shared conversation and isolated outbox passed');
}finally{await db.close()}

const origin='https://example.test',now=Math.floor(Date.now()/1000);
let calls=[],gate='ready',file=null,revoked=false;
const admin={auth:{getUser:async()=>({data:{user:{id:a}}}),admin:{
 signOut:async()=>{calls.push('signOut');return {error:revoked}},
 deleteUser:async(id,soft)=>{calls.push([id,soft]);return {}}}},
 rpc:async(proc,args)=>{if(proc==='erasure_check'){assert.equal(args.subject,a);return {data:gate}}return {data:file?[file]:[]}},
 storage:{from:id=>({remove:async paths=>{calls.push([id,paths]);file=null;return {}}})}};
const run=makeHandler(admin,origin);
const request=async({from=origin,body={confirm:'EXCLUIR'},claims={}}={})=>{
 const data={sub:a,role:'authenticated',session_id:a,exp:now+600,amr:[{method:'password',timestamp:now}],...claims};
 const token='a.'+Buffer.from(JSON.stringify(data)).toString('base64url')+'.b';
 return run(new Request(origin,{method:'POST',headers:{Origin:from,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)}));
};
assert.equal((await request({from:'https://wrong.test'})).status,403);
assert.equal((await request({body:{confirm:'EXCLUIR',id:b}})).status,400);
for(const claims of [{sub:b},{exp:now-1},{amr:[]},{amr:[{method:'password',timestamp:now-170}]}])
 assert.equal((await request({claims})).status,401);
gate='groups';assert.equal((await request()).status,409);assert.deepEqual(calls,[]);
gate='ready';revoked=true;assert.equal((await request()).status,503);assert.deepEqual(calls,['signOut']);
revoked=false;calls=[];
for(const name of [b+'/a.jpg',a+'/../a.jpg',a+'/%2e%2e/new',a+'/a//new']){
 file={bucket_id:'post-media',name};assert.equal(await cleanFiles(admin,a),false);
}
assert.deepEqual(calls,[]);file={bucket_id:'post-media',name:a+'/one.png'};
assert.equal((await request()).status,200);assert.deepEqual(calls,['signOut',[a,false],['post-media',[a+'/one.png']]]);
file={bucket_id:'unknown',name:a+'/a.jpg'};assert.equal((await request()).status,202);
console.log('Edge with service doubles: caller, freshness, target, origin, holds, revocation and scoped file checks passed');
