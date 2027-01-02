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
