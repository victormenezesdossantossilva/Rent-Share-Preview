// The server still authorizes every request. This guard also protects a page already on screen.
(() => {
 'use strict';
 function protect(db,onClose){
  let owner=null,closed=false,epoch=0,checking=false,heartbeat;
  let candidate=null,reason='unavailable';
  const events=new AbortController();
  const watch=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal});
  const mask=()=>{document.body.inert=true;document.body.style.visibility='hidden'};
  const reveal=()=>{document.body.inert=false;document.body.style.removeProperty('visibility')};
  function close(){
   if(closed)return;
   closed=true;epoch++;
   events.abort();clearInterval(heartbeat);
   const box=document.createElement('main'),title=document.createElement('h2'),link=document.createElement('a');
   title.textContent='Sessão administrativa encerrada';
   link.href=location.pathname;link.textContent='Validar acesso novamente';link.className='btn';
   box.setAttribute('role','alert');box.style.cssText='margin:10vh auto;padding:24px;max-width:520px';
   box.append(title,link);document.body.replaceChildren(box);reveal();
   onClose?.();
  }
  const {data:{subscription}}=db.auth.onAuthStateChange((event,session)=>{
   if(closed)return;
   if(owner&&(event==='SIGNED_OUT'||session?.user?.id!==owner))close();
   else if(!owner&&checking){
    // During SDK initialization a stored or renewed session can emit SIGNED_IN
    // before getUser resolves. Bind this attempt to one identity, never grant here.
    const id=session?.user?.id;
    if(event==='SIGNED_OUT'||(candidate&&id!==candidate)){
     epoch++;checking=false;candidate=null;reason='session';
    }else if(id)candidate=id;
   }
   else if(owner&&['TOKEN_REFRESHED','USER_UPDATED','SIGNED_IN'].includes(event)){
    // A fresh token for this account can have different privileges. Leave the SDK
    // callback before calling Auth again, and coalesce bursts of notifications.
    const n=++epoch;
    checking=false;mask();
    setTimeout(()=>{if(n===epoch&&!document.hidden)resume()},0);
   }
  });
  events.signal.addEventListener('abort',()=>subscription.unsubscribe(),{once:true});
  async function validate(){
   const n=++epoch;
   if(closed)return null;
   checking=true;candidate=owner;reason='unavailable';
   let accepted=false,timer;
   // Bound the entire check, including the permission query and final session read.
   // A timed-out request may resolve later but must never restore a closed page.
   const timeout=new Promise((_,reject)=>{
    timer=setTimeout(()=>reject(Error('validation timeout')),10000);
   });
   const read=operation=>Promise.race([operation,timeout]);
   try{
    // Local session is a consistency check only. Authorization still requires
    // a server-validated identity and its own matching RLS-protected admin row.
    const initial=await read(db.auth.getSession());
    if(closed||n!==epoch||initial.error)return null;
    const id=initial.data?.session?.user?.id;
    if(!id||(candidate&&candidate!==id)){reason='session';return null}
    candidate=id;
    const {data,error}=await read(db.auth.getUser());
    const user=data?.user;
    if(closed||n!==epoch)return null;
    if(error||user?.id!==id){if(!error||[401,403].includes(error.status))reason='session';return null}
    const admin=await read(db.from('luma_crm_admins').select('user_id').eq('user_id',user.id).maybeSingle());
    if(closed||n!==epoch||admin.error)return null;
    if(admin.data?.user_id!==id){reason='denied';return null}
    const session=await read(db.auth.getSession());
    if(closed||n!==epoch||session.error)return null;
    if(session.data?.session?.user?.id!==id){reason='session';return null}
    if(!owner){
     owner=user.id;
     heartbeat=setInterval(()=>{if(!checking&&!document.hidden)validate()},60000);
    }
    if(document.hidden)mask();else reveal();
    accepted=true;return user;
   }catch{return null}
   finally{
    clearTimeout(timer);
    if(n===epoch){
     checking=false;candidate=null;
     if(owner&&!closed&&!accepted)close();
    }
   }
  }
  async function resume(){
   if(!owner||closed)return;
   mask();
   const n=epoch+1;
   if(!await validate()&&epoch===n)close();
  }
  watch(document,'visibilitychange',()=>{
   if(!owner)return;
   if(document.hidden){epoch++;checking=false;mask()}else resume();
  });
  const suspend=()=>{if(owner){epoch++;checking=false;mask()}};
  watch(window,'pagehide',suspend);
  watch(document,'freeze',suspend);
  watch(document,'resume',()=>{if(!document.hidden)resume()});
  watch(window,'pageshow',event=>{if(event.persisted)resume()});
  watch(window,'offline',()=>{if(owner)close()});
  function showAccess(root){
   if(!root||closed||owner)return;
   root.classList.add('error');root.setAttribute('role','alert');
   const message=document.createElement('p'),retry=document.createElement('button');
   message.textContent=reason==='session'?'Sessão ausente ou expirada. Entre no SwapStay neste navegador e volte para verificar o acesso.':
    reason==='denied'?'Entre com uma conta administrativa autorizada para acessar o CRM.':
    'Não foi possível verificar o acesso agora. Confira a conexão e tente novamente.';
   retry.type='button';retry.textContent='Verificar acesso novamente';retry.className='btn';
   retry.onclick=()=>location.reload();
   root.replaceChildren(message,retry);
   if(reason==='session'||reason==='denied'){
    const login=document.createElement('a');
    login.href='/?login=1';login.target='_blank';login.rel='noopener noreferrer';
    login.textContent='Abrir o SwapStay em outra aba';login.style.cssText='display:block;margin-top:14px';
    root.append(login);
   }
  }
  return {validate,close,showAccess,get active(){return !!owner&&!closed&&!document.hidden&&!document.body.inert}};
 }
 function csv(value){
  const text=String(value??'');
  const safe=/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(text)?"'"+text:text;
  return '"'+safe.replaceAll('"','""')+'"';
 }
 window.SwapStayCrm=Object.freeze({protect,csv});
})();
