// The server still authorizes every request. This guard also protects a page already on screen.
(() => {
 'use strict';
 function protect(db,onClose){
  let owner=null,closed=false,epoch=0,checking=false,heartbeat;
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
   else if(!owner&&event!=='INITIAL_SESSION')epoch++;
  });
  events.signal.addEventListener('abort',()=>subscription.unsubscribe(),{once:true});
  async function validate(){
   const n=++epoch;
   if(closed)return null;
   checking=true;
   let accepted=false;
   try{
    const {data,error}=await db.auth.getUser();
    const user=data?.user;
    if(error||!user?.id||closed||n!==epoch||owner&&user.id!==owner)return null;
    const admin=await db.from('luma_crm_admins').select('user_id').eq('user_id',user.id).maybeSingle();
    if(closed||n!==epoch||admin.error||admin.data?.user_id!==user.id)return null;
    const session=await db.auth.getSession();
    if(closed||n!==epoch||session.error||session.data?.session?.user?.id!==user.id)return null;
    if(!owner){
     owner=user.id;
     heartbeat=setInterval(()=>{if(!checking&&!document.hidden)validate()},60000);
    }
    if(document.hidden)mask();else reveal();
    accepted=true;return user;
   }catch{return null}
   finally{
    if(n===epoch){
     checking=false;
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
  watch(window,'pagehide',()=>{if(owner){epoch++;mask()}});
  watch(window,'pageshow',event=>{if(event.persisted)resume()});
  watch(window,'offline',()=>{if(owner)close()});
  return {validate,close,get active(){return !!owner&&!closed&&!document.hidden&&!document.body.inert}};
 }
 function csv(value){
  const text=String(value??'');
  const safe=/^[\s\u0000-\u001f]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(text)?"'"+text:text;
  return '"'+safe.replaceAll('"','""')+'"';
 }
 window.SwapStayCrm=Object.freeze({protect,csv});
})();
