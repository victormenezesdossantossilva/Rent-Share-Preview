from pathlib import Path
import os
from playwright.sync_api import sync_playwright
s=Path('secondary-screens.js').read_text()
a=Path('app.js').read_text()
submit=s[s.index(" $('cpfRegistrationForm')?.addEventListener"):].split('\n });\n});')[0]+'\n });'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844})
 t.set_content('<div id="modalroot"><form id="cpfRegistrationForm"><input name="cpfConsent" type="checkbox" checked><button type="submit">Salvar</button></form></div>')
 t.add_script_tag(content="""
 const $=id=>document.getElementById(id),esc=x=>x,authenticatedUser={id:'test'},user=authenticatedUser;
 const field={},status={},cpfSaving=new Set(),digits=()=>null,validCPF=()=>true;
 let calls=0, mode='limited';
 const sb={rpc:async()=>({data:false}),auth:{getSession:async()=>({data:{session:{user}}}),resetPasswordForEmail:async (email,options)=>{
   calls++;
   if(email!=='original@example.invalid'||options.redirectTo!=='https://rent-share-preview2.pages.dev/')throw Error();
   if(mode==='timeout')return new Promise(()=>{});
   return {error:mode==='limited'?{status:429}:null}
 }}};
 """+a[a.index('function requestPasswordReset('):a.index('async function forgot(')]+a[a.index('function modal('):a.index('let mobileMenuScrollY')]+s[s.index('function recoverCpfAccount'):s.index('async function profilePage')]+submit)
 messages=[]
 def confirm(d):
  messages.append(d.message)
  if len(messages)==1:d.dismiss()
  else:d.accept()
 t.on('dialog',confirm)
 t.click('button');assert t.locator('#cpfRegistrationForm').is_visible()
 t.click('button');assert messages==['CPF já cadastrado. Deseja recuperar sua conta?']*2
 assert t.evaluate('calls')==0
 t.fill('#cpfRecoveryEmail','Original@EXAMPLE.INVALID')
 t.click('#cpfRecoveryForm button')
 assert 'Aguarde' in t.inner_text('#cpfRecoveryStatus')
 t.clock.install()
 t.evaluate("mode='timeout'")
 t.locator('#cpfRecoveryForm button').evaluate('(b)=>{b.click();b.click()}')
 assert t.evaluate('calls')==2
 t.clock.fast_forward(15500)
 assert 'caixa de entrada' in t.inner_text('#cpfRecoveryStatus')
 assert t.locator('#cpfRecoveryForm button').is_enabled()
 t.evaluate("mode='ok'")
 t.click('#cpfRecoveryForm button')
 assert t.evaluate('calls')==3 and t.locator('#cpfRecoveryForm button').is_disabled()
 assert 'Se houver' in t.inner_text('#cpfRecoveryStatus')
 b.close()
print('Conflict, cancel, recovery form, rate limit and simulated submission OK')
