import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const origin='https://rent-share-preview2.pages.dev';
let handler,owner='actor',payload,failing=false,seen=[],logs=[];
const auth={auth:{getUser:async()=>({data:{user:owner?{id:owner}:null}})},
 from(t){assert.equal(t,'luma_crm_admins');return {select(){return this},eq(){return this},maybeSingle:async()=>({data:null})}}};
const service={from(t){
 seen.push(t);if(failing)throw new Error('PRIVATE_TEST_VALUE');
 return {select(){return this},eq(){return this},gte:async()=>({count:0}),insert:async row=>{payload=row;return {}}};
}};
const context={Response,console:{warn:(...v)=>logs.push(v),error:(...v)=>logs.push(v)},
 Deno:{env:{get:k=>k},serve:f=>handler=f},createClient:(_,key)=>key==='SUPABASE_SERVICE_ROLE_KEY'?service:auth};
const load=name=>{
 const src=readFileSync('supabase/functions/'+name+'/index.ts','utf8').replace(/^import .*$/gm,'');
 vm.runInNewContext(stripTypeScriptTypes(src),{...context});
};
const req=(token,body,from=origin)=>handler(new Request(origin,{method:'POST',headers:{origin:from,authorization:token,'content-type':'application/json'},body:JSON.stringify(body)}));
const body={event_name:'login',session_id:'synthetic-123456789',page_path:'/person/private',referrer_host:'example.test',metadata:{source:'auth',entity_id:'123456789',brand:'test@example.test',destination:'not for tracking'}};
load('luma-analytics');
assert.equal((await req('',body,'https://other.example')).status,403);
assert.equal((await req('',{...body,page_path:'/?token=synthetic'})).status,400);
assert.equal((await req('',body)).status,401);
assert.deepEqual(seen,[]);
assert.equal((await req('Bearer valid',body)).status,200);
assert.equal(payload.user_id,'actor');assert.equal(payload.page_path,'/');assert.equal(payload.referrer_host,null);
assert.deepEqual({...payload.metadata},{source:'auth'});assert(seen.every(t=>t==='luma_analytics_events'));
owner=null;payload=null;assert.equal((await req('Bearer stale',body)).status,401);assert.equal(payload,null);
owner='actor';failing=true;
const failure=await req('Bearer valid',body);
assert.equal(failure.status,500);assert.equal(failure.headers.get('cache-control'),'no-store');
assert(!JSON.stringify(logs).includes('PRIVATE_TEST_VALUE'));assert(!(await failure.text()).includes('PRIVATE_TEST_VALUE'));
seen=[];owner='non-admin';
for(const name of ['luma-crm-dashboard','luma-crm-assistant']){
 load(name);
 assert.equal((await req('',{})).status,401);
 assert.equal((await req('Bearer normal',{})).status,403);
 assert.deepEqual(seen,[]);
}
console.log('Luma metrics minimization, session isolation, generic errors and CRM non-admin gates passed locally');
