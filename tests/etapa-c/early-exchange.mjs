import {PGlite} from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const db=new PGlite();
const sqlPath=process.env.EARLY_SQL || 'supabase/migrations/'+fs.readdirSync('supabase/migrations').find(f=>f.endsWith('_scoped_early_exchange_confirmation.sql'));
await db.exec(`
create role authenticated;
create role anon;
create schema app_private;
create schema auth;
grant usage on schema app_private,auth to authenticated;
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('qa.viewer',true),'')::uuid$$;
create table public.listings(id uuid primary key, owner_id uuid, week_id uuid);
create table public.exchange_requests(id uuid primary key,status text,listing_id uuid,requester_id uuid,offered_week_id uuid,completed_at timestamptz);
create table app_private.user_identity(user_id uuid primary key);
create table app_private.exchange_completion_confirmations(request_id uuid,user_id uuid,primary key(request_id,user_id));
create function app_private.lock_marketplace_weeks(uuid[]) returns void language plpgsql as $$begin return;end;$$;
`);
await db.exec(fs.readFileSync(sqlPath,'utf8'));
const [a,b,c,l,w,e,other]=Array.from({length:7},()=>crypto.randomUUID());
const run=(q,params=[])=>db.query(q,params);
await run('insert into listings values($1,$2,$3)',[l,b,w]);
await run("insert into exchange_requests values($1,'accepted',$2,$3,null,null),($4,'accepted',$2,$3,null,null)",[e,l,a,other]);
await run("insert into app_private.early_exchange_tests(request_id,requester_id,owner_id,listing_id,week_id,expires_at) values($1,$2,$3,$4,$5,now()+interval '24 hours')",[e,a,b,l,w]);
const vote=async(actor,confirm=true,id=e)=>{
 await db.exec('set role authenticated');
 try{
  await run("select set_config('qa.viewer',$1,false)",[actor]);
  return (await run('select public.check_early_exchange($1,$2) s',[id,confirm])).rows[0].s;
 }finally{await db.exec('reset role')}
};
await db.exec('set role anon');
await assert.rejects(run('select public.check_early_exchange($1,true)',[e]),/permission denied/);
await db.exec('set role authenticated');
await assert.rejects(run('select * from app_private.early_exchange_tests'),/permission denied/);
await db.exec('reset role');
await assert.rejects(vote(''),/authentication_required/);
await run('insert into app_private.user_identity values ($1)',[a]);
assert.equal(await vote(a),'unavailable');
await run('insert into app_private.user_identity values ($1),($2)',[b,c]);
assert.equal(await vote(c),'unavailable');
assert.equal(await vote(a,true,other),'unavailable');
for(const state of ['cancelled','rejected','pending']){
 await run('update exchange_requests set status=$1',[state]);
 assert.equal(await vote(a),'unavailable');
}
await db.exec("update exchange_requests set status='accepted'");
await run('update listings set owner_id=$1',[c]);assert.equal(await vote(a),'unavailable');
await run('update listings set owner_id=$1',[b]);assert.equal(await vote(a,false),'ready');
assert.equal(await vote(a),'waiting');assert.equal(await vote(a),'waiting');
assert.equal((await run('select count(*) n from app_private.exchange_completion_confirmations')).rows[0].n,0);
await db.exec("update app_private.early_exchange_tests set starts_at=now()-interval '2 hours',expires_at=now()-interval '1 hour'");
assert.equal(await vote(b),'unavailable');
assert.equal((await run('select count(completed_at) n from exchange_requests')).rows[0].n,0);
await db.exec("update app_private.early_exchange_tests set starts_at=now(),expires_at=now()+interval '24 hours',requester_confirmed_at=null");
assert.equal(await vote(b),'waiting');
assert.equal(await vote(a),'completed');assert.equal(await vote(b),'completed');
assert.equal((await run('select count(completed_at) n from exchange_requests')).rows[0].n,1);
assert.equal((await run('select count(*) n from app_private.exchange_completion_confirmations')).rows[0].n,2);
await db.close();
const s=fs.readFileSync('secondary-screens.js','utf8');
const fn=s.slice(s.indexOf('const criticalActionLocks'),s.indexOf('function stopTripsRealtime'))+s.slice(s.indexOf('async function confirmExchangeCompletion'),s.indexOf('async function confirmRentalCompletion'));
for(const [state,ok,result,msg,expected] of [['unavailable',true,null,/fim das datas/,'probe,normal'],['ready',false,null,/^$/,'probe'],['ready',true,'waiting',/Falta/,'probe,confirm'],['waiting',true,null,/Falta/,'probe'],['ready',true,'completed',/concluída/,'probe,confirm'],['ready',true,'unavailable',/não está/,'probe,confirm']]){
 let message='',calls=[];
 const act=vm.runInNewContext(fn+';confirmExchangeCompletion',{socialSession:0,user:{id:a},window:{confirm:()=>ok},go:()=>{},toast:m=>message=m,err:e=>{throw e},sb:{rpc:async(name,p)=>{
  if(name==='confirm_exchange_completion'){calls.push('normal');return {error:{message:'stay_not_finished_yet'}}}
  calls.push(p.p_confirm?'confirm':'probe');return {data:p.p_confirm?result:state}
 }}});
 await Promise.all([act(e),act(e)]);assert.match(message,msg);assert.equal(calls.join(','),expected);
}
console.log('Scoped completion, roles, expiry, both confirmations and UI OK');
