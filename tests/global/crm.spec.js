import {test,expect} from '@playwright/test';
const base=process.env.SWAPSTAY_BASE_URL;
if(!base||new URL(base).hostname!=='127.0.0.1')throw Error('CRM fixtures require loopback');
async function setup(page,file,admin=true){
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(admin=>{
  const traveler={id:'abc',full_name:'Pessoa Teste'};
  const qa=window.qa={user:{id:'a'},admin,consent:true,revoked:null,listeners:[],calls:[],channels:0};
  const ok=data=>Promise.resolve({data});
  const db={
   auth:{onAuthStateChange(fn){qa.listeners.push(fn);return {data:{subscription:{unsubscribe(){qa.listeners=qa.listeners.filter(x=>x!==fn)}}}}},
    getUser:()=>qa.stall?new Promise(resolve=>qa.finish=()=>resolve({data:{user:qa.user}})):ok({user:qa.user}),getSession:()=>ok({session:{user:qa.user}})},
   channel(){qa.channels++;return {on(){return this},subscribe(){return this}}},
   removeChannel(){qa.channels--},
   from(name){
    if(name!=='luma_crm_admins')qa.calls.push(name);
    const rows={profiles:[traveler],luma_travel_profiles:[{user_id:'abc',travel_preferences:{travel:{dream_destination:'Canela'}}}],
     luma_personalization_consents:[{user_id:'abc',consented:qa.consent,revoked_at:qa.revoked}]};
    return {select(){return this},eq(){return this},order(){return this},limit(){return ok([])},
     range(){return ok(rows[name]||[])},maybeSingle:()=>ok(qa.admin?{user_id:qa.user.id}:null)};
   },
   functions:{invoke(name,{body}){qa.calls.push(body.action);return ok({customers:[traveler],admin_directives:[{title:'Pessoa Teste',enabled:true}],metrics:{}})}}
  };
  window.supabase={createClient:()=>db};
 },admin);
 await page.route('**/*',r=>{
  const url=new URL(r.request().url());
  if(url.origin!==base)return r.abort();
  if(url.pathname.startsWith('/assets/vendor/supabase'))return r.fulfill({body:'',contentType:'application/javascript'});
  return r.continue();
 });
 await page.goto(base+'/'+file+'.html');
 return errors;
}
for(const file of ['admin-crm','luma-crm','luma-intelligence']){
 test(file+' refuses unprivileged sessions before any private read',async({page})=>{
  const errors=await setup(page,file,false);
  await expect(page.locator('body')).toContainText('administrativa autorizada');
  expect(await page.evaluate(()=>qa.calls)).toEqual([]);
  expect(errors).toEqual([]);
 });
 test(file+' drops visible details and subscriptions on account change',async({page})=>{
  const errors=await setup(page,file);
  await expect(page.locator('body')).toContainText('Pessoa Teste');
  await page.evaluate(()=>{qa.user={id:'b'};qa.listeners.forEach(fn=>fn('SIGNED_IN',{user:qa.user}))});
  await expect(page.getByRole('alert')).toContainText('Sessão administrativa encerrada');
  await expect(page.locator('body')).not.toContainText('Pessoa Teste');
  expect(await page.evaluate(()=>qa.channels)).toBe(0);
  expect(errors).toEqual([]);
 });
}
test('CRM clears denied and revoked preferences including selected detail',async({page})=>{
 const errors=await setup(page,'luma-crm');
 await page.locator('.lead').click();
 await expect(page.locator('#detail')).toContainText('Canela');
 await page.evaluate(()=>{qa.revoked='2026-12-30'});
 await page.locator('#refresh').click();
 await expect(page.locator('#detail')).not.toContainText('Canela');
 await expect(page.locator('#leads')).not.toContainText('Canela');
 await page.evaluate(()=>{qa.revoked=null;qa.consent=false});
 await page.locator('#refresh').click();
 await expect(page.locator('#detail')).toContainText('sem autorização');
 expect(await page.evaluate(()=>qa.calls.filter(x=>x==='client_activity').length)).toBe(1);
 expect(errors).toEqual([]);
});
test('CRM hides while backgrounded and refuses a revoked admin on return',async({page})=>{
 const errors=await setup(page,'luma-crm');
 await expect(page.locator('#leads')).toContainText('Pessoa Teste');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))});
 await expect(page.locator('#app')).toBeHidden();
 await page.evaluate(()=>{qa.admin=false;delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
 await expect(page.locator('body')).toContainText('Sessão administrativa encerrada');
 await expect(page.locator('#app')).toHaveCount(0);
 expect(errors).toEqual([]);
});
test('CRM signals inconsistent releases and recovery without sending credentials',async({page})=>{
 const errors=await setup(page,'luma-crm');
 const panel=page.locator('#siteHealth');
 await expect(panel.getByRole('status')).toContainText('Site disponível');
 const bad=route=>route.fulfill({contentType:'application/javascript',body:'obsolete'});
 await page.route('**/sw.js?ss_health=1',bad);
 await panel.getByRole('button').click();
 await expect(panel.getByRole('alert')).toContainText('divergentes');
 await page.unroute('**/sw.js?ss_health=1',bad);
 await panel.getByRole('button').click();
 await expect(panel.getByRole('status')).toContainText('restabelecido');
 await expect(panel.getByRole('alert')).toHaveCount(0);
 expect(errors).toEqual([]);
});
test('CRM export preserves quoted text and neutralizes formula prefixes',async({page})=>{
 await setup(page,'admin-crm');
 const values=await page.evaluate(()=>['=1',' \t+2','@TEST','"casa"','neve'].map(SwapStayCrm.csv));
 expect(values).toEqual(['"\'=1"','"\' \t+2"','"\'@TEST"','"""casa"""','"neve"']);
});
test('a hung CRM recheck expires and its late reply cannot restore the private page',async({page})=>{
 await page.clock.install();
 const errors=await setup(page,'luma-crm');
 await expect(page.locator('#leads')).toContainText('Pessoa Teste');
 await page.evaluate(()=>{
  qa.stall=true;
  qa.listeners.forEach(fn=>fn('TOKEN_REFRESHED',{user:qa.user}));
 });
 await expect(page.locator('#app')).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>!!qa.finish)).toBe(true);
 await page.clock.fastForward(10100);
 await expect(page.locator('body')).toContainText('Sessão administrativa encerrada');
 await page.evaluate(()=>qa.finish());
 await expect(page.locator('#app')).toHaveCount(0);
 expect(await page.evaluate(()=>[qa.channels,qa.listeners.length])).toEqual([0,0]);
 expect(errors).toEqual([]);
});
test('CRM revalidates a same-account sign-in and a frozen tab before revealing data',async({page})=>{
 const errors=await setup(page,'admin-crm');
 await expect(page.locator('body')).toContainText('Pessoa Teste');
 await page.evaluate(()=>{
  qa.stall=true;
  qa.listeners.forEach(fn=>fn('SIGNED_IN',{user:qa.user}));
 });
 await expect(page.locator('body')).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>!!qa.finish)).toBe(true);
 await page.evaluate(()=>{qa.stall=false;qa.finish()});
 await expect(page.locator('body')).toBeVisible();
 await page.evaluate(()=>document.dispatchEvent(new Event('freeze')));
 await expect(page.locator('body')).toBeHidden();
 await page.evaluate(()=>{qa.admin=false;document.dispatchEvent(new Event('resume'))});
 await expect(page.locator('body')).toContainText('Sessão administrativa encerrada');
 await expect(page.locator('body')).not.toContainText('Pessoa Teste');
 expect(errors).toEqual([]);
});
