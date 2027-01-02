import {test,expect} from '@playwright/test';
test('CRM operation switches confirm, refresh state and clear on owner change',async({page})=>{
 await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:8177/')?route.continue():route.abort());
 await page.goto('http://127.0.0.1:8177/robots.txt');
 await page.evaluate(async()=>{
  const doc=new DOMParser().parseFromString(await (await fetch('/luma-crm.html')).text(),'text/html');
  document.body.replaceChildren(doc.querySelector('#releaseControls'));
  window.trail=[];
  const db={auth:{onAuthStateChange(fn){window.end=fn}},rpc:async(name,p)=>{
   window.trail.push([name,p]);
   return {data:{flags:{rentals:!!p.p_enabled},history:[]}};
  }};
  const m=await import('/operations-console.js');
  m.bindOperations(document.querySelector('details'),db,'qa');
 });
 await page.locator('summary').click();
 page.once('dialog',d=>d.accept());
 await page.getByRole('button',{name:/Novas reservas/}).click();
 await expect(page.getByRole('button',{name:/Novas reservas/})).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>trail[1])).toEqual(['release_console',{p_expected:false,p_enabled:true,p_feature:'rentals'}]);
 await page.evaluate(()=>window.end('SIGNED_OUT',null));
 await expect(page.locator('details')).toBeHidden();
 await expect(page.locator('[data-switches] button')).toHaveCount(0);
});

test('security center only verifies the owner and clears enrollment on account change',async({page})=>{
 await page.goto('http://127.0.0.1:8177/robots.txt');
 await page.evaluate(async()=>{
  const {mountSecurity}=await import('/traveler-security.js');
  const done=data=>Promise.resolve({data});
  window.calls=0;
  const auth={getSession:()=>done({session:{user:{id:'a'}}}),mfa:{listFactors:()=>done({all:[],totp:[]}),
   enroll:()=>done({id:'factor',totp:{qr_code:'data:image/svg+xml,%3Csvg/%3E'}}),
   challengeAndVerify:async({code})=>{window.calls++;return done({user:{id:'a'}})}}};
  mountSecurity(document.body,{auth},'a');
 });
 const start=async()=>{
  await page.locator('summary').click();
  await page.getByText('Consultar segurança').click();
  await page.getByText('Vincular autenticador').click();
  await expect(page.locator('img')).toHaveCount(1);
 };
 await start();
 await page.locator('input').fill('123');
 await page.getByText('Confirmar código').click();
 expect(await page.evaluate(()=>window.calls)).toBe(0);
 await page.locator('input').fill('123456');
 await page.getByText('Confirmar código').click();
 await expect(page.getByRole('status')).toHaveText('Segundo fator confirmado.');
 await expect(page.locator('img')).toHaveCount(0);
 await page.locator('summary').click();await start();
 await page.evaluate(()=>window.dispatchEvent(new Event('ss-account-change')));
 await expect(page.locator('details')).toHaveCount(0);
});
test('administrative timeout discards a late operations request and releases its subscription',async({page})=>{
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8177/')?r.continue():r.abort());
 await page.goto('http://127.0.0.1:8177/robots.txt');
 await page.evaluate(async()=>{
  const doc=new DOMParser().parseFromString(await (await fetch('/luma-crm.html')).text(),'text/html');
  document.body.replaceChildren(doc.querySelector('#releaseControls'));
  window.calls=0;window.released=0;window.allowed=false;
  const db={auth:{onAuthStateChange(){return {data:{subscription:{unsubscribe(){window.released++}}}}}},
   rpc:()=>{window.calls++;return new Promise(done=>window.finish=()=>done({data:{flags:{rentals:true}}}))}};
  const m=await import('/operations-console.js');
  window.dispose=m.bindOperations(document.querySelector('details'),db,'owner',()=>window.allowed);
 });
 await page.locator('summary').click();
 await page.locator('[data-refresh]').click();
 expect(await page.evaluate(()=>window.calls)).toBe(0);
 await page.evaluate(()=>window.allowed=true);
 await page.locator('[data-refresh]').click();
 await page.evaluate(()=>{window.dispose();window.dispose();window.finish()});
 await expect(page.locator('[data-switches] button')).toHaveCount(0);
 expect(await page.evaluate(()=>[window.calls,window.released])).toEqual([1,1]);
});
