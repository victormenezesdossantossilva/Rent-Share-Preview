const labels={
 pt:['Excluir conta','Você perderá o perfil, as publicações, as mensagens enviadas e os anúncios. A exclusão é permanente. A remoção de arquivos pode levar mais tempo.','Senha atual','Digite EXCLUIR para confirmar','Excluir definitivamente','Cancelar','Confira sua senha e tente de novo. Se você usa outro método de acesso, fale com o suporte.','Você administra grupos. Resolva a gestão deles antes de excluir a conta.','Há uma pendência que precisa de revisão. Entre em contato com o suporte.','Não foi possível confirmar o resultado. Verifique o acesso à conta ou fale com o suporte.','Conta excluída. A remoção dos arquivos ainda está pendente.','Conta e arquivos excluídos.','Confirmando…','Recebemos seu pedido para revisão dos arquivos. Sua conta e suas fotos continuam disponíveis. Para acompanhar o pedido, fale com o suporte.'],
 en:['Delete account','Your profile, posts, sent messages and listings will be lost. Deletion is permanent. Files may take longer to remove.','Current password','Type EXCLUIR to confirm','Permanently delete','Cancel','Check your password. If you use another sign-in method, contact support.','You manage groups. Resolve group ownership before deleting your account.','An outstanding item needs review. Contact support.','We could not confirm the outcome. Check your account access or contact support.','Account deleted. File removal is still pending.','Account and files deleted.','Confirming…','We received your request for file review. Your account and photos are still available. Contact support to follow up.'],
 es:['Eliminar cuenta','Perderás el perfil, las publicaciones, los mensajes enviados y los anuncios. Es permanente. Los archivos pueden tardar más en eliminarse.','Contraseña actual','Escribe EXCLUIR para confirmar','Eliminar definitivamente','Cancelar','Comprueba tu contraseña. Si utilizas otro método de acceso, contacta con soporte.','Administras grupos. Resuelve su gestión antes de eliminar la cuenta.','Hay un asunto pendiente de revisión. Contacta con soporte.','No pudimos confirmar el resultado. Comprueba tu acceso o contacta con soporte.','Cuenta eliminada. Aún falta quitar los archivos.','Cuenta y archivos eliminados.','Confirmando…','Recibimos tu solicitud de revisión de archivos. Tu cuenta y tus fotos siguen disponibles. Contacta con soporte para consultar el estado.']
};
export function showErasure(account,lang){
 const t=labels[lang]||labels.pt;
 if(!account||window.user?.id!==account)return;
 modal(t[0],`<form id="eraseForm" data-no-translate method="post">
  <p>${t[1]}</p><label>${t[2]}<input type="password" required autocomplete="current-password" maxlength="256"></label>
  <label>${t[3]}<input id="eraseWord" required autocomplete="off" spellcheck="false" pattern="EXCLUIR" maxlength="7"></label>
  <div role="alert" id="eraseMessage"></div>
  <div class="row"><button type="button" class="btn light" data-close>${t[5]}</button>
  <button type="submit" class="btn" disabled>${t[4]}</button></div></form>`);
 const form=$('eraseForm'),pwd=form.querySelector('[type=password]'),confirm=$('eraseWord');
 const button=form.querySelector('[type=submit]'),msg=$('eraseMessage');
 let busy=false;
 const sync=()=>button.disabled=busy||!pwd.value||confirm.value!=='EXCLUIR';
 form.addEventListener('input',sync);
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy||!pwd.value||confirm.value!=='EXCLUIR'||!form.isConnected||window.user?.id!==account)return;
  busy=true;sync();msg.textContent=t[12];
  let client;
  try{
   const current=(await sb.auth.getUser())?.data?.user;
   if(!current?.email||current.id!==account||!form.isConnected){msg.textContent=t[6];return}
   client=window.supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{storageKey:'ss-erasure',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
   const auth=await client.auth.signInWithPassword({email:current.email,password:pwd.value});
   let session=auth?.data?.session;
   pwd.value='';
   if(!session?.access_token||session.user?.id!==account||window.user?.id!==account||!form.isConnected){msg.textContent=t[6];return}
   if(session.user.factors?.some(f=>f.status==='verified')){
    const {requireAuthenticator}=await import('./traveler-security.js?v=3');
    session=await requireAuthenticator(client.auth,session,lang,()=>form.isConnected&&window.user?.id===account);
    if(!session?.access_token||session.user?.id!==account||!form.isConnected||window.user?.id!==account){msg.textContent=t[6];return}
   }
   const response=await fetch(SUPA_URL+'/functions/v1/erase-account',{
    method:'POST',cache:'no-store',redirect:'error',credentials:'omit',
    headers:{Authorization:'Bearer '+session.access_token,apikey:SUPA_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({confirm:'EXCLUIR'})
   });
   const {code}=await response.json();
   if(response.status===202&&code==='files_review'){
    msg.textContent=t[13];confirm.value='';return;
   }
   if(!response.ok||!['erased','files_pending'].includes(code)){
    msg.textContent=t[({reauth:6,groups:7,review:8})[code]||9];return;
   }
   if(window.user?.id!==account)return;
   try{
    sessionStorage.setItem('ss-erased',code==='erased'?t[11]:t[10]);
    for(const store of [localStorage,sessionStorage]){
     for(const key of Object.keys(store))if(/^(swapstay|ss[-_:])/i.test(key)&&key.includes(account))store.removeItem(key);
    }
   }catch{}
   try{await (await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription())?.unsubscribe()}catch{}
   try{await sb.auth.signOut({scope:'local'})}finally{window.returnToLogin()}
  }catch{msg.textContent=t[9]}
  finally{
   pwd.value='';busy=false;sync();
   try{await client?.auth.signOut({scope:'local'})}catch{}
  }
 });
 pwd.focus();
}
