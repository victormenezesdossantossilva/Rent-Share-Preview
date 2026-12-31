import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
await db.exec(`
 create role anon;create role authenticated;create role service_role bypassrls;
 create table push_delivery_attempts(id uuid primary key default gen_random_uuid(),notification_id uuid,user_id uuid,subscription_id uuid,status text,opened_at timestamptz,delivered_at timestamptz,updated_at timestamptz);
 create table push_delivery_events(notification_id uuid,user_id uuid,subscription_id uuid,provider text,event_type text, metadata jsonb);
 insert into push_delivery_attempts(status) values('sent');
`);
await db.exec(readFileSync('supabase/migrations/20261229181411_swapstay_scoped_push_receipts.sql','utf8'));
const context={crypto,TextEncoder,Response,URL,console:{error(){},info(){}},Deno:{env:{get(){}},serve:fn=>handler=fn},createClient:()=>admin};
let handler,saved,body,subscribed,attempt,preference,provider,count,failedStorage;
let linkedPost;
const admin={
 async rpc(name,args){
  assert.equal(name,'consume_push_receipt');
  await db.query('select consume_push_receipt($1,$2)',[args.p_hash,args.p_event]);
  return {};
 },
 from(table){
  let value,verb;
  const chain=new Proxy({}, {get(_,name){
   if(name==='then')return (ok,fail)=>resolve().then(ok,fail);
   return arg=>{if(['insert','update','delete','upsert'].includes(name)){verb=name;value=arg}return chain};
  }});
  async function resolve(){
   if(table==='notifications')return {data:{id:'n',type:'message',user_id:'u',post_id:linkedPost===undefined?null:'p'},count};
   if(table==='posts')return linkedPost==='error'?{error:new Error('lookup failed')}:{data:linkedPost};
   if(table==='notification_preferences')return {data:preference};
   if(table==='push_config')return {data:{vapid_public:true,vapid_private:true}};
   if(table==='push_subscriptions'){
    if(verb==='delete')subscribed=false;
    return {data:subscribed?[{id:'s',endpoint:'https://fcm.googleapis.com/synthetic'}]:[]};
   }
   if(table==='push_delivery_attempts'){
    if(verb==='upsert'){attempt=value;return {data:{id:'a'}}}
    if(verb==='update')Object.assign(attempt,value);
    return {data:attempt?[attempt]:null};
   }
   if(table==='push_receipts'){
    if(failedStorage)return {error:true};
    saved=value;
    return {};
   }
   return {};
  }
  return chain;
 }
};
context.webpush={setVapidDetails(){},async sendNotification(_,raw){body=JSON.parse(raw);if(provider===410)throw {statusCode:410};return {statusCode:provider}}};
function edge(name,extra=''){
 const code=readFileSync('supabase/functions/'+name+'/index.ts','utf8').replace(/^import .*$/gm,'');
 return vm.runInNewContext(stripTypeScriptTypes(code)+extra,{...context});
}
edge('push-register');
const processOne=edge('push-dispatch',';processNotification');
async function send(status=201,opts={push_enabled:true},hasSub=true,limit=0){
 provider=status;subscribed=hasSub;attempt=undefined;body=null;preference=opts;count=limit;
 return (await processOne('n',null)).status;
}
for(const post of [null,{visibility:'private',author_id:'other'},{visibility:'draft',author_id:'other'}]){
 linkedPost=post;
 assert.equal(await send(),'post_unavailable');assert.equal(body,null);
}
linkedPost='error';await assert.rejects(send(),/lookup failed/);assert.equal(body,null);
linkedPost={visibility:'public',author_id:'other'};assert.equal(await send(),'provider_accepted');
linkedPost=undefined;
assert.equal(await send(201,{push_enabled:false}),'push_opt_out');
assert.equal(await send(201,null,false),'no_subscriptions');
assert.equal(await send(201,{push_enabled:true},true,5),'daily_limit');
for(const code of [404,410]){
 assert.equal(await send(code),'no_valid_devices');assert.equal(subscribed,false);
 assert.equal(attempt.status,'invalid_subscription');
}
assert.equal(await send(503),'retry_scheduled');
failedStorage=true;assert.equal(await send(),'provider_accepted');assert.ok(!body.receipts);
failedStorage=false;assert.equal(await send(),'provider_accepted');
assert.ok(body.receipts.delivered!==body.receipts.opened);
await db.query('insert into push_receipts select id,$1,$2,$3 from push_delivery_attempts',[saved.received_hash,saved.opened_hash,saved.expires_at]);
edge('push-track');
const post=async data=>handler({method:'POST',headers:new Headers(),json:async()=>data});
const events=async()=>(await db.query('select event_type from push_delivery_events order by event_type')).rows.map(x=>x.event_type);
assert.equal((await post({notification_id:'untrusted'})).status,401);
assert.equal((await post({receipt:'',event:'opened'})).status,400);
await post({receipt:body.receipts.delivered,event:'opened'});
assert.equal((await events()).length,0);
const hooks={},shown=[],navigated=[];
let offline=false,acks=0;
const self={location:{origin:'https://example.invalid'},addEventListener:(n,f)=>hooks[n]=f,
 registration:{showNotification:async(_,o)=>shown.push(o)},clients:{matchAll:async()=>[],openWindow:async u=>navigated.push(u)}};
vm.runInNewContext(readFileSync('sw.js','utf8'),{self,URL,AbortSignal,fetch:async(_,o)=>{
 assert.equal(o.credentials,'omit');acks++; if(offline)throw Error();return post(JSON.parse(o.body))
}});
async function fire(name,e){const tasks=[];hooks[name]({...e,waitUntil:p=>tasks.push(p)});await Promise.all(tasks)}
const push=()=>fire('push',{data:{json:()=>body}});
// A failed or pending display cannot be counted as a delivery.
const show=self.registration.showNotification;
let release;
self.registration.showNotification=()=>new Promise(resolve=>{release=resolve});
const pending=push();
await Promise.resolve();
assert.equal(acks,0);
assert.deepEqual(await events(),[]);
offline=true;release();await pending;offline=false;assert.equal(acks,1);
self.registration.showNotification=async()=>{throw Error('display rejected')};
await assert.rejects(push(),/display rejected/);
assert.equal(acks,1);
assert.deepEqual(await events(),[]);
self.registration.showNotification=show;
offline=true;await push();assert.equal(shown.length,1);assert.equal((await events()).length,0);
offline=false;await push();await push();
assert.deepEqual(await events(),['delivered']);
await fire('notificationclick',{notification:{data:shown.at(-1).data,close(){}}});
assert.equal(navigated.length,1);assert.ok(!navigated[0].includes(body.receipts.opened));
assert.deepEqual(await events(),['delivered','opened']);
assert.equal((await db.query("select count(*) n from push_delivery_attempts where opened_at is not null and delivered_at is not null and status='opened'")).rows[0].n,1);
await send();
await db.query("update push_receipts set received_hash=$1,expires_at=now()-interval '1 hour'",[saved.received_hash]);
await push();assert.deepEqual(await events(),['delivered','opened']);
await db.exec('set role authenticated');
await assert.rejects(db.query('select * from push_receipts'),/permission denied/);
await assert.rejects(db.query("select consume_push_receipt(null,'opened')"),/permission denied/);
await db.close();
console.log('Dispatch, SW, receipts, privileges OK');
