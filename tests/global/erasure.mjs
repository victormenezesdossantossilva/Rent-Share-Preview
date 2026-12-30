import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {retryErasure} from '../../scripts/retry-erasure-files.mjs';
import {cleanFiles,makeHandler} from '../../supabase/functions/erase-account/handler.mjs';
const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const db=new PGlite();
const backupTables=['messages','push_subscriptions','swapstay_ai_messages','luma_travel_profiles'];
// Optional catalog metadata, never account records. Recreate only direct FK
// columns and delete actions, not the full managed Auth/Storage implementation.
async function installReferences(){
 const file=process.env.QA_ACCOUNT_REFERENCES;
 const refs=file?JSON.parse(readFileSync(file,'utf8')):backupTables.map(rel=>({
  rel,col:rel==='messages'?'sender_id':'user_id',parent:rel==='messages'?'profiles':'auth.users',action:'c'
 }));
 const initial=['profiles.id','conversations.created_by','luma_analytics_events.user_id','notifications.actor_id'];
 const actions={c:'cascade',n:'set null',r:'restrict',a:'no action'};
 for(const {rel,col,parent,action} of refs){
  assert.match(rel,/^(?:app_private[.])?[a-z_]+$/);assert.match(col,/^[a-z_]+$/);
  assert(['profiles','auth.users'].includes(parent));assert(Object.hasOwn(actions,action));
  if(initial.includes(rel+'.'+col))continue;
  await db.exec(`create table if not exists ${rel}();
   alter table ${rel} add column if not exists ${col} uuid;
   alter table ${rel} add foreign key(${col}) references ${parent}(id) on delete ${actions[action]};`);
 }
 for(const table of backupTables){
  const key=table==='messages'?'sender_id':'user_id';
  await db.exec(`insert into ${table}(${key}) values('${a}'),('${b}')`);
 }
 console.log('Direct account foreign keys in fixture:',(await db.query(
  "select count(*)::int n from pg_constraint where contype='f' and confrelid in ('profiles'::regclass,'auth.users'::regclass)"
 )).rows[0].n);
}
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
 await installReferences();
 const migration=readFileSync('supabase/migrations/20261230041206_account_erasure_guard.sql','utf8');
 const snapshot=await db.dumpDataDir('none');
 await db.exec(migration);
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
 await db.exec(`update auth.sessions set created_at=now()-interval '5 minutes'`);
 assert.equal(await check(),'reauth');
 await db.exec(`update auth.sessions set created_at=now();update auth.users set email_confirmed_at=null where id='${a}'`);
 assert.equal(await check(),'reauth');
 await db.exec(`update auth.users set email_confirmed_at=now() where id='${a}'`);
 // Reproduce a provider refusing Auth deletion while a file remains owned.
 await db.exec('alter table storage.objects add constraint fixture_owner_fk foreign key(owner) references auth.users(id) on delete restrict');
 await db.exec(`update storage.objects set owner='${a}' where owner_id='${a}'`);
 await assert.rejects(db.exec(`delete from auth.users where id='${a}'`),e=>e.code==='23503');
 assert.equal(await q('select count(*)::int from app_private.erasure_outbox'),0);
 assert.equal(await q('select count(*)::int from profiles'),2);
 assert.equal(await q('select count(*)::int from storage.objects'),2);
 await db.exec('alter table storage.objects drop constraint fixture_owner_fk');
 await db.exec(`delete from auth.users where id='${a}'`);
 await db.exec('set role authenticated');await assert.rejects(upload(),/row-level security/);await db.exec('reset role');
 assert.equal(await q('select created_by from conversations'),null);
 for(const [table,col] of [['profiles','id'],['notifications','actor_id'],['luma_analytics_events','user_id']]){
  assert.deepEqual((await db.query('select '+col+' as id from '+table)).rows,[{id:b}]);
 }
 for(const table of backupTables)assert.equal(await q('select count(*)::int from '+table),1);
 assert.deepEqual(await q(`select erasure_files('${a}')`),[{bucket_id:'post-media',name:a+'/a.jpg'}]);
 // Storage double runs only against the disposable database. Never use SQL
 // to remove objects in managed Storage.
 let outage=true,attempts=0,connections=0;
 const ref='abcdefghijklmnopqrst';
 const env={SWAPSTAY_ERASURE_PROJECT:ref,SUPABASE_URL:'https://'+ref+'.supabase.co',
  SUPABASE_SECRET_KEY:'synthetic',SWAPSTAY_ERASURE_SUBJECT:a};
 const client=()=>{connections++;return {
  rpc:async(proc,{deleted_subject})=>{
   assert.equal(proc,'erasure_files');
   const {rows}=await db.query('select erasure_files($1) as files',[deleted_subject]);
   return {data:rows[0].files};
  },
  storage:{from:bucket=>({remove:async names=>{
   attempts++;
   if(outage)return {error:true};
   for(const name of names)await db.query('delete from storage.objects where bucket_id=$1 and name=$2',[bucket,name]);
   return {error:null};
  }})}
 }};
 const retry=overrides=>retryErasure({...env,...overrides},['--apply'],client);
 assert.equal(await retryErasure(env,[],client),'configuration');
 assert.equal(await retry({SUPABASE_URL:'https://example.invalid'}),'configuration');
 assert.equal(connections,0);
 assert.equal(await retry({SWAPSTAY_ERASURE_SUBJECT:b}),'pending');assert.equal(attempts,0);
 assert.equal(await retry(),'pending');assert.equal(attempts,1);
 assert.equal(await q('select count(*)::int from app_private.erasure_outbox'),1);
 outage=false;
 assert.equal(await retry(),'complete');assert.equal(attempts,2);
 assert.equal(await retry(),'pending');assert.equal(attempts,2);
 assert.equal(await q('select count(*)::int from app_private.erasure_outbox'),0);
 assert.equal(await q('select owner_id from storage.objects'),b);
 const restored=new PGlite({loadDataDir:snapshot});
 try{
  const restoredIds=async table=>(await restored.query('select id from '+table+' order by id')).rows.map(r=>r.id);
  for(const name of ['profiles','auth.users'])assert.deepEqual(await restoredIds(name),[a,b]);
  assert.equal((await restored.query('select created_by from conversations')).rows[0].created_by,a);
  for(const name of [...backupTables,'storage.objects']){
   assert.equal((await restored.query('select count(*)::int as n from '+name)).rows[0].n,2);
  }
  await restored.exec(migration);
  assert.equal((await restored.query('select erasure_check($1,$1) as value',[a])).rows[0].value,'ready');
  await runErasureFlow(restored);
  console.log('Restored synthetic database and reapplied migration in a separate instance');
 }finally{await restored.close()}
 console.log('Postgres guard, failed transaction rollback, other account, shared conversation and isolated outbox passed');
}finally{await db.close()}

const origin='https://example.test',now=Math.floor(Date.now()/1000);
let calls=[],gate='ready',file=null,revoked=false,refused=false;
const admin={auth:{getUser:async()=>({data:{user:{id:a}}}),admin:{
 signOut:async()=>{calls.push('signOut');return {error:revoked}},
 deleteUser:async(id,soft)=>{calls.push([id,soft]);return {error:refused}}}},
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
revoked=false;calls=[];refused=true;file={bucket_id:'post-media',name:a+'/test.jpg'};
assert.equal((await request()).status,409);
assert.deepEqual(calls,['signOut',[a,false]]); // No Storage call if Auth refuses.
refused=false;calls=[];
for(const name of [b+'/a.jpg',a+'/../a.jpg',a+'/%2e%2e/new',a+'/a//new']){
 file={bucket_id:'post-media',name};assert.equal(await cleanFiles(admin,a),false);
}
assert.deepEqual(calls,[]);file={bucket_id:'post-media',name:a+'/one.png'};
assert.equal((await request()).status,200);assert.deepEqual(calls,['signOut',[a,false],['post-media',[a+'/one.png']]]);
file={bucket_id:'unknown',name:a+'/a.jpg'};assert.equal((await request()).status,202);
console.log('Edge with service doubles: caller, freshness, target, origin, holds, revocation and scoped file checks passed');
let removed=0;
const stale={rpc:async()=>({data:[{bucket_id:'post-media',name:a+'/stale.jpg'}]}),
 storage:{from:()=>({remove:async()=>{removed++;return {}}})}};
assert.equal(await cleanFiles(stale,a),false);assert.equal(removed,1);
console.log('Retry after storage interruption, active account exclusion, rollback and stale batch checks passed');
// Exercise the HTTP handler, real migration and two distinct session owners together.
// Every mutation below is confined to the PGlite instance restored in this test.
async function runErasureFlow(local){
 const empty='33333333-3333-4333-8333-333333333333';
 const origin='https://local.example.invalid',issued=Math.floor(Date.now()/1000);
 const tokenFor=id=>'qa.'+Buffer.from(JSON.stringify({sub:id,role:'authenticated',session_id:id,
  exp:issued+600,amr:[{method:'password',timestamp:issued}]})).toString('base64url')+'.fixture';
 const sessions=new Map([a,b,empty].map(id=>[tokenFor(id),id]));
 const scalar=async(sql,args=[])=>Object.values((await local.query(sql,args)).rows[0])[0];
 await local.query('insert into auth.users(id) values($1)',[empty]);
 await local.query('insert into profiles(id) values($1)',[empty]);
 await local.query('insert into auth.sessions(id,user_id) values($1,$1),($2,$2)',[empty,b]);
 let calls=0,unavailable=true;
 const client={
  auth:{getUser:async token=>({data:{user:{id:sessions.get(token)}}}),admin:{
   async signOut(token,scope){
    assert.equal(scope,'global');
    await local.query('delete from auth.sessions where user_id=$1',[sessions.get(token)]);
    sessions.delete(token);return {};
   },
   async deleteUser(subject,soft){
    assert.equal(soft,false);
    await local.query('delete from auth.users where id=$1',[subject]);return {};
   }
  }},
  async rpc(name,params){
   if(name==='erasure_check')return {data:await scalar('select erasure_check($1,$2)',[params.subject,params.login_session])};
   assert.equal(name,'erasure_files');
   return {data:await scalar('select erasure_files($1)',[params.deleted_subject])};
  },
  storage:{from:bucket=>({remove:async names=>{
   calls++;
   if(unavailable)return {error:true};
   for(const name of names)await local.query('delete from storage.objects where bucket_id=$1 and name=$2',[bucket,name]);
   return {};
  }})}
 };
 const handle=makeHandler(client,origin);
 const submit=async id=>{
  const resp=await handle(new Request(origin,{method:'POST',headers:{origin,'content-type':'application/json',
   authorization:'Bearer '+tokenFor(id)},body:JSON.stringify({confirm:'EXCLUIR'})}));
  return [resp.status,(await resp.json()).code];
 };
 await local.query("insert into rental_bookings(listing_id,renter_id,status) values(null,$1,'confirmed')",[b]);
 assert.deepEqual(await submit(b),[409,'review']);
 assert(sessions.has(tokenFor(b)));
 assert.deepEqual(await submit(empty),[200,'erased']);
 assert.equal(calls,0);
 assert.deepEqual(await submit(a),[202,'files_pending']);
 assert.deepEqual(await submit(a),[401,'reauth']);
 assert.equal(await scalar('select subject from app_private.erasure_outbox'),a);
 unavailable=false;
 assert.equal(await cleanFiles(client,a),true);
 assert.equal(calls,2);
 assert.equal(await scalar('select count(*)::int from app_private.erasure_outbox'),0);
 for(const [table,col] of [['auth.users','id'],['profiles','id'],['auth.sessions','user_id'],['storage.objects','owner_id'],['rental_bookings','renter_id'],['notifications','actor_id']]){
  assert.deepEqual((await local.query('select '+col+' as id from '+table)).rows,[{id:b}]);
 }
 assert.deepEqual(await submit(b),[409,'review']);
 console.log('HTTP handler + restored fixture: owner with and without files, interrupted cleanup and protected booking passed');
}
