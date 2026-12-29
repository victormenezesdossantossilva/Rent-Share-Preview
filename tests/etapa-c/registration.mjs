import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync('secondary-screens.js','utf8');
let calls,refresh,results,switched;
const owner='tester',session=()=>({data:{session:{user:{id:owner},access_token:crypto.randomUUID()}}});
const api=vm.runInNewContext(src.slice(src.indexOf('function withPushTimeout'),src.indexOf('let pushRegistrationTask'))+';({registerPushDevice,syncPushSubscription})',{
 SUPA_URL:'https://example.invalid',SUPA_KEY:undefined,user:{id:owner},navigator:{},setTimeout,clearTimeout,AbortSignal,
 sb:{auth:{getSession:async()=>session(),refreshSession:async()=>{refresh++;return switched?{data:{session:{user:{id:'other'}}}}:session()}}},
 fetch:async()=>{calls++;const status=results.shift();return Response.json(status===200?{registered:true}:{error:'endpoint_gone'},{status})}
});
for(const [sequence,expected,renew,fail,changed] of [[[200],1,0,false],[ [401,200],2,1,false],[[401,401],2,1,true],[[401],1,1,true,true],[[503],1,0,true]]){
 results=sequence;calls=refresh=0;switched=changed;
 const r=api.registerPushDevice({permission_state:'granted'});
 if(fail)await assert.rejects(r,renew?/Entre novamente/:/503/);else await r;
 assert.equal(calls,expected);assert.equal(refresh,renew);
}
for(const condition of ['expired','broken','gone','ok']){
 let removed=0,created=0;switched=false;results=condition==='gone'?[410,200]:[200];
 const valid={toJSON:()=>({endpoint:'https://example.invalid',keys:{auth:true,p256dh:true}})};
 const prior={...valid,unsubscribe:async()=>!!++removed};
 if(condition==='expired')prior.expirationTime=1;
 if(condition==='broken')prior.toJSON=()=>({});
 await api.syncPushSubscription({getSubscription:async()=>prior,subscribe:async()=>{created++;return valid}},null,owner,'browser');
 assert.equal(created,condition==='ok'?0:1);assert.equal(removed,created);
}
console.log('Registration OK');
