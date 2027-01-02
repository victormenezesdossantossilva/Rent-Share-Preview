// Public files only. The additional query skips the offline shell in sw.js.
(function(global){
 'use strict';
 async function checkHealth(request=fetch,origin='https://swapstay.com.br'){
  async function read(path,mime){
   const url=new URL(path,origin);
   url.searchParams.set('ss_health','1');
   const response=await request(url,{redirect:'error',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
   if(response.status!==200||!mime.test(response.headers.get('content-type')||''))throw Error('response');
   return response.text();
  }
  const html=await read('/',/^text\/html\b/i);
  const ver=html.match(/src="\/app\.js\?v=([\w-]+)"/)?.[1];
  if(!ver||!html.includes('id="main"')||ver!==html.match(/name="swapstay-release" content="([\w.-]+)"/)?.[1].replaceAll('.',''))throw Error('shell');
  const [app,worker]=await Promise.all(['/app.js?v='+ver,'/sw.js'].map(p=>read(p,/^(?:application|text)\/(?:x-)?javascript\b/i)));
  if(!app.includes('async function go(p)')||!app.includes('/secondary-screens.js?v='+ver+"'")||!worker.includes('/app.js?v='+ver+"'"))throw Error('release');
  return ver;
 }
 function monitor(root,gate){
  const message=root.querySelector('[role=status]'),alert=root.querySelector('[role=alert]'),button=root.querySelector('button');
  let last=0,running=false,incident=false;
  const canRead=()=>gate.active&&root.isConnected;
  async function check(){
   if(running||!canRead())return;
   running=true;button.disabled=true;
   message.textContent='Conferindo a página inicial e os arquivos do aplicativo…';
   try{
    const version=await checkHealth(fetch,location.origin);
    if(!canRead())return;
    alert.textContent='';alert.hidden=true;
    message.textContent=(incident?'Acesso restabelecido':'Site disponível')+' · '+version+' · '+new Date().toLocaleTimeString('pt-BR');
    incident=false;last=Date.now();
   }catch(e){
    if(!canRead())return;
    message.textContent='Última tentativa às '+new Date().toLocaleTimeString('pt-BR');
    const text=['shell','release'].includes(e?.message)?'Versões do aplicativo divergentes. Confira a publicação no Cloudflare Pages.':'Não foi possível confirmar a disponibilidade do site. Confira a conexão e o Cloudflare Pages.';
    alert.hidden=false;
    if(alert.textContent!==text)alert.textContent=text;
    incident=true;last=Date.now();
   }finally{button.disabled=false;running=false}
  }
  button.onclick=check;
  const interval=setInterval(()=>{
   if(!root.isConnected){clearInterval(interval);return}
   if(Date.now()-last>=(incident?60000:900000))check();
  },30000);
  check();
  return ()=>clearInterval(interval);
 }
 global.SwapStayHealth=Object.freeze({checkHealth,monitor});
})(globalThis);
