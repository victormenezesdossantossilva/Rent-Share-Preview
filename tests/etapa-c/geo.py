import os
from pathlib import Path
from playwright.sync_api import sync_playwright
app=Path('app.js').read_text()
auth=Path('auth-screens.20261227.js').read_text()
assert 'camera=(), microphone=(), geolocation=(self)' in Path('_headers').read_text()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':390,'height':844})
 page.set_content('<form><input name=city id=onboardCity><input name=state><input name=country><input id=onboardLat><input id=onboardLng><button type=button id=onboardUseLocation>GPS</button></form>')
 page.add_script_tag(content="""const nativeAddEventListener=EventTarget.prototype.addEventListener;const $=id=>document.getElementById(id),toast=s=>window.notice=s,appLanguage='pt';
 let mode='br';
 window.fetch=async url=>{
 const rows={ibge:[{nome:'Fortaleza',microrregiao:{mesorregiao:{UF:{sigla:'CE'}}}}],
 photon:{features:[{properties:{name:'Lisboa',type:'city',countrycode:'pt',state:'Lisboa'}}]},
 meteo:{results:[{name:'Porto',country_code:'PT',admin1:'Porto',country:'Portugal'}]},
 via:{localidade:'Recife',uf:'PE'},api:{city:'Natal',state:'RN'}};
 const service=url.includes('ibge')?'ibge':url.includes('photon')?'photon':url.includes('open-meteo')?'meteo':url.includes('viacep')?'via':'api';
 if(mode==='offline'||mode==='backup'&&['photon','via'].includes(service))throw Error();
 return Response.json(rows[service])
 };
 """+app[app.index('const brStates='):app.index('let emojiPickerModulePromise')]+app[app.index('async function locationFetch'):app.index('async function loadBase')]+auth[auth.index('function wireDeviceLocation'):]+"""
 wireDeviceLocation();wireLocationFields(document.querySelector('form'));
 """)
 for error,msg in [(1,'negada'),(2,'indisponível'),(3,'esgotado'),(4,'indisponível')]:
  page.evaluate("code=>Object.defineProperty(navigator,'geolocation',{configurable:true,value:code===4?null:{getCurrentPosition:(ok,fail)=>fail({code})}})",error)
  page.click('button#onboardUseLocation')
  assert msg in page.evaluate('notice') and page.evaluate("document.activeElement.id")== 'onboardCity'
 page.evaluate("Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:ok=>ok({coords:{latitude:0,longitude:0}})}})")
 page.click('#onboardUseLocation')
 assert page.input_value('#onboardLat')=='0.000000'
 for country,query,name,state,mode in [('Brasil','For','Fortaleza','CE','br'),('Portugal','Lis','Lisboa','Lisboa','pt'),('Portugal','Por','Porto','Porto','backup')]:
  page.evaluate('m=>mode=m',mode)
  page.fill('[name=country]',country)
  page.fill('[name=state]','')
  page.fill('[name=city]',query)
  page.locator('.photon-option').filter(has_text=name).first.click(timeout=3000)
  assert page.input_value('[name=state]')==state
 page.fill('[name=country]','Brasil')
 page.fill('[name=state]','ZZ')
 page.locator('[name=state]').blur()
 assert page.evaluate("""()=>{const f=document.querySelector('form');let saved=0;f.addEventListener('submit',e=>{saved++;e.preventDefault()});f.requestSubmit();return saved===0&&f.checkValidity()}""")
 page.fill('[name=state]','Ceará')
 assert page.evaluate("""()=>{const f=document.querySelector('form');let saved=0;f.addEventListener('submit',e=>{saved++;e.preventDefault()});f.requestSubmit();return saved===1&&f.elements.state.value==='CE'}""")
 for mode,postal,city in [('br','00000000','Recife'),('backup','00000001','Natal')]:
  page.evaluate('m=>mode=m',mode)
  page.fill('#swapAutoCep',postal)
  page.wait_for_function("v=>document.querySelector('[name=city]').value===v",arg=city,timeout=2000)
 page.evaluate("mode='offline'")
 page.fill('#swapAutoCep','00000002')
 page.wait_for_function("notice.includes('CEP indisponível')",timeout=2000)
 assert page.input_value('[name=city]')=='Natal'
 browser.close()
 print('GEO OK')
