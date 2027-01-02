import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkHealth} from '../../scripts/check-public-health.mjs';
const request=async url=>new Response(readFileSync(url.pathname==='/'?'index.html':url.pathname.slice(1)),{headers:{'Content-Type':url.pathname==='/'?'text/html':'application/javascript'}});
assert.match(await checkHealth(request),/global-v/);
await assert.rejects(checkHealth(async()=>new Response('',{status:503})),/response/);
await assert.rejects(checkHealth(async url=>url.pathname==='/sw.js'?new Response('old',{headers:{'Content-Type':'application/javascript'}}):request(url)),/release/);
await assert.rejects(checkHealth(async()=>new Response('<html>',{headers:{'Content-Type':'text/html'}})),/shell/);
console.log('Health checks passed for local shell, HTTP failure, stale worker and incomplete HTML');
