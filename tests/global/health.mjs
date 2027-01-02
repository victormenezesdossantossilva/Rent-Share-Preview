import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkHealth} from '../../scripts/check-public-health.mjs';
const request=async url=>new Response(readFileSync(url.pathname==='/'?'index.html':url.pathname.slice(1)),{headers:{'Content-Type':url.pathname==='/'?'text/html':'application/javascript'}});
assert.match(await checkHealth(request),/global-v/);
await assert.rejects(checkHealth(async()=>new Response('',{status:503})),/response/);
await assert.rejects(checkHealth(async url=>url.pathname==='/sw.js'?new Response('old',{headers:{'Content-Type':'application/javascript'}}):request(url)),/release/);
await assert.rejects(checkHealth(async()=>new Response('<html>',{headers:{'Content-Type':'text/html'}})),/shell/);
console.log('Health checks passed for local shell, HTTP failure, stale worker and incomplete HTML');
const {runHealth}=await import('../../scripts/check-public-health.mjs');
let attempts=0,alerts=[];
const fail=async()=>{attempts++;throw Error('synthetic private error')};
const notify=message=>alerts.push(message);
assert.equal(await runHealth(fail,notify,async()=>{}),null);
assert.equal(attempts,3);assert.equal(alerts.length,1);assert.match(alerts[0],/^::error::/);
assert.ok(!alerts[0].includes('private'));
attempts=0;
assert.equal(await runHealth(async()=>attempts? 'ok':fail(),notify,async()=>{}),'ok');
assert.equal(alerts.length,1);
let paths=[];
await checkHealth(async(url,opts)=>{
 assert.equal(url.origin,'https://swapstay.com.br');assert.equal(url.searchParams.get('ss_health'),'1');
 assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.referrerPolicy,'no-referrer');
 paths.push(url.pathname);return request(url);
});
assert.deepEqual(paths,['/','/app.js','/sw.js']);
console.log('Persistent failure emitted one redacted alert. Transient failure recovered without alert.');
const full=async(url,opts)=>{
 assert.equal(url.origin,'https://swapstay.com.br');
 assert.equal(opts.credentials,'omit');
 assert.equal(url.searchParams.get('ss_health'),'1');
 if(url.pathname==='/manifest.webmanifest')return new Response(readFileSync('manifest.webmanifest'),{headers:{'Content-Type':'application/manifest+json; charset=utf-8'}});
 return request(url);
};
assert.match(await checkHealth(full,undefined,true),/global-v/);
for(const path of ['/auth-screens.20261227.js','/secondary-screens.js','/manifest.webmanifest']){
 const damaged=(url,opts)=>url.pathname===path?
  new Response('{}',{headers:{'Content-Type':path.endsWith('.js')?'text/javascript':'application/json'}}):full(url,opts);
 await assert.rejects(checkHealth(damaged,undefined,true),/release|manifest/);
}
console.log('Scheduled probe checks login, recovery, secondary screens and install manifest');
