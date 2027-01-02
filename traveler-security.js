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
  button(text('Baixar meus dados','Download my data','Descargar mis datos'),async key=>{
   if(!confirm(text(
    'Gerar um JSON com perfil, preferências, consentimento da Luma, buscas, textos de posts e comentários, mensagens enviadas, anúncios, reservas e solicitações de troca? Sem anexos ou documentos. Salve apenas em um dispositivo privado.',
    'Create a JSON file with your profile, preferences, Luma consent, searches, post and comment text, sent messages, listings, bookings and exchange requests? No attachments or documents. Save only on a private device.',
    '¿Crear un JSON con perfil, preferencias, consentimiento de Luma, búsquedas, textos de publicaciones y comentarios, mensajes enviados, anuncios, reservas y solicitudes de intercambio? Sin adjuntos ni documentos. Guárdalo solo en un dispositivo privado.')))return;
   const valid=()=>key===revision&&panel.isConnected&&panel.open;
   if(!await active(key))return;
   const principal=(await read(auth.getUser())).user;
   if(principal?.id!==owner||!await active(key))return;
   const session=(await read(auth.getSession())).session;
   if(session?.user?.id!==owner)return;
   if(principal.factors?.some(f=>f.status==='verified')&&
      !await requireAuthenticator(auth,{...session,user:principal},lang,valid))return;
   if(!await active(key))return;
   try{
    const {downloadMemberData}=await import('./member-export.js?v=1');
    await downloadMemberData(client,owner,()=>active(key),status,text);
   }catch(error){
    if(!valid())return;
    status.textContent=error.message==='size'?text('O arquivo é grande demais para este download. Solicite a cópia ao suporte.','This file is too large to download here. Request a copy from support.','El archivo es demasiado grande. Solicita una copia a soporte.'):
     text('A cópia não foi concluída. Confira sua sessão e tente novamente.','Copy incomplete. Check your session and retry.','Copia incompleta. Comprueba tu sesión e inténtalo de nuevo.');
   }
  });
  const contacts=document.createElement('div');
  button(text('Contatos bloqueados','Blocked contacts','Contactos bloqueados'),async key=>{
   contacts.replaceChildren();
   const {showBlocked}=await import('./contact-privacy.js?v=1');
   if(await active(key))await showBlocked(contacts,client,owner,lang,()=>key===revision&&panel.isConnected&&panel.open);
  });
  actions.append(contacts);
  const inventory=document.createElement('div');
  inventory.setAttribute('data-sessions','');
  button(text('Ver sessões','View sessions','Ver sesiones'),async key=>{
   inventory.replaceChildren();
   status.textContent=text('Consultando sessões…','Checking sessions…','Consultando sesiones…');
   const rows=await read(client.rpc('my_device_sessions'));
   if(!await active(key))return;
   if(!Array.isArray(rows)||rows.length>20||rows.filter(r=>r.current_session===true).length!==1)throw Error('sessions');
   const list=document.createElement('ul');
   const date=new Intl.DateTimeFormat(({pt:'pt-BR',en:'en',es:'es'})[lang]||'pt-BR',{dateStyle:'medium',timeStyle:'short'});
   for(const row of rows){
    const li=document.createElement('li');
    const platform=['Android','iOS','macOS','Windows','Linux'].includes(row.platform)?row.platform:
      text('Dispositivo não identificado','Unknown device','Dispositivo desconocido');
    const label=row.current_session===true?text('Esta sessão','This session','Esta sesión'):text('Outra sessão','Other session','Otra sesión');
    const parts=[label,platform];
    if(row.started_at&&Number.isFinite(Date.parse(row.started_at)))parts.push(text('Início','Started','Inicio')+' '+date.format(new Date(row.started_at)));
    if(row.expires_at&&Number.isFinite(Date.parse(row.expires_at)))parts.push(text('Expira','Expires','Vence')+' '+date.format(new Date(row.expires_at)));
    li.textContent=parts.join(' · ');li.style.marginBlock='10px';list.append(li);
   }
   status.textContent=text('Até 20 sessões registradas. A lista não indica quem está online.','Up to 20 recorded sessions. This list does not show online status.','Hasta 20 sesiones registradas. La lista no indica quién está en línea.');
   inventory.replaceChildren(list);
  });
  actions.append(inventory);
  button(text('Encerrar outras sessões','Sign out other sessions','Cerrar otras sesiones'),async key=>{
   if(!confirm(text('Encerrar as outras sessões desta conta?','Sign out other sessions of this account?','¿Cerrar las demás sesiones de esta cuenta?'))||!(await active(key)))return;
   const enrolled=factors.all?.length?factors.all:(factors.totp||[]);
   if(enrolled.some(f=>f.status==='verified')){
    const session=(await read(auth.getSession())).session;
    if(session?.user?.id!==owner)return;
    const verified=await requireAuthenticator(auth,{...session,user:{...session.user,factors:enrolled}},lang,()=>key===revision&&panel.isConnected&&panel.open);
    if(!verified||!(await active(key)))return;
   }
   await read(auth.signOut({scope:'others'}));
   inventory.replaceChildren();
   if(await active(key))status.textContent=text('Renovação das demais sessões cancelada. O acesso atual delas expira com o token.','Other sessions will expire when their tokens expire.','Las demás sesiones caducarán al vencer sus tokens.');
  });
 }
 panel.ontoggle=()=>{
  clear();
  if(panel.open)button(text('Consultar segurança','Check security','Consultar seguridad'),load);
 };
 return panel;
}

// Used by regular login and by the separate, in-memory password session for erasure.
export async function requireAuthenticator(auth,session,lang='pt',valid=()=>true){
 const t=(pt,en,es)=>({pt,en,es}[lang]||pt),owner=session?.user?.id;
 if(!owner||!valid())return null;
 const factors=session.user.factors?.filter(f=>f.status==='verified')||[];
 if(!factors.length)return session;
 const read=async request=>{const result=await request;if(result?.error||!result?.data)throw Error('session');return result.data};
 const current=async()=>{
  const active=(await read(auth.getSession())).session;
  return valid()&&active?.user?.id===owner?active:null;
 };
 const confirmed=async()=>{
  // A different tab can replace a token for the same account during the SDK call.
  const before=await current();
  if(!before?.access_token)return null;
  const level=await read(auth.mfa.getAuthenticatorAssuranceLevel());
  if(level.currentLevel!=='aal2')return null;
  const after=await current();
  return after?.access_token===before.access_token?after:null;
 };
 const strong=await confirmed();
 if(strong)return strong;
 const choices=factors.filter(f=>f.factor_type==='totp'&&f.id);
 if(!(await current()))return null;
 return new Promise(resolve=>{
  const el=name=>document.createElement(name),dialog=el('dialog'),form=el('form'),title=el('h2'),status=el('p');
  const code=el('input'),ok=el('button'),cancel=el('button'),choice=el('select'),label=el('label');
  const guarded=()=>valid()&&dialog.isConnected&&!done;
  let done=false;
  const end=result=>{
   if(done)return;
   done=true;code.value='';window.removeEventListener('ss-account-change',abort);
   subscription?.unsubscribe();dialog.close();dialog.remove();resolve(result);
  };
  const abort=()=>end(null);
  let subscription;
  dialog.setAttribute('data-no-translate','');dialog.setAttribute('aria-labelledby','ss-authenticator-title');
  dialog.style.cssText='width:min(390px,92vw);box-sizing:border-box;max-height:90dvh;overflow:auto;border:1px solid #dce4ef;border-radius:22px;padding:24px;background:white;color:#142451;box-shadow:0 22px 90px #14245144';
  title.id='ss-authenticator-title';title.textContent=t('Confirme seu acesso','Verify your sign-in','Confirma tu acceso');
  title.style.cssText='font-size:21px;margin:0';
  status.setAttribute('role','alert');status.style.margin='0';
  code.type='text';code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;code.required=true;
  code.pattern='[0-9]{6}';code.className='input';code.autofocus=true;
  code.style.cssText='width:100%;box-sizing:border-box;font-size:20px;letter-spacing:.25em;margin-top:8px';
  label.textContent=t('Código de seis dígitos do autenticador','Six-digit authenticator code','Código de seis dígitos del autenticador');
  label.append(code);
  ok.type='submit';ok.className='btn blue';ok.textContent=t('Confirmar','Confirm','Confirmar');
  cancel.type='button';cancel.className='btn light';cancel.textContent=t('Cancelar','Cancel','Cancelar');
  form.style.cssText='display:grid;gap:14px;text-align:left';
  form.append(title);
  if(choices.length){
   choice.setAttribute('aria-label',t('Autenticador','Authenticator','Autenticador'));
   for(const [i,f] of choices.entries())choice.add(new Option(f.friendly_name||'TOTP '+(i+1),f.id));
   if(choices.length>1)form.append(choice);
   form.append(label,ok);
  }else status.textContent=t('Método indisponível. Entre em contato com o suporte.','Method unavailable. Contact support.','Método no disponible. Contacta con soporte.');
  form.append(status,cancel);dialog.append(form);document.body.append(dialog);
  dialog.oncancel=e=>{e.preventDefault();abort()};cancel.onclick=abort;
  dialog.onclose=abort;
  dialog.onkeydown=e=>{if(e.key==='Escape')e.stopPropagation()};
  window.addEventListener('ss-account-change',abort);
  subscription=auth.onAuthStateChange((event,next)=>{
   if(event==='SIGNED_OUT'||next?.user?.id!==owner)abort();
  }).data.subscription;
  form.onsubmit=async e=>{
   e.preventDefault();if(!guarded()||ok.disabled||!choices.length||!/^\d{6}$/.test(code.value))return;
   const digits=code.value;code.value='';ok.disabled=true;choice.disabled=true;status.textContent='';
   try{
    if(!await current()||!guarded())return abort();
    const result=await read(auth.mfa.challengeAndVerify({factorId:choice.value,code:digits}));
    if(result.user?.id!==owner||!guarded())return abort();
    const verified=await confirmed();
    if(!verified||!guarded())return abort();
    end(verified);
   }catch{
    if(!guarded())return abort();
    status.textContent=t('Não foi possível confirmar. Confira o código e a conexão.','Check your code and connection and try again.','Revisa el código y la conexión e inténtalo de nuevo.');
    ok.disabled=false;choice.disabled=false;code.focus();
   }
  };
  if(!done)dialog.showModal();
 });
}
