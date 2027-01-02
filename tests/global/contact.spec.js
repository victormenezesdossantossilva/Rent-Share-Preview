import {test,expect} from '@playwright/test';
const base=process.env.SWAPSTAY_BASE_URL;
if(!base||new URL(base).hostname!=='127.0.0.1')throw Error('Loopback only');
async function setup(page,mode,lang='pt'){
 await page.setViewportSize({width:320,height:560});
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.goto(base+'/robots.txt');
 await page.evaluate(async({mode,lang})=>{
  const {mountContact,showBlocked}=await import('/contact-privacy.js');
  const qa=window.qa={owner:'a',calls:[],blocked:false,valid:true};
  const root=document.createElement('div');document.body.append(root);
  const db={auth:{getSession:async()=>({data:{session:{user:{id:qa.owner}}}})},rpc:async(name,params)=>{
   qa.calls.push([name,params]);
   if(name==='my_blocked_contacts'){
    const members=Array.from({length:26},(_,i)=>({member_id:'member-'+i,username:'<img onerror=1>'+i}));
    return {data:params.p_after?members.slice(25):members};
   }
   if(params.p_block!==null){
    if(mode==='pause')await new Promise(done=>qa.done=done);
    if(mode==='offline')return {error:{message:'PRIVATE_ERROR'}};
    qa.blocked=params.p_block;
   }
   return {data:qa.blocked};
  }};
  if(mode==='list')await showBlocked(root,db,'a',lang,()=>qa.valid);
  else{
   root.innerHTML='<button data-contact="b">DM</button><button data-follow="b" data-following="false">Follow</button>';
   mountContact(root,db,'a','b',lang,()=>qa.valid);
  }
 },{mode,lang});
}
test('profile block requires confirmation and toggles only after persisted status',async({page})=>{
 await setup(page,'ok');
 const toggle=page.getByRole('button',{name:'Bloquear contato'});
 page.once('dialog',d=>d.dismiss());await toggle.click();
 expect(await page.evaluate(()=>qa.calls.length)).toBe(1);
 page.once('dialog',d=>d.accept());await toggle.click();
 await expect(page.locator('[data-contact]')).toBeHidden();
 await expect(page.locator('[data-follow]')).toBeHidden();
 expect(await page.evaluate(()=>qa.calls[1])).toEqual(['my_contact_preference',{p_member:'b',p_block:true,p_expected_owner:'a'}]);
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'Desbloquear'}).click();
 await expect(page.locator('[data-contact]')).toBeVisible();
 await expect(page.locator('[data-follow]')).toBeVisible();
});
test('failed block gives neutral retry feedback without claiming success',async({page})=>{
 await setup(page,'offline','en');
 page.once('dialog',d=>d.accept());await page.getByText('Block contact').click();
 await expect(page.locator('body')).not.toContainText('PRIVATE_ERROR');
 await expect(page.locator('[data-contact]')).toBeVisible();
 await page.getByText('Check block status').click();
 await expect(page.getByText('Block contact')).toBeVisible();
});
test('late contact response does not change a new account',async({page})=>{
 await setup(page,'pause','es');
 page.once('dialog',d=>d.accept());await page.getByText('Bloquear contacto').click();
 await page.waitForFunction(()=>!!qa.done);
 await page.evaluate(()=>{qa.owner='b';qa.valid=false;qa.done()});
 await expect(page.locator('[data-contact]')).toBeVisible();
 await expect(page.getByText('Desbloquear')).toHaveCount(0);
});
test('blocked contacts page does not interpret HTML and removes only the confirmed record',async({page})=>{
 await setup(page,'list');
 await expect(page.locator('li')).toHaveCount(25);
 await expect(page.locator('img')).toHaveCount(0);
 await page.getByText('Ver mais').click();
 await expect(page.locator('li')).toHaveCount(26);
 expect(await page.evaluate(()=>qa.calls[1][1].p_after)).toBe('member-24');
 page.once('dialog',d=>d.accept());await page.getByText('Desbloquear').first().click();
 await expect(page.locator('li')).toHaveCount(25);
 expect(await page.evaluate(()=>qa.calls.at(-1)[1].p_member)).toBe('member-0');
});
