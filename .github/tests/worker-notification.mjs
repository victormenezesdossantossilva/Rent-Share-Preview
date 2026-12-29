import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const handlers={},received=[];
const self={addEventListener:(event,fn)=>handlers[event]=fn,
 registration:{showNotification:async(title,options)=>received.push({title,options})}};
vm.runInNewContext(fs.readFileSync('sw.js','utf8'),{self,URL});
for(const type of ['message','follow','like','comment','story_like','story_comment','exchange_request','exchange_status','rental_request','rental_status']){
 let pending;
 handlers.push({data:{json:()=>({title:'SwapStay',body:type,notificationId:type,url:'/'})},waitUntil:p=>pending=p});
 await pending;
 assert.equal(received.at(-1).options.data.notificationId,type);
 assert.equal(received.at(-1).options.body,type);
}
assert.equal(received.length,10);
console.log('10 Web Push payloads rendered');
