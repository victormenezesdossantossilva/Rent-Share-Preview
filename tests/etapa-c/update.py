from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
import threading,os
from pathlib import Path
from playwright.sync_api import sync_playwright
# Standalone fixture so a shallow checkout need not contain an old local commit.
previous=b"""
self.addEventListener('install', e=>e.waitUntil((async()=>{
 const c=await caches.open('swapstay-shell-v107');
 await c.put('/app.js?v=previous',new Response('old'));
 await self.skipWaiting();
})()));
self.addEventListener('activate', e=>e.waitUntil(self.clients.claim()));
"""
versions=[previous,Path('sw.js').read_bytes()]
index=0
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def do_GET(self):
  self.send_response(200)
  self.send_header('Cache-Control','no-store' if self.path in ('/sw.js','/personal.js') else 'private' if self.path=='/personal.css' else 'no-cache')
  self.send_header('Content-Type','application/javascript' if self.path.endswith('.js') else 'text/html')
  self.end_headers()
  self.wfile.write(versions[index] if self.path=='/sw.js' else b'<title>test</title>')
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 ctx=b.new_context()
 t=ctx.new_page()
 base='http://127.0.0.1:'+str(server.server_port)
 cdp=ctx.new_cdp_session(t)
 regs={}
 def registrations(event):
  for item in event['registrations']:
   if item['scopeURL']==base+'/' and not item['isDeleted']:regs['local']=item['registrationId']
 cdp.on('ServiceWorker.workerRegistrationUpdated',registrations)
 cdp.send('ServiceWorker.enable')
 t.goto(base)
 t.evaluate("""async()=>{await caches.open('other');await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready}""")
 t.wait_for_function("navigator.serviceWorker.controller!==null")
 assert 'swapstay-shell-v107' in t.evaluate('caches.keys()')
 index=1
 t.evaluate("""async()=>{window.changed=false;navigator.serviceWorker.addEventListener('controllerchange',()=>window.changed=true);await (await navigator.serviceWorker.ready).update()}""")
 t.wait_for_function('changed',timeout=10000)
 t.wait_for_function("navigator.serviceWorker.controller.state==='activated'",timeout=5000)
 assert sorted(t.evaluate('caches.keys()'))==['other','swapstay-shell-v108']
 for route in ['auth','functions','rest','storage','realtime']:
  assert t.evaluate("async r=>{await fetch('/'+r+'/private.js');return !(await caches.match('/'+r+'/private.js'))}",route)
 for route in ['/personal.js','/personal.css','/private.js?access_token=synthetic','/luma-crm.js','/admin-crm/settings.js','/app.js?name=qa']:
  assert t.evaluate("async r=>{await fetch(r);return !(await caches.match(r))}",route)
 assert t.evaluate("async()=>{await fetch('/secret.js',{headers:{Authorization:'Bearer simulation'}});return !(await caches.match('/secret.js'))}")
 # Browser-internal event only. No subscription, device or delivery endpoint.
 t.evaluate("()=>{navigator.serviceWorker.onmessage=e=>window.qaPush=e.data}")
 # Substitute only the operating system notification surface in the local worker.
 worker=next(w for w in ctx.service_workers if w.evaluate("self.registration.active?.state==='activated'"))
 worker.evaluate('''()=>{self.registration.showNotification=async(title,options)=>{
  for(const client of await self.clients.matchAll({type:'window'}))
   client.postMessage([title,options.body,options.tag,options.data.notificationId]);
 }}''')
 cdp.send('ServiceWorker.deliverPushMessage',{'origin':base,'registrationId':regs['local'],
  'data':'{"title":"SwapStay QA","body":"Reserva fictícia","notificationId":"local-qa","url":"/"}'})
 t.wait_for_function("Array.isArray(window.qaPush)",timeout=6500)
 assert t.evaluate('window.qaPush')==['SwapStay QA','Reserva fictícia','swapstay-local-qa','local-qa']
 print('Local Chromium SW received the synthetic push after upgrade')
 # Exercise the actual upgraded service worker with both surfaces simulated.
 # Intercept tracking before the event. Nothing leaves this private browser.
 worker.evaluate('''()=>{
  const original=self.fetch;
  self.qaAcks=[];
  self.fetch=async(url,options)=>{
   if(String(url).endsWith('/functions/v1/push-track')){
    self.qaAcks.push(JSON.parse(options.body).event);
    return new Response('{}');
   }
   return original(url,options);
  };
  self.registration.showNotification=()=>new Promise(resolve=>{
   self.qaRelease=resolve;
   self.clients.matchAll({type:'window'}).then(list=>list.forEach(c=>c.postMessage('pending')));
  });
 }''')
 cdp.send('ServiceWorker.deliverPushMessage',{'origin':base,'registrationId':regs['local'],
  'data':'{"title":"QA","body":"Teste local","receipts":{"delivered":"synthetic"}}'})
 t.wait_for_function("window.qaPush==='pending'",timeout=6500)
 assert worker.evaluate('self.qaAcks')==[]
 worker.evaluate('self.qaRelease()')
 assert worker.evaluate('self.qaAcks')==['delivered']
 print('Receipt only after display completion in Chromium OK')
 ctx.set_offline(True)
 t.goto(base+'/fallback')
 assert t.title()=='test'
 b.close()
server.shutdown()
print('SW upgrade, cache isolation and offline navigation OK')
