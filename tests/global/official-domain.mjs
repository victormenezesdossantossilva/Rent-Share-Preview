// Exercise the actual handlers without loading the SDK or contacting external services.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import vm from 'node:vm';

const official='https://swapstay.com.br';
const legacy='https://rent-share-preview2.pages.dev';
const preview='https://release-test.rent-share-preview2.pages.dev';
const endpoints={
  'luma-analytics':400, 'luma-crm-assistant':401, 'luma-crm-dashboard':401, 'luma-intelligence':401,
  'swapstay-ai':401, 'swapstay-crm':401, 'swapstay-luma-visitor':400,
};
const acceptsPreview=new Set(['swapstay-ai','swapstay-crm','swapstay-luma-visitor']);
const denied=['null','https://swapstay.com.br.invalid','https://www.swapstay.com.br',
  'https://swapstay.com.br:8443','http://swapstay.com.br','https://swapstay.com.br@other.test'];
let count=0;
for (const [name,status] of Object.entries(endpoints)) {
  let handler;
  const source=readFileSync('supabase/functions/'+name+'/index.ts','utf8').replace(/^import .*$/gm,'');
  vm.runInNewContext(stripTypeScriptTypes(source),{
    Response, URL, Deno:{env:{get:key=>key},serve:fn=>{handler=fn;}},
  });
  const expectOrigin=async (origin,allowed,method)=>{
    const request=new Request('https://local.invalid/',{
      method,headers:{origin,'content-type':'application/json','access-control-request-method':'POST'},
      body:method==='POST'?'{}':undefined
    });
    const response=await handler(request);
    const echoed=response.headers.get('access-control-allow-origin');
    const label=[name,method,origin].join(' ');
    assert.match(response.headers.get('vary')||'',/\borigin\b/i,label);
    assert.notEqual(echoed,'*',label);
    if (allowed) {
      assert.equal(echoed,origin,label);
      if (method==='OPTIONS') {
        assert.equal(response.status,200,label);
        assert.match(response.headers.get('access-control-allow-methods'),/\bPOST\b/,label);
        assert.match(response.headers.get('access-control-allow-headers'),/\bauthorization\b/i,label);
      } else {
        // An empty body must still fail normal session or input checks.
        assert.equal(response.status,status,label);
      }
    } else {
      assert.notEqual(echoed,origin,label);
      if (method==='POST') assert.ok([401,403].includes(response.status),label);
    }
    count++;
  };
  await Promise.all([official,legacy,preview,...denied].flatMap(origin=>
    ['OPTIONS','POST'].map(method=>expectOrigin(origin,
      origin===official || origin===legacy || (origin===preview && acceptsPreview.has(name)),method))));
}
console.log(count+' simulated requests passed for '+Object.keys(endpoints).length+' functions');
