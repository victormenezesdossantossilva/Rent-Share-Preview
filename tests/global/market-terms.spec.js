import {test,expect} from '@playwright/test';
const base=process.env.SWAPSTAY_BASE_URL;
if(!base||new URL(base).hostname!=='127.0.0.1')throw Error('Loopback only');
async function setup(page,mode,lang='pt'){
 await page.setViewportSize({width:320,height:560});
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.goto(base+'/robots.txt');
 await page.evaluate(async({mode,lang})=>{
  const {mountMarketTerms}=await import('/market-terms.js');
  const qa=window.qa={owner:'a',submissions:[],accepted:null};
  const db={auth:{getSession:async()=>({data:{session:{user:{id:qa.owner}}}})},rpc:async(name,args)=>{
   if(name==='my_market_terms')return {data:mode==='empty'?null:{subject:'a',version:'v2',terms:'<img src=x>Test only',cancellation:'Example cancellation',responsibilities:'Fixture roles',accepted:qa.accepted}};
   if(name!=='confirm_market_terms')throw Error('wrong RPC');
   qa.submissions.push(args);
   if(mode==='wait')await new Promise(done=>qa.finish=done);
   if(mode==='changed')return {error:{message:'PRIVATE_ERR'}};
   qa.accepted='2027-01-01T10:00:00Z';return {data:qa.accepted};
  }};
  mountMarketTerms(document.body,db,'a',lang,()=>qa.owner==='a');
 },{mode,lang});
 await page.locator('summary').click();
}
test('versioned terms require an explicit choice and block a duplicate submission',async({page})=>{
 await setup(page,'wait');
 await expect(page.locator('img')).toHaveCount(0);
 await expect(page.locator('body')).toContainText('Example cancellation');
 await expect(page.locator('body')).toContainText('Fixture roles');
 await expect(page.locator('button')).toBeDisabled();
 await page.getByRole('checkbox').check();
 await page.locator('button').click();
 await page.locator('form').evaluate(form=>form.requestSubmit());
 await page.waitForFunction(()=>!!qa.finish);
 expect(await page.evaluate(()=>qa.submissions)).toEqual([{p_expected_owner:'a',p_version:'v2'}]);
 await page.evaluate(()=>qa.finish());
 await expect(page.getByRole('status')).toContainText('Aceite registrado');
 await page.locator('summary').click();await expect(page.locator('p')).toHaveCount(1);
 await page.locator('summary').click();
 await expect(page.getByRole('status')).toContainText('Aceite registrado');
 await expect(page.locator('button')).toHaveCount(0);
});
test('missing publication shows no acceptance option',async({page})=>{
 await setup(page,'empty','en');
 await expect(page.getByRole('status')).toContainText('No version');
 await expect(page.getByRole('checkbox')).toHaveCount(0);
});
test('terms changed during reading require a fresh unchecked choice',async({page})=>{
 await setup(page,'changed','es');
 await page.getByRole('checkbox').check();await page.locator('button').click();
 await expect(page.getByRole('status')).toContainText('No se pudo confirmar');
 await expect(page.locator('body')).not.toContainText('PRIVATE_ERR');
 await page.locator('summary').click();await page.locator('summary').click();
 await expect(page.getByRole('checkbox')).not.toBeChecked();
});
test('account change during acceptance never shows an old receipt',async({page})=>{
 await setup(page,'wait');
 await page.getByRole('checkbox').check();await page.locator('button').click();
 await page.waitForFunction(()=>!!qa.finish);
 await page.evaluate(()=>{qa.owner='b';window.dispatchEvent(new Event('ss-account-change'));qa.finish()});
 await expect(page.locator('details')).toHaveCount(0);
});
test('week readiness uses the returned owner and week, without treating it as a reservation',async({page})=>{
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.goto(base+'/robots.txt');
 await page.evaluate(async()=>{
  const {attachWeekChecks}=await import('/market-terms.js');
  document.body.innerHTML='<article class="week-period-card"><div class="week-period-info"></div><button data-publishweek="w"></button></article>';
  const qa=window.qa={answer:{week:'w',subject:'a',cleared:false}};
  const db={rpc:async(name,args)=>{
   if(name!=='my_week_readiness'||args.p_week!=='w')throw Error('wrong RPC');
   return {data:qa.answer};
  }};
  for(let i=0;i<2;i++)attachWeekChecks(document.body,db,'a','pt',()=>true);
 });
 const button=page.locator('[data-week-rights]'),notice=page.getByRole('status');
 await expect(button).toHaveCount(1);
 await button.click();await expect(notice).toContainText('pendente');
 await page.evaluate(()=>qa.answer.cleared=true);
 await button.click();await expect(notice).toContainText('Direitos validados');
 await page.evaluate(()=>qa.answer.subject='b');
 await button.click();await expect(notice).toContainText('Não foi possível');
});
