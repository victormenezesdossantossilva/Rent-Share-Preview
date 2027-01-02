// No credentials, OTPs or enrollment secrets in logs, storage, analytics or HTML strings.
export function mountSecurity(root,client,owner,lang='pt'){
 const text=(pt,en,es)=>({pt,en,es}[lang]||pt);
 const panel=document.createElement('details'),summary=document.createElement('summary');
 panel.className='card';summary.textContent=text('Segurança da conta','Account security','Seguridad de la cuenta');
 const status=document.createElement('p'),actions=document.createElement('div');
 status.setAttribute('role','status');panel.append(summary,status,actions);root.append(panel);
 let revision=0;
 const clear=()=>{revision++;actions.replaceChildren();status.textContent=''};
 const dispose=()=>{clear();panel.remove();window.removeEventListener('ss-account-change',dispose);observer.disconnect()};
 const observer=new MutationObserver(()=>{if(!panel.isConnected)dispose()});
 observer.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('ss-account-change',dispose);
 const auth=client.auth;
 const read=async promise=>{const result=await promise;if(result.error)throw result.error;return result.data};
 const active=async id=>(await read(auth.getSession())).session?.user?.id===owner&&id===revision&&panel.isConnected&&panel.open;
 function button(title,run){
  const btn=document.createElement('button');btn.className='btn light';btn.type='button';btn.textContent=title;actions.append(btn);
  btn.onclick=async()=>{
   if(btn.disabled)return;
   const id=revision;
   actions.querySelectorAll('button').forEach(el=>el.disabled=true);
   try{if(await active(id))await run(id);else if(revision===id)dispose()}
   catch{if(id===revision)status.textContent=text('Não foi possível concluir. Confira a sessão e tente novamente.','Could not finish. Check your session and retry.','No se pudo completar. Revisa tu sesión e inténtalo de nuevo.')}
   finally{if(id===revision)actions.querySelectorAll('button').forEach(el=>el.disabled=false)}
  };
 }
 function challenge(factor,qr){
  clear();
  status.textContent=qr?text('Escaneie o código no autenticador. Não compartilhe a imagem.','Scan in your authenticator. Keep this image private.','Escanea en tu autenticador. No compartas la imagen.'):text('Use o código do autenticador.','Enter your authenticator code.','Usa el código del autenticador.');
  if(qr){
   const img=document.createElement('img');img.width=192;img.height=192;img.alt='QR TOTP';img.style.display='block';img.src=qr;actions.append(img);
  }
  const input=document.createElement('input');input.className='input';input.autocomplete='one-time-code';input.inputMode='numeric';input.maxLength=6;
  input.setAttribute('aria-label',text('Código de seis dígitos','Six-digit code','Código de seis dígitos'));actions.append(input);
  button(text('Confirmar código','Confirm code','Confirmar código'),async id=>{
   if(!/^\d{6}$/.test(input.value)){input.focus();return}
   const code=input.value;input.value='';
   const result=await read(auth.mfa.challengeAndVerify({factorId:factor,code}));
   if(!(await active(id)))return;
   if(result.user?.id!==owner)throw Error('session');
   clear();status.textContent=text('Segundo fator confirmado.','Second factor confirmed.','Segundo factor confirmado.');
  });
 }
 async function load(id){
  const factors=await read(auth.mfa.listFactors());
  if(!(await active(id)))return;
  clear();
  const factor=factors.totp?.find(f=>f.status==='verified');
  status.textContent=factor?text('Aplicativo autenticador vinculado.','Authenticator linked.','Autenticador vinculado.'):text('Adicione um autenticador para confirmar operações protegidas.','Add an authenticator for protected operations.','Añade un autenticador para operaciones protegidas.');
  button(factor?text('Validar sessão','Verify session','Verificar sesión'):text('Vincular autenticador','Link authenticator','Vincular autenticador'),async key=>{
   if(factor){challenge(factor.id);return}
   for(const stale of factors.all||[]){
    if(stale.factor_type==='totp'&&stale.status==='unverified'&&stale.friendly_name==='SwapStay'){
     if(!(await active(key)))return;
     await read(auth.mfa.unenroll({factorId:stale.id}));
    }
   }
   if(!(await active(key)))return;
   const ticket=await read(auth.mfa.enroll({factorType:'totp',friendlyName:'SwapStay',issuer:'SwapStay'}));
   if(!(await active(key)))return;
   if(!ticket.id||!ticket.totp?.qr_code?.startsWith('data:image/'))throw Error('qr');
   challenge(ticket.id,ticket.totp.qr_code);
  });
  button(text('Encerrar outras sessões','Sign out other sessions','Cerrar otras sesiones'),async key=>{
   if(!confirm(text('Encerrar as outras sessões desta conta?','Sign out other sessions of this account?','¿Cerrar las demás sesiones de esta cuenta?'))||!(await active(key)))return;
   await read(auth.signOut({scope:'others'}));
   if(await active(key))status.textContent=text('Renovação das demais sessões cancelada. O acesso atual delas expira com o token.','Other sessions will expire when their tokens expire.','Las demás sesiones caducarán al vencer sus tokens.');
  });
 }
 panel.ontoggle=()=>{
  clear();
  if(panel.open)button(text('Consultar segurança','Check security','Consultar seguridad'),load);
 };
 return panel;
}
