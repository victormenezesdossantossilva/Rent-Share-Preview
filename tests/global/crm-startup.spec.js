// Use the same bundled SDK as the site, with invented users and no outbound traffic.
import {test,expect} from '@playwright/test';
const base=process.env.SWAPSTAY_BASE_URL;
if(!base||new URL(base).hostname!=='127.0.0.1')throw Error('Loopback only');
const member='11111111-1111-4111-8111-111111111111';
const stranger='22222222-2222-4222-8222-222222222222';
const storageKey='sb-zefkspyjhpdcsqtyobck-auth-token';
const session=(id,expiry)=>({
 access_token:'e30.'+Buffer.from(JSON.stringify({sub:id,aal:'aal1',exp:expiry})).toString('base64url')+'.dGVzdA',
 expires_at:expiry,expires_in:3600,refresh_token:'fictional-refresh',token_type:'bearer',
 user:{id,email:'local@example.invalid',user_metadata:{},app_metadata:{provider:'email'}}
});
async function visit(page,mode){
 const now=Math.floor(Date.now()/1000),who=mode==='member'?stranger:member;
 const history=[];
 const start=session(who,now+(mode==='renew'?-120:3600));
 if(mode!=='none')await page.addInitScript(({key,start})=>localStorage.setItem(key,JSON.stringify(start)),{key:storageKey,start});
 await page.routeWebSocket('**/*',ws=>ws.close());
 await page.route('**/*',async r=>{
  const req=r.request(),url=new URL(req.url()),p=url.pathname;
  if(url.origin===base)return r.continue();
  if(!url.hostname.endsWith('.supabase.co'))return r.abort();
  const headers={'access-control-allow-origin':base,'access-control-allow-methods':'GET, POST, OPTIONS',
   'access-control-allow-headers':req.headers()['access-control-request-headers']||'*'};
  if(req.method()==='OPTIONS')return r.fulfill({status:204,headers});
  const send=(json,status=200)=>r.fulfill({json,status,headers});
  history.push(p);
  if(p==='/auth/v1/token')return send(session(who,now+3600));
  if(p==='/auth/v1/user')return send(start.user);
  if(p==='/rest/v1/luma_crm_admins'){
   if(mode==='error')return send({message:'private backend error'},403);
   if(mode==='switch')await page.evaluate(({key,next})=>localStorage.setItem(key,JSON.stringify(next)),{key:storageKey,next:session(stranger,now+3600)});
   const match=url.searchParams.get('user_id')==='eq.'+member;
   return send(match?[{user_id:mode==='wrong'?stranger:member}]:[]);
  }
  if(p.startsWith('/functions/'))return send({metrics:{}});
  return send([]);
 });
 await page.goto(base+'/luma-crm.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#status').classList.contains('hidden')||document.querySelector('#status').classList.contains('error'),null,{timeout:12000});
 return history;
}
for(const mode of ['saved','renew'])test('CRM opens for a verified administrator after SDK startup: '+mode,async({page})=>{
 const calls=await visit(page,mode);
 expect(calls).toContain('/rest/v1/luma_crm_admins');
 if(mode==='renew')expect(calls).toContain('/auth/v1/token');
 await expect(page.locator('#app')).toBeVisible();
});
for(const mode of ['member','wrong','switch','none','error'])test('CRM refuses without a matching verified account: '+mode,async({page})=>{
 const calls=await visit(page,mode);
 await expect(page.locator('#app')).toBeHidden();
 expect(calls.filter(p=>!['/rest/v1/luma_crm_admins','/auth/v1/user','/auth/v1/token'].includes(p))).toEqual([]);
 if(mode!=='none')expect(calls).toContain('/rest/v1/luma_crm_admins');
 if(mode==='none')await expect(page.locator('#status a')).toHaveAttribute('href','/?login=1');
 if(mode==='member')await expect(page.locator('#status')).toContainText('administrativa autorizada');
 if(mode==='error')await expect(page.locator('#status')).toContainText('Confira a conexão');
 await expect(page.locator('#status button')).toHaveText('Verificar acesso novamente');
 await expect(page.locator('body')).not.toContainText('private backend error');
});
