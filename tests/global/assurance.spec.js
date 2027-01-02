import {test,expect} from '@playwright/test';
const base=process.env.SWAPSTAY_BASE_URL;
if(!base||new URL(base).hostname!=='127.0.0.1')throw Error('Loopback only');
async function start(page,lang='pt'){
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.goto(base+'/robots.txt');
 await page.evaluate(async lang=>{
  const {requireAuthenticator}=await import('/traveler-security.js');
  const user={id:'a',factors:[{id:'f1',factor_type:'totp',status:'verified'}]};
  const qa=window.qa={user,calls:[],level:'aal1',status:'pending'};
  const ok=data=>Promise.resolve({data});
  const auth={
   onAuthStateChange(fn){qa.send=fn;return {data:{subscription:{unsubscribe(){qa.done=true}}}}},
   getSession:()=>ok({session:{user:qa.user,access_token:qa.token||qa.level}}),
   mfa:{getAuthenticatorAssuranceLevel:()=>ok({currentLevel:qa.level}),challengeAndVerify:async({factorId,code})=>{
    qa.calls.push(factorId);
    if(code!=='123456')return {error:true};
    if(qa.pause)await new Promise(done=>qa.resume=done);
    if(!qa.weak)qa.level='aal2';return ok({user});
   }}
  };
  requireAuthenticator(auth,{user},lang).then(result=>qa.status=result?.access_token||'stopped');
 },lang);
 await expect(page.locator('dialog')).toBeVisible();
}
test('second factor checks response assurance, retries and clears transient inputs',async({page})=>{
 await page.setViewportSize({width:320,height:510});
 await start(page);
 const field=page.locator('input'),ok=page.getByRole('button',{name:'Confirmar'});
 await field.fill('123');await ok.click();
 expect(await page.evaluate(()=>qa.calls)).toEqual([]);
 await field.fill('654321');await ok.click();
 await expect(page.getByRole('alert')).toContainText('Confira o código');
 await expect(field).toHaveValue('');
 await field.fill('123456');await field.press('Enter');
 await expect(page.locator('dialog')).toHaveCount(0);
 expect(await page.evaluate(()=>[qa.status,qa.calls,qa.done,localStorage.length])).toEqual(['aal2',['f1','f1'],true,0]);
});
test('second factor discards a late response on an account switch',async({page})=>{
 await start(page,'en');await page.evaluate(()=>qa.pause=true);
 await page.locator('input').fill('123456');
 await page.getByRole('button',{name:'Confirm'}).click();
 await page.waitForFunction(()=>qa.resume!==undefined);
 await page.evaluate(()=>{qa.user={id:'b'};qa.send('SIGNED_IN',{user:qa.user});qa.resume()});
 await expect(page.locator('dialog')).toHaveCount(0);
 expect(await page.evaluate(()=>qa.status)).toBe('stopped');
});
test('cancelling the second factor never validates a session',async({page})=>{
 await start(page,'es');await page.getByRole('button',{name:'Cancelar'}).click();
 expect(await page.evaluate(()=>[qa.status,qa.calls])).toEqual(['stopped',[]]);
});
test('app login waits for enrolled authenticator before binding member or fetching profile',async({page})=>{
 const privateReads=[];
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin===base)return r.continue();
  if(u.pathname.includes('profile_directory'))privateReads.push(u.pathname);
  return r.abort();
 });
 await page.addInitScript(()=>{
  const key='sb-zefkspyjhpdcsqtyobck-auth-token';
  const user={id:'member-test',user_metadata:{},factors:[{id:'authenticator',factor_type:'totp',status:'verified'}]};
  localStorage.setItem(key,JSON.stringify({access_token:'e30.'+btoa('{"aal":"aal1"}').replaceAll('=','')+'.dGVzdA',refresh_token:'demo',user,expires_at:Math.floor(Date.now()/1000)+600}));
 });
 await page.goto(base+'/');
 await expect(page.locator('dialog')).toBeVisible();
 expect(privateReads).toEqual([]);
 expect(await page.evaluate(()=>window.user?.id)).toBeUndefined();
 await page.evaluate(()=>{
  const mfa=window.__swapstaySupabase.auth.mfa;
  mfa.challengeAndVerify=async()=>({data:{user:{id:'member-test'}}});
  mfa.getAuthenticatorAssuranceLevel=async()=>({data:{currentLevel:'aal2'}});
 });
 await page.locator('dialog input').fill('123456');
 await page.locator('dialog button[type=submit]').click();
 await page.waitForFunction(()=>window.user?.id==='member-test');
 await expect(page.locator('dialog')).toHaveCount(0);
 // The application must discard a private page before re-authenticating on resume.
 await page.evaluate(()=>{
  document.querySelector('#main').innerHTML='<input id="private-draft" value="secret">';
  window.__swapstaySupabase.auth.mfa.getAuthenticatorAssuranceLevel=async()=>({data:{currentLevel:'aal1'}});
  window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
 });
 await expect(page.locator('dialog')).toBeVisible();
 await expect(page.locator('#private-draft')).toHaveCount(0);
 expect(await page.evaluate(()=>window.user?.id)).toBeUndefined();
});
test('a successful challenge without a stronger session does not grant access',async({page})=>{
 await start(page);
 await page.evaluate(()=>qa.weak=true);
 await page.locator('input').fill('123456');
 await page.locator('input').press('Enter');
 await expect(page.locator('dialog')).toHaveCount(0);
 expect(await page.evaluate(()=>qa.status)).toBe('stopped');
});
test('a token replaced during an assurance check is never returned as verified',async({page})=>{
 await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await page.goto(base+'/robots.txt');
 await page.evaluate(async()=>{
  const {requireAuthenticator}=await import('/traveler-security.js');
  const user={id:'fixture',factors:[{id:'f',status:'verified',factor_type:'totp'}]};
  let token='first';
  const auth={
   getSession:async()=>({data:{session:{user,access_token:token}}}),
   mfa:{getAuthenticatorAssuranceLevel:async()=>{token='second';return {data:{currentLevel:'aal2'}}}},
   onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})
  };
  requireAuthenticator(auth,{user}).then(s=>window.outcome=s?.access_token||'cancelled');
 });
 await expect(page.locator('dialog')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect.poll(()=>page.evaluate(()=>window.outcome)).toBe('cancelled');
});
test('password recovery never submits the new password before the enrolled factor',async({page})=>{
 const member={id:'member-qa',user_metadata:{},factors:[{id:'f',factor_type:'totp',status:'verified'}]};
 let updates=0;
 await page.route('**/*',r=>{
  const req=r.request(),u=new URL(req.url());
  if(u.origin===base)return r.continue();
  if(u.pathname!=='/auth/v1/user')return r.abort();
  if(req.method()==='PUT')updates++;
  return r.fulfill({json:member,headers:{'access-control-allow-origin':base}});
 });
 const token='e30.'+Buffer.from('{"aal":"aal1"}').toString('base64url')+'.dGVzdA';
 await page.goto(base+'/#access_token='+token+'&refresh_token=fixture&expires_in=3600&token_type=bearer&type=recovery');
 await page.locator('#newpassword').fill('LocalTest28!');
 await page.locator('#savepassword').click();
 await expect(page.locator('dialog')).toBeVisible();
 await page.keyboard.press('Escape');
 await expect(page.locator('#newpassword')).toHaveValue('');
 expect(updates).toBe(0);
 await page.locator('#newpassword').fill('LocalTest29!');
 await page.locator('#savepassword').click();
 await expect(page.locator('dialog')).toBeVisible();
 await page.evaluate(()=>{
  const mfa=window.__swapstaySupabase.auth.mfa;
  mfa.challengeAndVerify=async()=>({data:{user:{id:'member-qa'}}});
  mfa.getAuthenticatorAssuranceLevel=async()=>({data:{currentLevel:'aal2'}});
 });
 await page.locator('dialog input').fill('123456');
 await page.locator('dialog input').press('Enter');
 await expect.poll(()=>updates).toBe(1);
});
