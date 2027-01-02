import {test,expect} from '@playwright/test';
const base=process.env.SWAPSTAY_BASE_URL;
if(!base||new URL(base).hostname!=='127.0.0.1')throw Error('Loopback only');
async function setup(page,mode='ok',lang='pt'){
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.setViewportSize({width:320,height:540});
 await page.goto(base+'/robots.txt');
 await page.evaluate(async({mode,lang})=>{
  const {mountSecurity}=await import('/traveler-security.js');
  const user={id:'owner-a',email:'PRIVATE-DO-NOT-RETURN'};
  const qa=window.qa={user,mode,urls:0,calls:[],released:0};
  const make=URL.createObjectURL.bind(URL),drop=URL.revokeObjectURL.bind(URL);
  URL.createObjectURL=file=>{qa.urls++;return make(file)};
  URL.revokeObjectURL=url=>{qa.released++;drop(url)};
  const auth={getSession:async()=>({data:{session:{user:qa.user,access_token:'NEVER-RETURN-TOKEN'}}}),
   getUser:async()=>({data:{user:qa.user}}),
   mfa:{listFactors:async()=>({data:{all:[],totp:[]}})}};
  const db={auth,rpc:async(name,{p_section,p_after})=>{
   if(name!=='my_export_page')throw Error('unknown call');
   qa.calls.push([p_section,p_after]);
   const data={section:p_section,subject:user.id,next:null,items:[]};
   if(p_section==='profile')data.items=[{name:'Viajante fictício'}];
   if(p_section==='sent'){
    if(mode==='wait')await new Promise(done=>qa.done=done);
    if(mode==='other')data.subject='owner-b';
    if(mode==='failed')return {error:{message:'PRIVATE-DO-NOT-RETURN'}};
    if(!p_after||mode==='repeat'){
     data.items=Array.from({length:50},(_,i)=>({content:String(i)}));
     data.next='00000000-0000-4000-8000-000000000050';
    }else data.items=[{content:'última'}];
   }
   return {data};
  }};
  mountSecurity(document.body,db,user.id,lang);
 },{mode,lang});
 await page.locator('summary').click();
 await page.locator('button').click();
 return page.getByRole('button',{name:/Baixar meus dados|Download my data|Descargar mis datos/});
}
test('private JSON paginates, omits service metadata, expires and never persists in browser storage',async({page})=>{
 const button=await setup(page);
 page.once('dialog',d=>d.accept());
 const file=page.waitForEvent('download');
 await button.click();
 const download=await file;
 expect(download.suggestedFilename()).toMatch(/^swapstay-\d{4}-\d{2}-\d{2}\.json$/);
 let json='';
 for await(const chunk of await download.createReadStream())json+=chunk;
 const data=JSON.parse(json);
 expect(data.sent).toHaveLength(51);
 expect(data.sent.at(-1).content).toBe('última');
 expect(data.profile[0].name).toBe('Viajante fictício');
 expect(json).not.toMatch(/owner-a|PRIVATE-DO-NOT-RETURN|NEVER-RETURN-TOKEN/);
 expect(await page.evaluate(()=>[qa.calls.length,localStorage.length,sessionStorage.length])).toEqual([11,0,0]);
 await page.evaluate(()=>window.dispatchEvent(new Event('ss-account-change')));
 expect(await page.evaluate(()=>qa.released)).toBe(1);
});
for(const mode of ['other','failed','repeat'])test('export refuses an incomplete or wrong-account file '+mode,async({page})=>{
 const button=await setup(page,mode,'en');
 page.once('dialog',d=>d.accept());
 await button.click();
 await expect(page.getByRole('status')).toContainText('Copy incomplete');
 await expect(page.locator('body')).not.toContainText('PRIVATE-DO-NOT-RETURN');
 expect(await page.evaluate(()=>qa.urls)).toBe(0);
});
test('export cancels before loading and ignores delayed replies after switching accounts',async({page})=>{
 const button=await setup(page,'wait','es');
 page.once('dialog',d=>d.dismiss());
 await button.click();
 expect(await page.evaluate(()=>qa.calls.length)).toBe(0);
 page.once('dialog',d=>d.accept());
 await button.click();
 await page.waitForFunction(()=>!!qa.done);
 await page.evaluate(()=>{qa.user={id:'owner-b'};window.dispatchEvent(new Event('ss-account-change'));qa.done()});
 await expect(page.locator('details')).toHaveCount(0);
 expect(await page.evaluate(()=>[qa.urls,qa.calls.at(-1)[0]])).toEqual([0,'sent']);
});
