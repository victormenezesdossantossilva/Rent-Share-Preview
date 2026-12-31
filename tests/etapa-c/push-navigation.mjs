// Exercise notification clicks in a worker context. No real push or outbound requests.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const site='https://swapstay.com.br',previous='https://rent-share-preview2.pages.dev';
const id='00000000-0000-4000-8000-000000000007';
const source=readFileSync('sw.js','utf8');
async function click(url,{origin=site,open=false}={}){
 const handlers={},windows=[],events=[],requests=[];
 const self={location:{origin},addEventListener:(name,fn)=>handlers[name]=fn,clients:{
  matchAll:async()=>open?[{url:origin+'/path',focus:async()=>events.push('focus'),
    navigate:async target=>windows.push(target),postMessage:()=>events.push('message')}]:[],
  openWindow:async target=>windows.push(target)
 }};
 vm.runInNewContext(source,{self,URL,AbortSignal,fetch:async(_,options)=>requests.push(JSON.parse(options.body))});
 const pending=[];
 handlers.notificationclick({notification:{data:{url,notificationId:id,openReceipt:'synthetic-receipt'},close:()=>events.push('closed')},
   waitUntil:t=>pending.push(t)});
 await Promise.all(pending);
 assert.deepEqual(events,open?['closed','focus']:['closed']);
 assert.deepEqual(requests,[{event:'opened',receipt:'synthetic-receipt'}]);
 assert.equal(windows.length,1);
 return windows[0];
}
for(const open of [true,false]){
 for(const route of ['openChat='+id,'openListing='+id,'openNotifications=1']){
  const dest=site+'/?'+route;
  assert.equal(await click(previous+'/?'+route,{open}),dest);
  assert.equal(await click('/?'+route,{open}),dest);
  assert.equal(await click(dest,{open}),dest);
  assert.equal(await click(previous+'/?'+route,{open,origin:previous}),previous+'/?'+route);
 }
}
for(const url of ['https://example.invalid/?openNotifications=1',previous+'.example.invalid/?openNotifications=1',
 previous+'/?openChat=bad%2Fid',previous+'/?openNotifications=1&openListing='+id,previous+'/?openNotifications=1#other',
 previous+'/other?openNotifications=1',previous+'/?openNotifications=1&value=extra',previous+'/?unknown=1',
 previous+'/?openChat=',previous+'/?openNotifications=0','http://rent-share-preview2.pages.dev/?openNotifications=1']){
 assert.equal(await click(url),site+'/');
}
assert.equal(await click(previous+'/?openNotifications=1',{origin:'https://other.invalid'}),'https://other.invalid/');
console.log('Push navigation passed for legacy, relative and official targets, with and without a running window');
