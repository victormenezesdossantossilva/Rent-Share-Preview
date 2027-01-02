
(async function(){
'use strict';
if(!window.supabase?.createClient&&window.__swapstaySupabaseReady){
 try{await window.__swapstaySupabaseReady}catch(e){console.warn('SwapStay Supabase CDN fallback failed',e)}
}
if(!window.supabase?.createClient){
 const app=document.getElementById('app');
 const main=document.getElementById('main');
 if(app&&!document.getElementById('brandIntro'))app.classList.remove('hidden');
 if(main)main.innerHTML='<section class="card" role="alert"><h2>Não foi possível iniciar o SwapStay</h2><p class="muted">A conexão segura não carregou. Verifique sua internet e tente novamente.</p><button class="btn blue" onclick="location.reload()">Tentar novamente</button></section>';
 return;
}
const SUPA_URL='https://zefkspyjhpdcsqtyobck.supabase.co';
const SUPA_KEY='sb_publishable_dcCHrPRnjKNHjkN4HdGcag_g1OWSVjq';
// Only the Auth SDK can confirm recovery. A URL alone must never select an account.
const recoveryLanding=[new URLSearchParams(location.hash.slice(1)),new URLSearchParams(location.search)]
 .some(params=>params.get('type')==='recovery');
let recovery=null;
if(recoveryLanding){
 let confirm;
 const verified=new Promise(resolve=>{confirm=resolve});
 recovery={verified,confirm,owner:null,busy:false,leaving:false};
}
const sb=window.supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.__swapstaySupabase=sb;
const $=id=>document.getElementById(id);
const revealApp=()=>{const app=$('app');if(app&&!document.getElementById('brandIntro'))app.classList.remove('hidden')};
function showStartupRecovery(){
 const main=$('main'),app=$('app');
 if(!main)return;
 const visible=(main.textContent||'').trim();
 if(visible&&!visible.includes('Carregando conteúdo'))return;
 revealApp();
 main.innerHTML='<section class="card" role="alert"><h2>O SwapStay encontrou uma falha ao iniciar</h2><p class="muted">A página não foi apagada. Atualize para tentar novamente; se persistir, envie uma captura desta tela ao suporte.</p><button class="btn blue" onclick="location.reload()">Recarregar SwapStay</button></section>';
}
window.addEventListener('error',event=>{console.error('SwapStay runtime error',event.error||event.message);showStartupRecovery()});
window.addEventListener('unhandledrejection',event=>{console.error('SwapStay async error',event.reason);event.preventDefault();err(event.reason)});
let appLanguage='pt',languageInitialized=false;
let translations=null,translationsPromise=null;
function loadTranslations(){
 if(translations)return Promise.resolve(translations);
 if(!translationsPromise){
  translationsPromise=import('./translations.js').then(module=>{translations=module.translations;return translations}).catch(error=>{
   translationsPromise=null;console.warn('Dicionários de idioma adicionais indisponíveis:',error);return null;
  });
 }
 return translationsPromise;
}

async function translateSwapStay(lang,save=true,root=document.body){
 appLanguage=['pt','en','es'].includes(lang)?lang:'pt';
 if(save)try{localStorage.setItem('swapstay-language',appLanguage)}catch(e){}
 document.documentElement.lang=appLanguage==='pt'?'pt-BR':appLanguage==='en'?'en':'es';
 compactLabels();
 if(save)localizeSaved();
 if(save)document.querySelectorAll('.traveler-center,#ssClubRoom,#helpSearch,#travelServices,[data-owner-dialog],[data-archive-credit],[data-archive-note]').forEach(panel=>panel.dispatchEvent(new Event('ss-panel-language')));
 const dictionary=await loadTranslations();
 if(!dictionary){appLanguage='pt';document.documentElement.lang='pt-BR';compactLabels();return}
 const escapeRegExp=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const translated=new Map();
 const reverse=Object.create(null);
 const preferred=Object.entries(dictionary[appLanguage]||{});
 const otherLanguage=appLanguage==='en'?'es':'en';
 const others=appLanguage==='pt'?[...Object.entries(dictionary.en||{}),...Object.entries(dictionary.es||{})]:Object.entries(dictionary[otherLanguage]||{});
 for(const [key,value] of [...preferred,...others])if(value&&!reverse[value])reverse[value]=key;
 // Keep longest-first replacement and word boundaries. Skip the expensive
 // regular expression when the literal phrase cannot occur in this string.
 const entries=table=>Object.entries(table).sort((a,b)=>b[0].length-a[0].length)
  .map(([from,to])=>[from,to,from.toLowerCase()]);
 const reverseEntries=entries(reverse);
 const sourceEntries=entries(dictionary[appLanguage]||{});
 const replacePhrase=(input,from,to)=>{
  if(!from||from===to)return input;
  if(/^\\s|\\s$/u.test(from))return input.replace(new RegExp(escapeRegExp(from),'giu'),to);
  const pattern=new RegExp('(^|[^\\p{L}\\p{N}])('+escapeRegExp(from)+')(?=$|[^\\p{L}\\p{N}])','giu');
  return input.replace(pattern,(match,prefix)=>prefix+to);
 };
 const translateValue=raw=>{
  if(!raw||appLanguage==='pt'&& !/[A-Za-z]/.test(raw))return raw;
  if(translated.has(raw))return translated.get(raw);
  const key=String(raw).trim();
  const exact=dictionary[appLanguage]?.[key];
  if(exact)return String(raw).replace(key,()=>exact);
  let result=String(raw),lower=result.toLowerCase();
  for(const table of [reverseEntries,sourceEntries]){
   for(const [from,to,literal] of table){
    if(!lower.includes(literal))continue;
    const next=replacePhrase(result,from,to);
    if(next!==result){result=next;lower=result.toLowerCase()}
   }
  }
  translated.set(raw,result);return result;
 };
 const translateNode=node=>{if(node&&node.nodeValue){const next=translateValue(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next}};
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walker.nextNode())){
  const parent=node.parentElement;
  if(!parent||parent.closest('script,style,noscript,textarea,input,select,option,code,pre,[contenteditable="true"],[data-no-translate]'))continue;
  translateNode(node);
 }
 root.querySelectorAll('[placeholder],[aria-label],[title],[alt],option,input[type="button"],input[type="submit"],input[type="reset"]').forEach(el=>{
  if(el.matches('option[data-stay-pt]')){
   const label=el.getAttribute('data-stay-'+appLanguage)||el.dataset.stayPt;
   if(el.textContent!==label)el.textContent=label;
   return;
  }
  if(el.closest('[data-no-translate]'))return;
  for(const attr of ['placeholder','aria-label','title','alt']){
   if(el.hasAttribute(attr)){const raw=el.getAttribute(attr),next=translateValue(raw);if(next!==raw)el.setAttribute(attr,next)}
  }
  if(el.matches('input[type="button"],input[type="submit"],input[type="reset"]')&&el.hasAttribute('value')){
   const raw=el.getAttribute('value'),next=translateValue(raw);if(next!==raw)el.setAttribute('value',next);
  }
  if(el.tagName==='OPTION'){const next=translateValue(el.textContent);if(next!==el.textContent)el.textContent=next}
 });
 if(root===document.body||root.id==='main')compactLabels();
 if(root===document.body){const pageTitle=translateValue(document.title);if(pageTitle!==document.title)document.title=pageTitle;
 const description=document.querySelector('meta[name="description"]');
 if(description){const next=translateValue(description.content);if(next!==description.content)description.content=next}}
 document.querySelectorAll('[data-language]').forEach(button=>button.classList.toggle('active',button.dataset.language===appLanguage));
}
function preferredLanguage(){
 let lang;
 try{lang=localStorage.getItem('swapstay-language')}catch{}
 return ['pt','en','es'].includes(lang)?lang:'pt';
}
function initLanguage(){
 const lang=preferredLanguage();
 // O idioma padrão da interface já é português. Evite percorrer todo o DOM e
 // executar centenas de substituições regex no primeiro carregamento.
 appLanguage=lang;
 if(appLanguage==='pt'){
  document.documentElement.lang='pt-BR';
  document.querySelectorAll('[data-language]').forEach(button=>button.classList.toggle('active',button.dataset.language==='pt'));
 }else translateSwapStay(appLanguage,false);
 if(languageInitialized)return;
 languageInitialized=true;
 document.querySelectorAll('[data-language]').forEach(b=>b.addEventListener('click',()=>translateSwapStay(b.dataset.language)));
 // Tradução incremental somente quando um idioma adicional estiver ativo.
 // O conteúdo nativo e dinâmico do SwapStay é escrito em português.
 const targets=['main','modalroot','side','bottom','auth','toast']
  .map(id=>document.getElementById(id)).filter(Boolean);
 const header=document.querySelector('.top');if(header)targets.push(header);
 targets.forEach(target=>{
  let queued=false;
  new MutationObserver(()=>{
   if(appLanguage==='pt'||queued)return;queued=true;
   requestAnimationFrame(()=>{queued=false;if(appLanguage!=='pt')translateSwapStay(appLanguage,false,target)});
  }).observe(target,{childList:true,subtree:true,characterData:true});
 });
}

let user=null,profile=null,isLumaAdmin=false,page='home',authMode='login',searchText='',filterType='Todos',selectedResortId=null,selectedListing=null,market=[],resorts=[],weeks=[],posts=[],notifications=[],unreadNotificationCount=0,unreadMessageCount=0,notificationChannel=null,messageChannel=null,socialRefreshTimer=null,bookings=[],exchanges=[],conversations=[],activeChat=null,chatChannel=null,chatReconnectTimer=null,chatReconnectAttempts=0,socialChannel=null,storyTimer=null,storyQueue=[],storyIndex=0,selectedPostFiles=[],activeDailyChallenge=null,savedListingIds=[],authCallbackMessage='',chatTab='messages',requestTab='received',requestChannel=null;
const navs=[['home','home','Início'],['traveler','plane','Central do viajante'],['dashboard','layout-dashboard','Painel'],['profile','user-round','Meu perfil'],['clubs','users-round','Club'],['mygroups','users-round','Meus Grupos'],['community','message-circle','Feed'],['socialsearch','search','Pesquisar'],['explore','compass','Explorar destinos'],['stays','briefcase-business','Serviços de Viagem'],['saved','heart','Salvos'],['weeks','calendar-days','Semanas'],['trips','luggage','Minhas viagens'],['chat','messages-square','Chat'],['notifications','bell','Avisos'],['help','circle-help','Ajuda e Luma'],['executive','chart-no-axes-combined','Painel Executivo']];
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(n){const locale=appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR';return Number(n||0).toLocaleString(locale,{style:'currency',currency:'BRL',minimumFractionDigits:Number.isInteger(Number(n))?0:2,maximumFractionDigits:2})}
function date(s){if(!s)return translations?.[appLanguage]?.['Data a combinar']||resetText('Data a combinar','Date to be agreed','Fecha por acordar');let d=new Date(s+'T12:00:00');const locale=appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR';return isNaN(d)?esc(s):d.toLocaleDateString(locale,{day:'2-digit',month:'short'})}
function toast(s){$('toast').textContent=s;$('toast').classList.remove('hidden');clearTimeout(window._toast);window._toast=setTimeout(()=>$('toast').classList.add('hidden'),6000)}
let loadingTasks=0;
function startLoading(title,detail){loadingTasks++}
function updateLoading(title,detail,percent){}
function finishLoading(){loadingTasks=Math.max(0,loadingTasks-1)}
async function uploadFileWithProgress(bucket,path,file,owner=user?.id){
 const ownTask=loadingTasks===0;
 if(ownTask)startLoading('Enviando arquivo…','Preparando transferência');
 try{
  const session=await sb.auth.getSession();
  const token=owner&&user?.id===owner&&!window.__ssSignedOut&&!session.error&&
   session.data?.session?.user?.id===owner&&session.data.session.access_token;
  if(!token)return {data:null,error:Object.assign(new Error('Sua sessão expirou. Entre novamente para enviar arquivos.'),{status:401,stage:'auth'})};
  return await new Promise(resolve=>{
   const xhr=new XMLHttpRequest();
   const cancel=()=>xhr.abort();
   xhr.onabort=()=>resolve({data:null,error:new Error('Transferência interrompida por mudança de conta.')});
   xhr.onloadend=()=>window.removeEventListener('ss-account-change',cancel);
   const url=SUPA_URL+'/storage/v1/object/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/');
   xhr.open('POST',url,true);
   xhr.setRequestHeader('apikey',SUPA_KEY);
   xhr.setRequestHeader('Authorization','Bearer '+token);
   xhr.setRequestHeader('Content-Type',file.type||'application/octet-stream');
   xhr.setRequestHeader('x-upsert','false');
   xhr.timeout=120000;
   xhr.upload.onprogress=e=>{if(e.lengthComputable)updateLoading('Enviando '+file.name,'Transferindo arquivo…',e.loaded/e.total*100)};
   xhr.onload=()=>{
    let body={};
    try{body=JSON.parse(xhr.responseText||'{}')}catch{body={raw:xhr.responseText||''}}
    if(xhr.status>=200&&xhr.status<300){
     updateLoading('Arquivo enviado','Salvando publicação…',100);
     resolve({data:{path},error:null,status:xhr.status});
     return;
    }
    const error=Object.assign(new Error(body.message||body.error||body.msg||'Falha no upload HTTP '+xhr.status+'.'),{
     status:xhr.status,statusText:xhr.statusText||'',response:body,stage:'storage-upload',bucket,path,fileName:file.name,fileType:file.type,fileSize:file.size
    });
    if(bucket!=='verification-documents')console.error('[SwapStay][Storage] Upload recusado pelo servidor:',{status:error.status,statusText:error.statusText,response:error.response,bucket,path,fileName:file.name,fileType:file.type,fileSize:file.size},error);
    resolve({data:null,error,status:xhr.status,response:body});
   };
   xhr.onerror=()=>resolve({data:null,error:Object.assign(new Error('Falha de rede durante o upload.'),{stage:'storage-upload',bucket,path,fileName:file.name,status:0})});
   xhr.ontimeout=()=>resolve({data:null,error:Object.assign(new Error('O upload excedeu o limite de 120 segundos.'),{stage:'storage-upload',bucket,path,fileName:file.name,status:408})});
   window.addEventListener('ss-account-change',cancel,{once:true});
   try{xhr.send(file)}catch(error){window.removeEventListener('ss-account-change',cancel);throw error}
  });
 }finally{
  if(ownTask)finishLoading();
 }
}
function err(e){
 console.error(e);
 const raw=String(e&&e.message?e.message:e||'');
 const marketError=(pt,en,es)=>({pt,en,es}[appLanguage]||pt);
 const known=[
  ['market_terms_required',marketError('As duas partes precisam aceitar os termos vigentes. Confira em Configurações.','Both members must accept the current terms. Check Settings.','Ambas partes deben aceptar los términos vigentes. Consulta Configuración.')],
  ['week_rights_required',marketError('É preciso validar os direitos sobre as semanas. Confira em Minhas semanas.','Week rights require verification. Check My weeks.','Es necesario verificar los derechos sobre las semanas. Consulta Mis semanas.')],
  ['market_paused',marketError('Novas solicitações estão pausadas. Consulte Minhas viagens para acompanhar as existentes.','New requests are paused. Check My trips for existing requests.','Las nuevas solicitudes están pausadas. Consulta Mis viajes.')],
  ['session_required',marketError('Confira sua sessão e o segundo fator.','Check your session and second factor.','Comprueba tu sesión y el segundo factor.')],
  ['contact_unavailable',({pt:'Contato indisponível.',en:'Contact unavailable.',es:'Contacto no disponible.'})[appLanguage]||'Contato indisponível.'],
  ['cpf_registration_required','Cadastre seu CPF com segurança para continuar.'],
  ['identity_verification_required','Cadastre seu CPF com segurança para publicar ofertas.'],
  ['host_role_required','Ative o modo anfitrião no seu perfil para continuar.'],
  ['host_has_active_marketplace_items','Resolva suas ofertas e solicitações antes de desativar o modo anfitrião.'],
  ['week_already_listed','Esta semana já possui uma oferta ativa.'],
  ['week_not_available','Esta semana não está disponível no momento.'],
  ['week_already_booked','Esta semana já recebeu uma solicitação de reserva.'],
  ['rental_bookings_one_pending_per_listing_renter','Você já tem uma solicitação pendente para esta oferta. Acompanhe em Minhas viagens.'],
  ['week_no_longer_available','Esta semana acabou de ser reservada. Atualize a página.'],
  ['offered_week_outside_listing_flexibility','A semana escolhida está fora da flexibilidade de datas desta oferta. Escolha outro período ou envie a solicitação sem indicar uma semana.'],
  ['listing_unavailable','Esta oferta não está mais disponível.'],
  ['booking_not_cancellable_after_confirmation','Reservas confirmadas precisam ser tratadas com o suporte.'],
  ['booking_not_found','Não encontramos essa solicitação de aluguel.'],
  ['request already answered','Esta solicitação já recebeu uma resposta.'],
  ['request not found','Não encontramos essa solicitação de troca.'],
  ['not_authorized','Você não tem permissão para realizar esta ação.'],
  ['verification_already_pending','Você já tem uma solicitação de verificação aguardando análise.'],
  ['verification_rate_limited','Você atingiu o limite de tentativas de verificação. Tente novamente mais tarde.'],
  ['week_committed_cannot_reopen','Esta semana já está vinculada a uma transação concluída e não pode ser reaberta.'],
  ['pending_requests_must_be_resolved_first','Resolva as solicitações pendentes antes de alterar a disponibilidade.']
 ];
 const match=known.find(([code])=>raw.toLowerCase().includes(code.toLowerCase()));
 if(raw.includes('cpf_registration_required')||raw.includes('identity_verification_required')){
  toast('Cadastre seu CPF com segurança para continuar.');
  void go('settings').then(()=>$('trustStart')?.click()).catch(navError=>console.error('CPF navigation',navError));
  return;
 }
 if(raw.includes('host_role_required')){
  toast('Ative o modo anfitrião no seu perfil para continuar.');
  void go('profile').catch(navError=>console.error('Host activation navigation',navError));
  return;
 }
 toast(match?match[1]:(raw||'Ocorreu um erro. Tente novamente.'));
}
const nativeAddEventListener=EventTarget.prototype.addEventListener;
EventTarget.prototype.addEventListener=function(type,listener,options){if(type==='submit'&&this instanceof HTMLFormElement&&this.id!=='authform'&&this.id!=='recoverywrap'&&this.id!=='eraseForm'&&this.id!=='sendform'&&this.id!=='cpfRegistrationForm'&&this.id!=='ssCustomGroupForm'&&!this.matches('#userReviewForm,#ssGroupPostForm,[data-group-comment],#tc-plan-form,#ssClubRoomPostForm,[data-room-comment],.sac-case-form')&&typeof listener==='function'){const form=this;const wrapped=async function(event){if(form.dataset.busySubmit==='1'){event.preventDefault();return}form.dataset.busySubmit='1';const button=form.querySelector('button[type="submit"],button:not([type])');const previous=button?.textContent;if(button){button.disabled=true;button.textContent='Processando…'}startLoading('Salvando informações…');try{return await listener.call(this,event)}finally{if(button){button.disabled=false;button.textContent=previous||'Enviar'}delete form.dataset.busySubmit;finishLoading()}};return nativeAddEventListener.call(this,type,wrapped,options)}return nativeAddEventListener.call(this,type,listener,options)}
function head(t,s,extra){return '<div class="head"><div><h1>'+t+'</h1><div class="muted small">'+(s||'')+'</div></div>'+(extra||'')+'</div>'}
function navIcon(name){const p={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',plane:'<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>', 'layout-dashboard':'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/>', 'user-round':'<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>', 'users-round':'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>', 'message-circle':'<path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 21l2.1-5.3A8.5 8.5 0 1 1 21 11.5Z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>', 'briefcase-business':'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',heart:'<path d="M20.8 8.7c0 5.5-8.8 11.3-8.8 11.3S3.2 14.2 3.2 8.7A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.5Z"/>','calendar-days':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',luggage:'<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2M8 21v-3M16 21v-3M8 11v6M16 11v6"/>','messages-square':'<path d="M21 15a3 3 0 0 1-3 3H8l-5 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z"/><path d="M8 9h8M8 13h5"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',star:'<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>','circle-help':'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.2 1.2-1.9 1.4-1.9 3M12 17h.01"/>','chart-no-axes-combined':'<path d="M3 3v18h18M7 14l4-4 4 3 6-7"/><path d="M17 6h4v4"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'};return '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(p[name]||p['circle-help'])+'</svg>'}
function navMarkup(){return navs.filter(n=>n[0]!=='executive'||isLumaAdmin).map(n=>'<button class="navbtn '+(page===n[0]?'active':'')+'" data-page="'+n[0]+'" '+(page===n[0]?'aria-current="page"':'')+'><span>'+navIcon(n[1])+'</span>'+n[2]+(n[0]==='notifications'&&unreadNotificationCount?'<i class="nav-unread-count">'+(unreadNotificationCount>99?'99+':unreadNotificationCount)+'</i>':'')+(n[0]==='chat'&&unreadMessageCount?'<i class="nav-unread-count">'+(unreadMessageCount>99?'99+':unreadMessageCount)+'</i>':'')+'</button>').join('')}
function compactLabels(){
 const labels={
  home:['Início','Home','Inicio'],
  community:['Feed','Feed','Social'],
  explore:['Explorar','Explore','Explorar'],
  profile:['Perfil','Profile','Perfil'],
  more:['Menu','Menu','Menú']
 };
 const descriptions={
  community:['Feed da comunidade','Community feed','Social de la comunidad'],
  explore:['Explorar destinos','Explore destinations','Explorar destinos'],
  profile:['Meu perfil','My profile','Mi perfil'],
  more:['Abrir todas as abas do SwapStay','Open all SwapStay tabs','Abrir todas las pestañas de SwapStay']
 };
 for(const button of document.querySelectorAll('#bottom button')){
  const id=button.dataset.page||'more',span=button.querySelector('span');
  if(!span||!labels[id])continue;
  const label=resetText(...labels[id]);
  if(span.textContent!==label)span.textContent=label;
  button.setAttribute('aria-label',resetText(...(descriptions[id]||labels[id])));
 }
 const search=document.getElementById('homeSearchInput');
 if(search)search.placeholder=resetText('Destino ou tipo de viagem','Destination or trip style','Destino o tipo de viaje');
}
function drawNav(){ $('bottom').setAttribute('data-no-translate','');$('side').innerHTML=navMarkup()+'<div class="notice">Conta conectada à plataforma SwapStay. Dados reais aparecem conforme permissões e conteúdo cadastrado.</div>'; const primaryNav=['home','community','explore','profile'].map(id=>navs.find(n=>n[0]===id)); $('bottom').innerHTML=primaryNav.map(n=>'<button type="button" class="'+(page===n[0]?'active':'')+'" data-page="'+n[0]+'" aria-label="'+n[2]+'" '+(page===n[0]?'aria-current="page"':'')+'><b>'+navIcon(n[1])+'</b><span>'+(n[0]==='profile'?'Perfil':n[2])+'</span></button>').join('')+'<button type="button" class="'+(!primaryNav.some(n=>n[0]===page)?'active':'')+'" data-mobile-more aria-label="Abrir todas as abas do SwapStay" aria-haspopup="dialog" aria-expanded="false"><b>'+navIcon('menu')+'</b><span>Menu</span></button>';compactLabels();const bell=$("headerNoticeCount");if(bell){bell.textContent=unreadNotificationCount>99?'99+':String(unreadNotificationCount);bell.classList.toggle('hidden',!unreadNotificationCount);bell.setAttribute('aria-label',unreadNotificationCount+' notificações não lidas')}const chatBadge=$("headerChatCount");if(chatBadge){chatBadge.textContent=unreadMessageCount>99?'99+':String(unreadMessageCount);chatBadge.classList.toggle('hidden',!unreadMessageCount);chatBadge.setAttribute('aria-label',unreadMessageCount+' mensagens não lidas')} }
const install=window.swapstayInstall;
const installText=(pt,en,es)=>({pt,en,es})[appLanguage]||pt;
window.addEventListener('appinstalled',()=>{
 if($('modalroot')?.querySelector('.install-guide-grid'))closeModal();
 toast(installText('SwapStay instalado neste dispositivo.','SwapStay installed on this device.','SwapStay instalado en este dispositivo.'));
});
async function openInstallGuide(){
 if(install.isInstalled())return;
 const prior=$('modalroot').firstElementChild;
 install.removeBanner();
 await ensureSecondaryStyles();
 if(install.isInstalled()||$('modalroot').firstElementChild!==prior)return;
 const ios=install.isIOS(),android=/android/i.test(navigator.userAgent);
 const title=ios?'iPhone / iPad':android?'Android':installText('Computador','Computer','Computadora');
 const steps=ios?installText(
  'No Safari, toque em <strong>Compartilhar</strong>. Escolha <strong>Adicionar à Tela de Início</strong> e confirme em <strong>Adicionar</strong>.',
  'In Safari, tap <strong>Share</strong>. Choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.',
  'En Safari, toca <strong>Compartir</strong>. Elige <strong>Añadir a pantalla de inicio</strong> y confirma con <strong>Añadir</strong>.'):
  android?installText(
   'Abra o menu <strong>⋮</strong> do Chrome. Selecione <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong> e confirme.',
   'Open the Chrome <strong>⋮</strong> menu. Choose <strong>Install app</strong> or <strong>Add to Home screen</strong> and confirm.',
   'Abre el menú <strong>⋮</strong> de Chrome. Elige <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong> y confirma.'):
  installText('No Chrome ou Edge, use o ícone de instalação na barra de endereço ou a opção de instalar no menu do navegador.',
   'In Chrome or Edge, use the install icon in the address bar or the install option in the browser menu.',
   'En Chrome o Edge, usa el icono de instalación de la barra de direcciones o la opción de instalar del menú.');
 const action=install.available()?'<button type="button" class="btn blue block" data-run-install>'+installText('Instalar SwapStay agora','Install SwapStay now','Instalar SwapStay ahora')+'</button>':'';
 const next=installText('Abra pelo ícone do SwapStay, entre na sua conta e escolha <strong>Notificações</strong> para ativar os alertas neste aparelho.',
  'Open the SwapStay icon, sign in and choose <strong>Notifications</strong> to enable alerts on this device.',
  'Abre el icono de SwapStay, inicia sesión y elige <strong>Notificaciones</strong> para activar los avisos en este dispositivo.');
 modal(installText('Instalar SwapStay','Install SwapStay','Instalar SwapStay'),'<div data-no-translate>'+action+
  '<div class="install-guide-grid" style="grid-template-columns:1fr"><article class="install-guide-card"><b>'+title+'</b><p>'+steps+'</p></article></div><p class="muted">'+next+'</p></div>');
}
async function runInstallPrompt(){
 const button=$('modalroot')?.querySelector('[data-run-install]');
 if(button?.disabled)return;
 if(button)button.disabled=true;
 const outcome=await install.request();
 if(!button?.isConnected||outcome==='pending')return;
 if(outcome==='accepted'||outcome==='installed'){closeModal();return}
 button.remove();
 if(outcome==='dismissed')toast(installText('Você pode instalar mais tarde pelo menu do navegador.','You can install later in the browser menu.','Puedes instalar más tarde desde el menú del navegador.'));
}
function modal(title,body){$('modalroot').innerHTML='<div class="modalback" data-backdrop><section class="modal" role="dialog" aria-modal="true"><div class="modalhead"><h2>'+esc(title)+'</h2><button class="close" data-close aria-label="Fechar">×</button></div><div style="height:1px;background:#e2e9f2;margin:13px 0"></div>'+body+'</section></div>'}
let mobileMenuScrollY=null;
function lockMobileMenuScroll(){if(mobileMenuScrollY!==null)return;mobileMenuScrollY=window.scrollY||window.pageYOffset||0;document.documentElement.classList.add('ss-menu-open');document.body.classList.add('ss-menu-open');document.body.style.position='fixed';document.body.style.top='-'+mobileMenuScrollY+'px';document.body.style.left='0';document.body.style.right='0';document.body.style.width='100%';document.body.style.overflow='hidden'}
function unlockMobileMenuScroll(){if(mobileMenuScrollY===null)return;const y=mobileMenuScrollY;mobileMenuScrollY=null;document.documentElement.classList.remove('ss-menu-open');document.body.classList.remove('ss-menu-open');document.body.style.position='';document.body.style.top='';document.body.style.left='';document.body.style.right='';document.body.style.width='';document.body.style.overflow='';window.scrollTo(0,y)}
function openMobileNavigationMenu(){
 const groups=[{title:'Planejar e viajar',desc:'Organize sua próxima experiência.',ids:['traveler','explore','stays','trips']},{title:'Comunidade',desc:'Conecte-se com outros viajantes.',ids:['clubs','mygroups','community','socialsearch','chat']},{title:'Minha conta',desc:'Acompanhe seus dados e atividades.',ids:['home','dashboard','profile','saved','weeks','notifications']}];
 const descriptions={traveler:'Serviços e ferramentas para sua viagem',explore:'Descubra destinos e hospedagens',stays:'Serviços, experiências e parceiros',trips:'Acompanhe seus planos e viagens',mygroups:'Grupos que você criou ou dos quais participa',clubs:'Participe dos clubes de viajantes',community:'Veja histórias e publicações',socialsearch:'Encontre pessoas da comunidade',chat:'Suas conversas e mensagens',home:'Volte para a página inicial',dashboard:'Resumo da sua atividade',profile:'Seus dados e preferências',saved:'Ofertas que você guardou',weeks:'Gerencie suas semanas anunciadas',notifications:'Atualizações e solicitações'};
 const sections=groups.map(group=>{const items=group.ids.map(id=>{const n=navs.find(item=>item[0]===id);if(!n)return '';const unread=id==='notifications'?unreadNotificationCount:id==='chat'?unreadMessageCount:0;const badge=unread?'<i class="ss-mobile-menu-badge">'+(unread>99?'99+':unread)+'</i>':'';return '<button type="button" class="ss-mobile-menu-item '+(page===id?'active':'')+'" data-page="'+id+'" data-mobile-more-page aria-label="Abrir '+esc(n[2])+'" '+(page===id?'aria-current="page"':'')+'><span class="ss-mobile-menu-icon">'+navIcon(n[1])+'</span><span class="ss-mobile-menu-copy"><b>'+esc(n[2])+'</b><small>'+descriptions[id]+'</small></span>'+badge+'<span class="ss-mobile-menu-arrow" aria-hidden="true">›</span></button>'}).join('');return '<section class="ss-mobile-menu-section"><div class="ss-mobile-menu-section-head"><h3>'+group.title+'</h3><p>'+group.desc+'</p></div><div class="ss-mobile-menu-list">'+items+'</div></section>'}).join('');
 lockMobileMenuScroll();modal('Explore o SwapStay','<p class="ss-mobile-menu-intro">Tudo o que você precisa, organizado em um só lugar.</p><div class="ss-mobile-menu-content">'+sections+'</div>');
 const root=$('modalroot');root.querySelector('.modalback')?.classList.add('ss-mobile-menu-backdrop');root.querySelector('.modal')?.classList.add('ss-mobile-menu-modal');const trigger=$('bottom')?.querySelector('[data-mobile-more]');if(trigger)trigger.setAttribute('aria-expanded','true');
}
function closeModal(){$('modalroot').innerHTML='';unlockMobileMenuScroll();const trigger=$('bottom')?.querySelector('[data-mobile-more]');if(trigger)trigger.setAttribute('aria-expanded','false')}
// The static build declares the service contract deployed alongside it.
// An unsuccessful request must never trigger a second, less strict operation.
function supportsService(name){
 const services=document.head.querySelector('meta[name="swapstay-services"]')?.content||'';
 return services.split(/\s+/).includes(name);
}
async function callApi(op,body,expectedOwner){
 const checkSession=session=>{
  if(expectedOwner&&(session?.user?.id!==expectedOwner||user?.id!==expectedOwner))throw new Error('account_changed');
 };
 const getAccessToken=async()=>{
  const current=await sb.auth.getSession();
  if(current.error)throw new Error('Não foi possível validar sua sessão por uma instabilidade de conexão. Seus dados foram preservados; tente novamente.');
  let token=current.data.session?.access_token;
  if(token)checkSession(current.data.session);
  if(!token){
   const refreshed=await sb.auth.refreshSession();
   if(refreshed.error){
    if(/network|fetch|timeout|failed to fetch/i.test(refreshed.error.message||''))throw new Error('A conexão está instável. Não saímos da sua conta; tente novamente em instantes.');
    throw new Error('Sua sessão expirou. Entre novamente para continuar.');
   }
   checkSession(refreshed.data.session);
   token=refreshed.data.session?.access_token;
  }
  if(!token)throw new Error('Sua sessão expirou. Entre novamente para continuar.');
  return token;
 };
 const send=async token=>{
  if(expectedOwner&&user?.id!==expectedOwner)throw new Error('account_changed');
  return fetch(SUPA_URL+'/functions/v1/rent-share-api?op='+encodeURIComponent(op),{method:'POST',headers:{Authorization:'Bearer '+token,apikey:SUPA_KEY,'Content-Type':'application/json'},body:JSON.stringify(body||{})});
 };
 let token=await getAccessToken(),response=await send(token);
 if(response.status===401){
  const refreshed=await sb.auth.refreshSession();
  if(refreshed.error){
   if(/network|fetch|timeout|failed to fetch/i.test(refreshed.error.message||''))throw new Error('A conexão está instável. Não saímos da sua conta; tente novamente em instantes.');
   throw new Error('Sua sessão expirou. Entre novamente para continuar.');
  }
  checkSession(refreshed.data.session);
  token=refreshed.data.session?.access_token;
  if(!token)throw new Error('Sua sessão expirou. Entre novamente para continuar.');
  response=await send(token);
 }
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'Não foi possível concluir a operação.');
 return data;
}
function authMsg(s,ok=false){const el=$('authmsg');el.textContent=s||'';const success=ok||/conectando|conta criada|senha atualizada|solicitação aceita|link validado|e-mail confirmado|entrando/i.test(s||'');el.className='auth-feedback'+(success?' success':'')}
function setAuthMode(m){authMode=m;document.querySelectorAll('[data-authmode]').forEach(b=>b.classList.toggle('active',b.dataset.authmode===m));$('namewrap').classList.toggle('hidden',m!=='signup');$('signupHandle').classList.toggle('hidden',m!=='signup');$('signupLocation').classList.toggle('hidden',m!=='signup');$('signupLocation').setAttribute('aria-hidden',String(m!=='signup'));$('signupConsents').classList.toggle('hidden',m!=='signup');$('authsubmit').textContent=m==='signup'?'Criar conta':'Entrar';$('authpass').autocomplete=m==='signup'?'new-password':'current-password';$('authusername').required=m==='signup';$('authmsg').textContent=''}
let authScreensPromise=null;
function ensureAuthScreens(){if(!authScreensPromise)authScreensPromise=import('/auth-screens.20261227.js?v=20270102-global-v43').catch(error=>{authScreensPromise=null;throw error});return authScreensPromise}
async function authSubmit(e){e.preventDefault();const module=await ensureAuthScreens();return module.authSubmit(e)}
function resetText(pt,en,es){return ({pt,en,es})[appLanguage]||pt}
function showPasswordForm(){
 document.documentElement.lang=appLanguage==='pt'?'pt-BR':appLanguage;
 $('brandIntro')?.remove();
 $('app').classList.add('hidden');
 $('auth').classList.add('recovering');
 $('auth').setAttribute('aria-labelledby','resetTitle');
 $('authmsg').setAttribute('data-no-translate','');
 $('closeauth').setAttribute('aria-label',resetText('Cancelar recuperação','Cancel recovery','Cancelar recuperación'));
 $('resetTitle').textContent=resetText('Crie uma nova senha','Create a new password','Crea una nueva contraseña');
 $('resetLabel').textContent=resetText('Nova senha','New password','Nueva contraseña');
 $('resetHint').textContent=resetText('Use pelo menos 8 caracteres, com letra maiúscula, minúscula, número e símbolo.',
  'Use at least 8 characters with uppercase and lowercase letters, a number and a symbol.',
  'Usa al menos 8 caracteres con mayúscula, minúscula, número y símbolo.');
 $('savepassword').textContent=resetText('Salvar nova senha','Save password','Guardar contraseña');
 $('recoverywrap').classList.remove('hidden');
 $('newpassword').value='';
 openAuth();authMsg('');$('newpassword').focus();
}
function clearPasswordForm(){
 recovery=null;
 $('newpassword').value='';
 $('recoverywrap').classList.add('hidden');
 $('auth').classList.remove('recovering');
 $('auth').setAttribute('aria-labelledby','authheading');
 $('authmsg').removeAttribute('data-no-translate');
 $('closeauth').setAttribute('aria-label',resetText('Fechar janela de login','Close login','Cerrar inicio de sesión'));
 authMsg('');
}
function exitChangedRecovery(){
 clearPasswordForm();
 clearAccountUI();
 location.replace(location.pathname);
}
async function savePassword(cancel=false){
 const task=recovery;
 if(!task?.owner||task.busy)return;
 task.busy=true;
 const button=$('savepassword');
 button.disabled=true;button.setAttribute('aria-busy','true');
 $('closeauth').disabled=true;
 $('newpassword').readOnly=true;
 try{
  const module=cancel?null:await ensureAuthScreens();
  const {data,error}=await sb.auth.getSession();
  if(task!==recovery)return;
  if(error)throw error;
  if(data?.session?.user?.id!==task.owner){exitChangedRecovery();return}
  if(!cancel&&!task.saved){
   if(data.session.user.factors?.some(f=>f.status==='verified')){
    const {requireAuthenticator}=await import('./traveler-security.js?v=5');
    const verified=await requireAuthenticator(sb.auth,data.session,appLanguage,()=>task===recovery&&!window.__ssSignedOut);
    if(task!==recovery)return;
    if(!verified){
     $('newpassword').value='';
     authMsg(resetText('Confirme o segundo fator para alterar a senha.','Verify your second factor to change your password.','Confirma el segundo factor para cambiar la contraseña.'));
     return;
    }
   }
   if(!await module.savePassword(task.owner)||task!==recovery)return;
   task.saved=true;
   $('newpassword').value='';
  }
  // The older Pages host and the official domain cannot share the recovery session.
  // End only this local session before opening the official login, without URL credentials.
  if(cancel||location.origin==='https://rent-share-preview2.pages.dev'){
   task.leaving=true;
   // Local sign-out emits SIGNED_OUT even if the final network request fails.
   const result=await sb.auth.signOut({scope:'local'}).catch(error=>({error}));
   if(task!==recovery)return;
   task.leaving=false;
   if(result.error&&!task.localEnded)throw result.error;
   clearPasswordForm();clearAccountUI();
   location.replace(cancel?location.pathname+'?login=1':'https://swapstay.com.br/?login=1');
   return;
  }
  clearPasswordForm();
  $('auth').classList.add('hidden');
  toast(resetText('Senha atualizada.','Password updated.','Contraseña actualizada.'));
  await boot();
 }catch{
  if(task!==recovery)return;
  task.leaving=false;
  if(task.saved){
   button.textContent=resetText('Continuar','Continue','Continuar');
   authMsg(resetText('Senha atualizada. Verifique a conexão e toque em Continuar para sair desta sessão.',
    'Password updated. Check your connection and tap Continue to sign out.',
    'Contraseña actualizada. Comprueba tu conexión y pulsa Continuar para cerrar la sesión.'));
  }else authMsg(resetText('Verifique sua conexão e tente novamente.','Check your connection and try again.','Comprueba tu conexión e inténtalo de nuevo.'));
 }finally{
  if(!recovery||task===recovery){
   task.busy=false;button.disabled=false;button.removeAttribute('aria-busy');
   $('newpassword').readOnly=!!recovery?.saved;$('closeauth').disabled=false;
  }
 }
}
// Both password recovery entry points use the same confirmed return origin.
function requestPasswordReset(email){
 return sb.auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:'https://rent-share-preview2.pages.dev/'});
}
async function forgot(){const module=await ensureAuthScreens();return module.forgot()}
async function oauth(provider){const module=await ensureAuthScreens();return module.oauth(provider)}
async function sendOtp(){const module=await ensureAuthScreens();return module.sendOtp()}
async function verifyOtp(){const module=await ensureAuthScreens();return module.verifyOtp()}
let bootPromise=null,sessionLookupFailed=false;

async function onboardingPage(){const module=await ensureAuthScreens();return module.onboardingPage()}

// An Explore link takes priority over restoration only for this navigation.
// Consume its fragment so a later reload can resume the newly applied filters.
function consumeExploreLink(){
 if(location.hash!=='#explore')return false;
 try{history.replaceState(history.state,document.title,location.pathname+location.search)}catch{}
 return true;
}
window.addEventListener('hashchange',()=>{
 if(!window.__ssSignedOut&&consumeExploreLink())void go('explore').catch(err);
});

function boot(){
 if(window.__ssSignedOut||recovery)return Promise.resolve();
 if(awaitingLinkDismissal){awaitingLinkDismissal=false;authCallbackMessage=''}
 initLanguage();
 if(bootPromise)return bootPromise;
 startLoading('Conectando ao SwapStay…','Verificando sua sessão e carregando seus dados');
 bootPromise=(async()=>{
  let ss=null;try{ss=await sb.auth.getSession();if(ss.error)throw ss.error;sessionLookupFailed=false}catch(sessionError){sessionLookupFailed=true;throw sessionError}const previous=user?.id;
  if(window.__ssSignedOut)return;
  const candidate=ss.data.session;
  if(candidate?.user?.factors?.some(f=>f.status==='verified')){
   $('authpass').value='';
   sessionLookupFailed=true;
   const {requireAuthenticator}=await import('./traveler-security.js?v=5');
   const verified=await requireAuthenticator(sb.auth,candidate,appLanguage,()=>!window.__ssSignedOut);
   sessionLookupFailed=false;
   if(window.__ssSignedOut)return;
   if(!verified){
    const active=await sb.auth.getSession();
    if(!active.error&&active.data?.session?.user?.id===candidate.user.id){
     const result=await sb.auth.signOut({scope:'local'});
     if(result.error){sessionLookupFailed=true;throw Error('session')}
     returnToLogin();
    }else{clearAccountUI();location.replace(location.pathname)}
    return;
   }
   ss={data:{session:verified}};
  }
  user=ss.data.session&&ss.data.session.user;
  if(previous!==user?.id)window.dispatchEvent(new Event('ss-account-change'));
  bindTabToAccount(user?.id);
  const startVersion=navigationVersion;
  const params=new URLSearchParams(location.search);
  const requestedAction=authCallbackMessage||['openResort','openListing','openChat','openNotifications','login','post','code'].some(k=>params.has(k));
  const exploreLink=!requestedAction&&consumeExploreLink();
  const explicitTarget=requestedAction||exploreLink||location.hash;
  const resume=!explicitTarget&&window.__swapstayReadExplore?.();
  const stillHere=()=>startVersion===navigationVersion&&!window.__ssSignedOut&&resume.owner===(user?.id||'guest');
  isLumaAdmin=false;
  if(!user){
   profile={full_name:'viajante',id:null};
   revealApp();$('accountbtn').classList.remove('hidden');$('signout').classList.add('hidden');
   if(new URLSearchParams(location.search).get('login')==='1'){history.replaceState({},'',location.pathname);setAuthMode('login');openAuth()}else if(authCallbackMessage){$('auth').classList.remove('hidden');authMsg(authCallbackMessage)}else $('auth').classList.add('hidden');
   if(exploreLink){
    await loadBase({resumeExplore:true});
    if(startVersion===navigationVersion&&!user&&!window.__ssSignedOut)await go('explore');
    return;
   }
   if(resume&&resume.page!=='details'){
    await loadBase({resumeExplore:true});
    if(stillHere()){
     if(resume.page==='resort')selectedResortId=resume.explore.id;
     await navigateToPage(resume.page,resume);
     window.__swapstayRestoreSnapshot?.();
    }
    return;
   }
   const publicResort=params.get('openResort');if(publicResort){await loadBase();selectedResortId=publicResort;await go('resort')}else{const catalogLoad=loadBase();await go('home');catalogLoad.then(()=>{
    if(user)return;
    if(page==='home')return home();
    // The visitor may have opened Explore while the initial catalog request was in flight.
    if(page==='explore'&&resorts.length&&$('exploresearch')&&!document.querySelector('.explore-resort-grid .resort-card'))return explore();
   }).catch(error=>{console.warn('Catálogo público ainda não disponível; a página inicial permanece acessível:',error)})}return;
  }
  try{const adminCheck=await sb.from('luma_crm_admins').select('user_id').eq('user_id',user.id).maybeSingle();isLumaAdmin=!adminCheck.error&&!!adminCheck.data}catch(adminError){isLumaAdmin=false;console.warn('Admin panel check unavailable:',adminError)}
  const fallbackProfile={id:user.id,full_name:user.user_metadata?.full_name||user.user_metadata?.name||user.email?.split('@')[0]||'Usuário',username:'',avatar_url:null,bio:'',city:'',state:'',country:'BR',has_verified_badge:false};
  try{
   const p=await sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge,created_at,updated_at').eq('id',user.id).maybeSingle();
   if(p.error){console.warn('profile load',p.error);profile=fallbackProfile}
   else profile=p.data||null;
   if(!profile){
    const up=await sb.from('profiles').insert({id:user.id,full_name:fallbackProfile.full_name}).select('id,full_name,username,avatar_url,bio,city,state,country,created_at,updated_at').maybeSingle();
    if(up.error){console.warn('profile create',up.error);profile=fallbackProfile}else profile=up.data||fallbackProfile;
   }
  }catch(profileError){console.warn('profile fallback',profileError);profile=fallbackProfile}
  try{const flags=await sb.rpc('get_my_profile_flags');if(flags.error)throw flags.error;if(flags.data)profile={...profile,...flags.data};}catch(flagsError){console.warn('Private profile flags unavailable; continuing with safe defaults:',flagsError);profile={...profile,account_roles:profile.account_roles||['traveler'],onboarding_completed:profile.onboarding_completed===true};}
  $('auth').classList.add('hidden');revealApp();$('accountbtn').classList.add('hidden');$('signout').classList.remove('hidden');
  try{await loadBase({deferCatalog:true,resumeExplore:!!resume||exploreLink})}catch(dataError){console.error('loadBase',dataError);toast('Você entrou. Alguns dados ainda não carregaram; tente atualizar a página.')}
  if(profile?.onboarding_completed!==true){try{const quickStart=await sb.rpc('complete_my_onboarding',{p_roles:['traveler']});if(!quickStart.error&&quickStart.data===true){profile={...profile,account_roles:['traveler'],onboarding_completed:true};const refreshed=await sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge,created_at,updated_at').eq('id',user.id).maybeSingle();if(!refreshed.error&&refreshed.data)profile={...profile,...refreshed.data}}else console.warn('Onboarding não bloqueia o acesso inicial:',quickStart.error||quickStart.data)}catch(onboardingError){console.warn('Onboarding adiado; app permanece acessível:',onboardingError)}}
  try{await initNotificationRealtime()}catch(notificationError){console.warn('Notificações em tempo real indisponíveis; a navegação continuará:',notificationError)}
  let restorePage='home',restoreProfile=null;const pushChat=new URLSearchParams(location.search).get('openChat'),pushNotifications=new URLSearchParams(location.search).get('openNotifications'),pushListing=new URLSearchParams(location.search).get('openListing');const publicResort=new URLSearchParams(location.search).get('openResort');try{restorePage=sessionStorage.getItem('swapstay-current-page')||'home';restoreProfile=sessionStorage.getItem('swapstay-public-profile');selectedListing=sessionStorage.getItem('swapstay-selected-listing');selectedResortId=sessionStorage.getItem('swapstay-selected-resort');activeChat=sessionStorage.getItem('swapstay-active-chat')}catch(e){}
  if(exploreLink){
   if(startVersion===navigationVersion&&!window.__ssSignedOut)await go('explore');
   return;
  }
  if(resume&&!stillHere())return;
  try{if(resume){await navigateToPage(resume.page,resume)}else if(publicResort){selectedResortId=publicResort;await go('resort');history.replaceState({},document.title,location.pathname)}else if(pushListing){selectedListing=pushListing;await go('details');history.replaceState({},document.title,location.pathname)}else if(pushChat){activeChat=pushChat;await go('chatroom');history.replaceState({},document.title,location.pathname)}else if(pushNotifications){await go('notifications');history.replaceState({},document.title,location.pathname)}else if(restorePage==='publicprofile'&&restoreProfile)await publicProfileModal(restoreProfile);else if(['home','dashboard','explore','socialsearch','saved','weeks','community','clubs','mygroups','trips','chat','chatroom','profile','notifications','details','resort','traveler','stays','help','executive'].includes(restorePage))await go(restorePage);else await go('home');if(!explicitTarget)window.__swapstayRestoreSnapshot?.()}catch(pageError){console.error('home',pageError);$('main').innerHTML='<section class="card"><h2>Você está conectado!</h2><p>A página inicial não carregou agora. Atualize a página para tentar novamente.</p><button class="primary" onclick="location.reload()">Recarregar</button></section>'}
 })().catch(e=>{
  console.error('boot',e);
  if(user){
   profile=profile||{id:user.id,full_name:user.email||'Usuário',username:'',bio:'',city:'',state:'',country:'BR',has_verified_badge:false};
   $('auth').classList.add('hidden');revealApp();$('accountbtn').classList.add('hidden');$('signout').classList.remove('hidden');
   $('main').innerHTML='<section class="card"><h2>Sua conta está autenticada</h2><p>Ocorreu uma falha ao carregar parte do SwapStay: '+esc(e.message||'erro inesperado')+'</p><button class="primary" onclick="location.reload()">Tentar novamente</button></section>';
  }else if(sessionLookupFailed){revealApp();$('auth').classList.add('hidden');$('main').innerHTML='<section class="card" role="alert"><h2>Não foi possível validar sua sessão agora</h2><p class="muted">Isso pode ser uma instabilidade de conexão. Seus dados não foram apagados e você não precisa criar outra conta. Tente novamente quando a conexão estabilizar.</p><button class="btn blue" onclick="location.reload()">Tentar novamente</button></section>'}else{revealApp();$('main').innerHTML='<section class="card" role="alert"><h2>Não foi possível carregar o SwapStay</h2><p class="muted">'+esc(e.message||'Ocorreu uma falha na conexão. Verifique sua internet e tente novamente.')+'</p><button class="btn blue" onclick="location.reload()">Tentar novamente</button></section>';err(e);$('auth').classList.remove('hidden')}
 }).finally(()=>{bootPromise=null;finishLoading()});
 return bootPromise;
}

const brStates=[['AC','Acre'],['AL','Alagoas'],['AP','Amapá'],['AM','Amazonas'],['BA','Bahia'],['CE','Ceará'],['DF','Distrito Federal'],['ES','Espírito Santo'],['GO','Goiás'],['MA','Maranhão'],['MT','Mato Grosso'],['MS','Mato Grosso do Sul'],['MG','Minas Gerais'],['PA','Pará'],['PB','Paraíba'],['PR','Paraná'],['PE','Pernambuco'],['PI','Piauí'],['RJ','Rio de Janeiro'],['RN','Rio Grande do Norte'],['RS','Rio Grande do Sul'],['RO','Rondônia'],['RR','Roraima'],['SC','Santa Catarina'],['SP','São Paulo'],['SE','Sergipe'],['TO','Tocantins']];
const isoCountries='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
let emojiPickerModulePromise=null;
function attachEmojiPicker(input){
 if(!input||input.dataset.emojiReady)return;
 if(!emojiPickerModulePromise)emojiPickerModulePromise=import('/emoji-picker.20261227.js').catch(error=>{
  emojiPickerModulePromise=null;
  console.warn('Teclado de emojis indisponível no momento:',error);
  return null;
 });
 return emojiPickerModulePromise.then(module=>module?.attachEmojiPicker(input));
}
async function locationFetch(url,{signal}={}){
 const c=new AbortController(),abort=()=>c.abort();
 if(signal?.aborted)abort();
 signal?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,5000);
 try{
  const response=await fetch(url,{signal:c.signal});
  if(!response.ok)throw Error('Serviço de localização indisponível.');
  const data=await response.json();
  return {ok:true,json:async()=>data};
 }catch(error){if(c.signal.aborted&&!signal?.aborted)throw Error('Consulta demorou demais. Preencha manualmente.');throw error}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
}
function attachPhotonAutocomplete(input,opts={}){
 if(!input||input.dataset.locationAutocomplete)return;input.dataset.locationAutocomplete='1';input.removeAttribute('list');
 const wrap=document.createElement('div');wrap.className='photon-wrap';input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
 const panel=document.createElement('div');panel.className='photon-suggestions hidden';panel.setAttribute('role','listbox');wrap.appendChild(panel);
 let timer,controller,seq=0;
 const close=()=>{seq++;clearTimeout(timer);controller?.abort();panel.classList.add('hidden');panel.replaceChildren()};
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const show=(msg)=>{panel.replaceChildren();const x=document.createElement('div');x.className='photon-status';x.textContent=msg;panel.append(x);panel.classList.remove('hidden')};
 const render=items=>{panel.replaceChildren();if(!items.length){show('Nenhuma opção encontrada. Refine a busca.');return}items.forEach(x=>{const btn=document.createElement('button');btn.type='button';btn.className='photon-option';btn.setAttribute('role','option');const t=document.createElement('strong'),d=document.createElement('small');t.textContent=x.value;d.textContent=x.detail||'';btn.append(t,d);btn.addEventListener('pointerdown',e=>e.preventDefault());btn.addEventListener('click',()=>{input.value=x.value;x.select?.();input.dispatchEvent(new Event('change',{bubbles:true}));close()});panel.append(btn)});panel.classList.remove('hidden')};
 input.addEventListener('input',()=>{close();const q=input.value.trim();if(q.length<2){close();return}timer=setTimeout(async()=>{const id=++seq;controller=new AbortController();show('Buscando opções…');try{let items=[];
  if(opts.kind==='state'&&(!opts.countryInput?.value||['br','brasil','brazil'].includes(norm(opts.countryInput.value))))items=brStates.filter(x=>norm(x[0]).includes(norm(q))||norm(x[1]).includes(norm(q))).slice(0,12).map(x=>({value:x[0],detail:x[1]}));
  else if(opts.kind==='country'){const dn=new Intl.DisplayNames([appLanguage==='en'?'en':appLanguage==='es'?'es':'pt-BR'],{type:'region'});items=isoCountries.map(c=>dn.of(c)).filter(x=>norm(x).includes(norm(q))).slice(0,12).map(value=>({value}))}
  else if(opts.kind==='city'&&(!opts.countryInput?.value||['br','brasil','brazil'].includes(norm(opts.countryInput.value)))){const rawState=(opts.stateInput?.value||'').trim();const stateMatch=brStates.find(x=>norm(x[0])===norm(rawState)||norm(x[1])===norm(rawState));const uf=stateMatch?.[0]||(rawState.length===2?rawState.toUpperCase():'');let rows;try{if(uf){const res=await locationFetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/'+encodeURIComponent(uf)+'/municipios',{signal:controller.signal});if(!res.ok)throw Error('IBGE');rows=await res.json();if(!Array.isArray(rows)||!rows.length)throw Error('IBGE')}else{if(!window.__swapstayMunicipalitiesPromise)window.__swapstayMunicipalitiesPromise=locationFetch('https://servicodados.ibge.gov.br/api/v1/localidades/municipios?orderBy=nome').then(async r=>{const rows=await r.json();if(!Array.isArray(rows)||!rows.length)throw Error('IBGE');return rows}).catch(e=>{window.__swapstayMunicipalitiesPromise=null;throw e});rows=await window.__swapstayMunicipalitiesPromise;}}
 catch(error){
  if(id!==seq)return;
  const fallback=await locationFetch('https://geocoding-api.open-meteo.com/v1/search?language=pt&countryCode=BR&count=25&name='+encodeURIComponent(q),{signal:controller.signal});
  if(!fallback.ok)throw error;
  rows=(await fallback.json()).results?.flatMap(x=>{
   const state=brStates.find(([_,name])=>norm(name)===norm(x.admin1));
   return x.country_code==='BR'&&state&&(!uf||state[0]===uf)?[{nome:x.name,microrregiao:{mesorregiao:{UF:{sigla:state[0]}}}}]:[];
  })||[];
 }
 items=rows.filter(x=>norm(x.nome).includes(norm(q))).slice(0,12).map(x=>({value:x.nome,detail:uf||x.microrregiao?.mesorregiao?.UF?.sigla||x['regiao-imediata']?.['regiao-intermediaria']?.UF?.sigla||'Brasil',select:()=>{if(opts.countryInput)opts.countryInput.value='Brasil';if(opts.stateInput&&!uf){const ufName=x.microrregiao?.mesorregiao?.UF||x['regiao-imediata']?.['regiao-intermediaria']?.UF;if(ufName)opts.stateInput.value=ufName.sigla}}}))}
  else {
   const region=opts.countryInput?.value.trim()||'';
   const regionNames=new Intl.DisplayNames(['pt-BR'],{type:'region'});
   const en=new Intl.DisplayNames(['en'],{type:'region'}),es=new Intl.DisplayNames(['es'],{type:'region'});
   const code=region&&isoCountries.find(c=>[c,regionNames.of(c),en.of(c),es.of(c)].some(v=>norm(v)===norm(region)));
   const seen=new Set();
   function add(value,detail,select){
    const key=norm(value+'|'+detail);
    if(value&&value.length<=(input.maxLength>0?input.maxLength:120)&&!seen.has(key)&&items.length<12){seen.add(key);items.push({value,detail,select})}
   }
   if(!opts.kind){
    const countries=isoCountries.map(c=>regionNames.of(c)).filter(v=>norm(v).startsWith(norm(q)));
    for(const name of countries.slice(0,2))add(name,'País');
    for(const [uf,name] of brStates.filter(([uf,name])=>norm(name).startsWith(norm(q))||norm(uf)===norm(q)).slice(0,2))add(name+', Brasil','Estado · '+uf);
    if(items.length&&id===seq)render(items);
   }
   const query=[q,opts.stateInput?.value,region].filter(Boolean).join(', ');
   const signal=controller.signal;
   let features=[];
   try{
    const res=await locationFetch('https://photon.komoot.io/api/?q='+encodeURIComponent(query)+'&limit=25',{signal:signal});
    features=(await res.json()).features||[];
   }catch{if(signal.aborted)return}
   if(signal.aborted||id!==seq)return;
   for(const f of features){
    const p=f.properties||{},cc=p.countrycode?.toUpperCase();
    if(code&&code!==cc)continue;
    const country=cc&&/^[A-Z]{2}$/.test(cc)?regionNames.of(cc):p.country;
    if(opts.kind==='city'){
     const city=p.city||(['city','town','village','municipality','locality'].includes(p.type)?p.name:'');
     if(!norm(city).includes(norm(q)))continue;
     add(city,[p.state,country].filter(Boolean).join(' · '),()=>{if(opts.stateInput)opts.stateInput.value=p.state||'';if(opts.countryInput&&country)opts.countryInput.value=country});
    }else if(opts.kind==='state'){
     const state=p.state||(p.type==='state'?p.name:'');
     if(norm(state).includes(norm(q)))add(state,country);
    }else if(p.name){
     const place=[...new Set([p.name,p.district||p.locality,p.city,p.state,country].filter(Boolean))];
     add(place.join(', '),'OpenStreetMap · Photon');
    }
   }
   if(items.length<5&&(!opts.kind||!items.length)){
    if(items.length&&id===seq)render(items);
    try{
     const cityResponse=await locationFetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(q)+'&count=8&language=pt&format=json',{signal});
     for(const place of (await cityResponse.json()).results||[]){
      if(code&&place.country_code!==code)continue;
      if(opts.kind==='city')add(place.name,[place.admin1,place.country].filter(Boolean).join(' · '),()=>{if(opts.stateInput)opts.stateInput.value=place.admin1||'';if(opts.countryInput)opts.countryInput.value=place.country||region});
      else if(opts.kind==='state'){if(norm(place.admin1).includes(norm(q)))add(place.admin1,place.country)}
      else add([...new Set([place.name,place.admin1,place.country].filter(Boolean))].join(', '),'GeoNames · Open-Meteo');
     }
    }catch{}
   }
   if(!opts.kind)for(const r of resorts||[])if(norm(r.name).includes(norm(q)))add(r.name,[r.city,r.state,r.country].filter(Boolean).join(' · '));
  }
  if(id===seq)render(items)
 }catch(e){if(e.name!=='AbortError'&&id===seq&&!panel.querySelector('button'))show('Não foi possível consultar agora. Tente novamente.')}},250)});
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){close();e.stopPropagation()}if(e.key==='ArrowDown'){const x=panel.querySelector('button');if(x){e.preventDefault();x.focus()}}});
 input.addEventListener('blur',()=>setTimeout(()=>{if(!wrap.contains(document.activeElement))close()},160));
 wrap.addEventListener('focusout',()=>setTimeout(()=>{if(!wrap.contains(document.activeElement))close()},160));
}
async function lookupCep(cep){
 const digits=String(cep||'').replace(/\D/g,'');if(digits.length!==8)throw Error('Digite os 8 números do CEP.');
 const lookups=[
  async()=>{const r=await locationFetch('https://viacep.com.br/ws/'+digits+'/json/');if(!r.ok)throw Error('ViaCEP indisponível');const d=await r.json();if(d.erro||!d.localidade||!brStates.some(([uf])=>uf===d.uf))throw Error('CEP não encontrado');return {street:d.logradouro||'',city:d.localidade||'',state:d.uf||'',country:'Brasil'}},
  async()=>{const r=await locationFetch('https://brasilapi.com.br/api/cep/v2/'+digits);if(!r.ok)throw Error('BrasilAPI indisponível');const d=await r.json();return {street:d.street||'',city:d.city||'',state:d.state||'',country:'Brasil'}}
 ];let err;for(const fn of lookups){try{const d=await fn();if(d.city&&brStates.some(([uf])=>uf===d.state))return d}catch(e){err=e}}throw err||Error('CEP não encontrado.');
}
function wireCepField(form,city,state,country,address){
 if(!form)return;let cep=form.querySelector('[name="cep"],[name="postal_code"],[name="zip"],#onboardCep');
 if(!cep&&(address||city)){const anchor=address||city;const label=document.createElement('label');label.className='label';label.textContent='CEP';cep=document.createElement('input');cep.className='input';cep.id='swapAutoCep';cep.inputMode='numeric';cep.autocomplete='postal-code';cep.maxLength=9;cep.placeholder='00000-000';anchor.parentNode.insertBefore(label,anchor);label.after(cep)}
 if(!cep||cep.dataset.cepReady)return;cep.dataset.cepReady='1';cep.inputMode='numeric';cep.autocomplete='postal-code';cep.maxLength=9;let revision=0;
 cep.addEventListener('input',()=>{const d=cep.value.replace(/\D/g,'').slice(0,8);cep.value=d.length>5?d.slice(0,5)+'-'+d.slice(5):d;const current=++revision;
 if(d.length!==8){cep.removeAttribute('aria-busy');return}
 const fields=[address,city,state,country],before=fields.map(el=>el?.value);
 if(before[3]&&!/^(br|brasil|brazil)$/i.test(before[3].trim())){toast('O CEP é brasileiro. Preencha o endereço internacional manualmente.');return}
 cep.setAttribute('aria-busy','true');lookupCep(d).then(x=>{if(current!==revision||fields.some((el,i)=>el?.value!==before[i]))return;if(address&&x.street)address.value=x.street;if(city)city.value=x.city;if(state)state.value=x.state;if(country)country.value=x.country;[address,city,state,country].filter(Boolean).forEach(el=>el.dispatchEvent(new Event('change',{bubbles:true}))) }).catch(()=>{if(current===revision)toast('CEP indisponível. Preencha o endereço manualmente.')}).finally(()=>{if(current===revision)cep.removeAttribute('aria-busy')})});
}
function wireLocationFields(form){
 if(!form)return;const city=form.querySelector('[name="city"],#onboardCity'),state=form.querySelector('[name="state"],#onboardState'),country=form.querySelector('[name="country"],#onboardCountry'),address=form.querySelector('[name="address"],#onboardAddress');
 if(city){city.removeAttribute('list');attachPhotonAutocomplete(city,{kind:'city',stateInput:state,countryInput:country})}
 if(state){state.removeAttribute('list');attachPhotonAutocomplete(state,{kind:'state',countryInput:country})}
 if(country){country.removeAttribute('list');attachPhotonAutocomplete(country,{kind:'country'})}
 if(country&&!country.dataset.ssLinked){
  country.dataset.ssLinked='1';
  let oldCountry=country.value,oldState=state?.value;
  country.addEventListener('change',()=>{if(oldCountry!==country.value&&country===document.activeElement){if(state)state.value='';if(city)city.value=''}oldCountry=country.value});
  state?.addEventListener('change',()=>{if(oldState!==state.value&&state===document.activeElement&&city)city.value='';oldState=state.value});
 }
 if(country&&state&&!form.dataset.regionValidation){
  form.dataset.regionValidation='1';
  const validate=event=>{
   if(state.disabled||!state.getClientRects().length)return;
   const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
   const region=norm(country.value);
   const br=['br','brasil','brazil'].includes(region);
   const match=brStates.find(pair=>pair.some(v=>norm(v)===norm(state.value)));
   const invalid=(field,msg)=>{
    event.preventDefault();event.stopImmediatePropagation();
    field.setCustomValidity(msg);field.reportValidity();field.setCustomValidity('');
   };
   if(region&&!/\p{L}/u.test(region))return invalid(country,'Informe o nome do país.');
   if(br&&state.value.trim()&&!match)return invalid(state,'Informe uma UF brasileira válida ou altere o país.');
   if(city?.value.trim()&&!/\p{L}/u.test(city.value))return invalid(city,'Informe o nome da cidade.');
   if(br&&match)state.value=match[0];
  };
  // Avoid the global async submit guard locking out the actual save listener.
  nativeAddEventListener.call(form,'submit',validate,true);
  form.querySelector('#onboardSubmit')?.addEventListener('click',validate,true);
 }
 wireCepField(form,city,state,country,address);
}

const catalogCacheKey='swapstay:public-resort-catalog:v3';
let catalogUnavailable=false;
async function refreshPublicCatalog(signal){
  const rows=[];
  for(let start=0;;start+=750){
   const query=sb.from('resorts').select('id,name,city,state,country,description,cover_url,created_at,model,operational_status,website_url,source_url,is_catalog,address,amenities,differentiators,gallery_urls,rating,review_count,rating_source,details_verified_at,latitude,longitude').order('name').order('id').range(start,start+749);
   // In Explore the reader controls retries. Other pages retain the SDK defaults.
   if(signal){query.retry?.(false);query.abortSignal?.(signal)}
   const result=await query;
   if(result.error){
    catalogUnavailable=true;
    throw new Error('Falha ao carregar resorts: '+result.error.message);
   }
   rows.push(...(result.data||[]));if((result.data||[]).length<750)break;
  }
  catalogUnavailable=false;
  resorts=rows;const cacheRows=resorts;const saveCatalogCache=()=>{if(cacheRows!==resorts)return;try{localStorage.setItem(catalogCacheKey,JSON.stringify({savedAt:Date.now(),rows:cacheRows}))}catch(storageError){}};const scheduleAfterLoad=()=>setTimeout(()=>{if('requestIdleCallback'in window)requestIdleCallback(saveCatalogCache,{timeout:15000});else setTimeout(saveCatalogCache,5000)},5000);if(document.readyState==='complete')scheduleAfterLoad();else window.addEventListener('load',scheduleAfterLoad,{once:true});return resorts;
}
async function refreshExploreCatalog(){
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),resorts.length?2200:4500);
 try{
  await refreshPublicCatalog(controller.signal);
  return true;
 }catch{
  // Keep only the previous public directory. Never substitute cached member offers.
  catalogUnavailable=true;
  return false;
 }finally{clearTimeout(timeout)}
}

// Pending reads and writes belong to one login, including when the same member signs back in.
let accountGeneration=0,baseRequest=0,marketRequest=0;
let pendingSaves=new Set();
window.addEventListener('ss-account-change',()=>{
 accountGeneration++;baseRequest++;marketRequest++;
 pendingSaves=new Set();
 weeks=[];market=[];notifications=[];savedListingIds=[];posts=[];
 document.querySelectorAll('#main [data-saved-page],#main .feed-preferences').forEach(node=>node.remove());
 document.querySelectorAll('[data-save-listing]').forEach(button=>setListingButton(button,false));
});
function accountContext(){
 const owner=user?.id,login=accountGeneration,route=navigationVersion;
 const active=()=>login===accountGeneration&&owner===user?.id&&!window.__ssSignedOut;
 return {owner,active,here:()=>active()&&route===navigationVersion};
}
async function loadBase(options={}){
 const context=accountContext(),request=++baseRequest;
 const current=()=>request===baseRequest&&context.active();
 let hasCatalogCache=false;
 try{const cached=JSON.parse(localStorage.getItem(catalogCacheKey)||'null');if(Array.isArray(cached?.rows)&&cached.rows.length&&Date.now()-Number(cached.savedAt||0)<7*86400000){resorts=cached.rows;hasCatalogCache=true}}catch(cacheError){}
 // A late background render would discard the restored filters and reading position.
 if(options.resumeExplore){
  if(!hasCatalogCache)resorts=[];
  await refreshExploreCatalog();
 }else if(hasCatalogCache){refreshPublicCatalog().then(()=>{if(!current())return;if(page==='home')home().catch(error=>console.warn('Atualização da página inicial adiada:',error));else if(page==='explore')explore().catch(error=>console.warn('Atualização da exploração adiada:',error));else if(page==='resort')resortDetails().catch(error=>console.warn('Atualização do empreendimento adiada:',error))}).catch(error=>console.warn('Catálogo público em cache mantido temporariamente:',error))}else if(options.deferCatalog&&!new URLSearchParams(location.search).get('openResort')){refreshPublicCatalog().then(()=>{if(!current())return;if(page==='home')home().catch(error=>console.warn('Atualização da página inicial adiada:',error));else if(page==='explore')explore().catch(error=>console.warn('Atualização da exploração adiada:',error));else if(page==='resort')resortDetails().catch(error=>console.warn('Atualização do empreendimento adiada:',error))}).catch(error=>{console.warn('Catálogo indisponível; o restante do SwapStay continuará acessível:',error);resorts=[]})}else{try{await refreshPublicCatalog()}catch(error){console.warn('Catálogo indisponível; o restante do SwapStay continuará acessível:',error);resorts=[]}}
 if(!current())return;
 weeks=[];market=[];notifications=[];savedListingIds=[];
 if(!context.owner)return;
 const marketVersion=++marketRequest;
 const settled=await Promise.allSettled([
  sb.from('weeks').select('id,ownership_id,start_date,end_date,status,ownerships(id,resort_id,resorts(id,name,city,state,cover_url))').order('start_date'),
  sb.rpc('marketplace_listings'),
  sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(100),
  sb.from('saved_listings').select('listing_id').eq('user_id',context.owner)
 ]);
 if(!current())return;
 const [w,m,n,s]=settled.map(x=>x.status==='fulfilled'?x.value:{data:[],error:x.reason});
 for(const [label,result] of [['semanas',w],['marketplace',m],['notificações',n],['favoritos',s]])if(result.error)console.warn('Carregamento parcial:',label,result.error);
 weeks=w.data||[];
 if(marketVersion===marketRequest)market=(m.data||[]).filter(l=>l.owner_id!==context.owner);
 notifications=n.data||[];
 savedListingIds=(s.data||[]).map(x=>x.listing_id);
}
async function refreshMarket(){
 const request=++marketRequest,owner=user?.id;
 const r=await sb.rpc('marketplace_listings');
 if(request!==marketRequest||user?.id!==owner)return;
 if(r.error)throw r.error;
 market=(r.data||[]).filter(l=>!user||l.owner_id!==user.id)
}
function saveLabel(saved){
 return saved?resetText('Remover dos salvos','Remove from saved','Quitar de guardados'):resetText('Salvar oferta','Save offer','Guardar oferta');
}
function saveCaption(saved){
 return saved?resetText('♥ Salvo','♥ Saved','♥ Guardada'):resetText('♡ Salvar','♡ Save','♡ Guardar');
}
function setListingButton(button,saved){
 button.setAttribute('aria-pressed',String(saved));
 button.setAttribute('aria-label',saveLabel(saved));
 button.textContent=saveCaption(saved);
}
function savedCopy(){
 return {
  title:resetText('Salvos','Saved','Guardados'),
  intro:resetText('Suas ofertas e publicações favoritas ficam guardadas na sua conta.','Your favorite offers and posts are saved to your account.','Tus ofertas y publicaciones favoritas se guardan en tu cuenta.'),
  offers:resetText('Ofertas salvas','Saved offers','Ofertas guardadas'),
  social:resetText('Publicações salvas','Saved posts','Publicaciones guardadas'),
  noOffers:resetText('Você ainda não salvou ofertas. Explore o catálogo e toque em ♡ Salvar.','No saved offers yet. Explore the catalog and tap ♡ Save.','Todavía no has guardado ofertas. Explora el catálogo y toca ♡ Guardar.'),
  noPosts:resetText('Você ainda não salvou publicações. Toque em ☆ Salvar no feed para guardá-las aqui.','No saved posts yet. Tap ☆ Save in the feed to keep them here.','Todavía no has guardado publicaciones. Toca ☆ Guardar en el feed para verlas aquí.')
 };
}
function localizeSaved(){
 const labels=savedCopy();
 document.querySelectorAll('[data-saved-text]').forEach(node=>{node.textContent=labels[node.dataset.savedText]});
 document.querySelectorAll('[data-save-listing]').forEach(button=>setListingButton(button,savedListingIds.includes(button.dataset.saveListing)));
}
function removeSavedCard(type,id){
 const grid=document.querySelector(type==='offer'?'[data-saved-page] .grid':'[data-saved-page] .saved-social-grid');
 if(!grid)return;
 const controls=[...grid.querySelectorAll(type==='offer'?'[data-save-listing]':'[data-profilepost]')];
 const target=controls.find(b=>(b.dataset.saveListing||b.dataset.profilepost)===id);
 if(!target)return;
 const card=target.closest('article'),move=card.contains(document.activeElement);
 const next=controls[controls.indexOf(target)+1]||controls[controls.indexOf(target)-1];
 card.remove();
 if(!grid.childElementCount){
  const empty=document.createElement('div');
  empty.className='card empty';empty.dataset.savedText=type==='offer'?'noOffers':'noPosts';
  empty.setAttribute('role','status');empty.setAttribute('data-no-translate','');
  empty.textContent=savedCopy()[empty.dataset.savedText];grid.append(empty);
 }
 if(move)(next||grid.previousElementSibling)?.focus();
}
async function toggleSavedListing(id){
 const context=accountContext(),pending=pendingSaves;
 if(!context.owner){openAuth(resetText('Entre para salvar ofertas.','Sign in to save offers.','Inicia sesión para guardar ofertas.'));return}
 if(!id||!context.active()||pending.has(id))return;
 const exists=savedListingIds.includes(id);
 pending.add(id);
 try{
  const r=exists?await sb.from('saved_listings').delete().eq('user_id',context.owner).eq('listing_id',id)
   :await sb.from('saved_listings').insert({user_id:context.owner,listing_id:id});
  if(!context.active())return;
  if(r.error&&(exists||r.error.code!=='23505'))throw r.error;
  savedListingIds=savedListingIds.filter(x=>x!==id);
  if(!exists)savedListingIds.push(id);
  document.querySelectorAll('[data-save-listing]').forEach(button=>{
   if(button.dataset.saveListing===id)setListingButton(button,!exists);
  });
  if(exists)removeSavedCard('offer',id);
  if(context.here())toast(exists?resetText('Oferta removida dos salvos.','Offer removed from saved.','Oferta eliminada de guardados.'):resetText('Oferta salva.','Offer saved.','Oferta guardada.'));
 }catch(error){if(context.here())throw error}
 finally{pending.delete(id)}
}
async function savedPage(){
 const context=accountContext();
 const current=()=>context.owner&&context.here()&&page==='saved';
 if(!current())return;
 try{
 await refreshMarket();
 if(!current())return;
 const savedRows=await sb.from('saved_posts').select('post_id,created_at').eq('user_id',context.owner).order('created_at',{ascending:false}).limit(100);
 if(!current())return;
 if(savedRows.error)throw savedRows.error;
 const ids=(savedRows.data||[]).map(x=>x.post_id);
 let savedPosts=[],savedMedia=[];
 if(ids.length){
  const [postRows,mediaRows]=await Promise.all([
   sb.from('posts').select('id,author_id,content,media_url,created_at,location,profiles!posts_author_id_fkey(full_name,username,avatar_url)').in('id',ids),
   sb.from('post_media').select('post_id,media_url,media_type,position').in('post_id',ids).order('position')
  ]);
  if(!current())return;
  if(postRows.error)throw postRows.error;if(mediaRows.error)throw mediaRows.error;
  const order=new Map(ids.map((id,index)=>[id,index]));
  savedMedia=mediaRows.data||[];
  savedPosts=(postRows.data||[]).sort((a,b)=>(order.get(a.id)??999)-(order.get(b.id)??999));
 }
 const postCards=savedPosts.map(post=>{
  const media=savedMedia.find(m=>m.post_id===post.id),cover=media?.media_url||post.media_url;
  return '<article class="saved-social-post" data-no-translate><button type="button" data-profilepost="'+post.id+'" class="saved-social-post-open">'+(cover?(media?.media_type==='video'?'<video muted playsinline src="'+esc(cover)+'"></video>':'<img loading="lazy" src="'+esc(cover)+'" alt="">'):'<span>✦</span>')+'<span><b>'+esc(post.profiles?.full_name||'Viajante')+'</b><small>@'+esc(post.profiles?.username||'viajante')+'</small></span></button><p>'+esc(post.content||'Momento de viagem compartilhado.')+'</p></article>';
 }).join('');
 const list=market.filter(l=>savedListingIds.includes(l.listing_id));
 const text=savedCopy();
 const section=(key,grid,items,empty)=>'<section class="saved-section"><h2 tabindex="-1" data-no-translate data-saved-text="'+key+'">'+text[key]+'</h2><div class="'+grid+'">'+
  (items||'<div class="card empty" data-no-translate data-saved-text="'+empty+'">'+text[empty]+'</div>')+'</div></section>';
 $('main').innerHTML='<div data-saved-page><div class="head" data-no-translate><div><h1 data-saved-text="title">'+text.title+'</h1><div class="muted small" data-saved-text="intro">'+text.intro+'</div></div></div>'+
  section('offers','grid',list.map(listingCard).join(''),'noOffers')+section('social','saved-social-grid',postCards,'noPosts')+'</div>';
 }catch(error){if(current())throw error}
}
async function track(type,destination,resortId,metadata={}){
 if(!user?.id||!window.ssMetricsAllowed?.())return;
 // Never persist a search string or a free-form social location.
 const city=['view_resort','view_listing'].includes(type)?destination:null;
 try{
  await sb.from('user_events').insert({user_id:user.id,event_type:type,destination:city||null,
   resort_id:resortId||null,metadata:{source:'mobile_web',...metadata}});
 }catch{console.warn('Falha ao registrar atividade.')}
}
const savingPreferences=new WeakSet();
async function saveFeedPreferences(){
 const context=accountContext(),field=$('feedprefdest');
 if(!context.owner||!context.here()||!field||savingPreferences.has(field))return;
 const ids=['feedprefdest','feedprefinterest','feedprefresort'];
 const values=ids.map(id=>$(id)?.value||'');
 const [destinations,interests,resorts]=values.map(value=>value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,30));
 const current=()=>context.here()&&field===$('feedprefdest')&&ids.every((id,i)=>($(id)?.value||'')===values[i]);
 const button=document.querySelector('[data-saveinterests]');
 savingPreferences.add(field);
 if(button)button.disabled=true;
 try{
  const r=await sb.from('user_preferences').upsert({user_id:context.owner,preferences:{destinations,interests,resorts},updated_at:new Date().toISOString()},{onConflict:'user_id'});
  if(!current())return;
  if(r.error)throw r.error;
  await track('feed_preferences_updated');
  if(!current())return;
  toast(resetText('Preferências salvas. Seu feed será recalculado.','Preferences saved. Your feed will refresh.','Preferencias guardadas. Tu feed se actualizará.'));
  await go('community');
 }catch(error){if(current())throw error}
 finally{savingPreferences.delete(field);if(button)button.disabled=false}
}
let navigationVersion=0;
async function go(p){return navigateToPage(p)}
async function navigateToPage(p,resume=null){if(page==='trips'&&p!=='trips')window.__swapstayCleanupTripsRealtime?.();if(!user&&!['home','explore','community','clubs','resort','stays','help','socialsearch'].includes(p)){openAuth('Entre ou crie uma conta para acessar esta área.');return}if(p==='executive'&&!isLumaAdmin){toast('Acesso restrito à administração.');return}window.__swapstayScreens?.closeClubRoom?.(false);const version=++navigationVersion;if(p!=='home')await ensureSecondaryStyles();if(version!==navigationVersion)return;
 let returnTrip;
 if(resume){
  const screens=await ensureSecondaryScreens();
  if(version!==navigationVersion||window.__ssSignedOut||resume.owner!==(user?.id||'guest'))return;
  returnTrip=screens.resumeExploreSession(resume);
 }else returnTrip=window.__swapstayScreens?.beginExploreRoute?.(page,p);
 let restored=false;
 if(p!=='chat'&&requestChannel){sb.removeChannel(requestChannel);requestChannel=null}if(p!=='chatroom'&&chatChannel){sb.removeChannel(chatChannel);chatChannel=null}page=p;try{sessionStorage.setItem('swapstay-current-page',p);if(p!=='publicprofile')sessionStorage.removeItem('swapstay-public-profile');if(p==='details'&&selectedListing)sessionStorage.setItem('swapstay-selected-listing',selectedListing);if(p==='resort'&&selectedResortId)sessionStorage.setItem('swapstay-selected-resort',selectedResortId);if(p==='chatroom'&&activeChat)sessionStorage.setItem('swapstay-active-chat',activeChat)}catch(e){}/* Navegação sem bloqueio visual: mantém a tela atual até a próxima estar pronta. */page=p;drawNav();try{if(p==='home')await home();else if(p==='clubs'||p==='mygroups'){await clubsDirectoryPage(p==='mygroups');}else if(p==='dashboard')await customerDashboard();else if(p==='explore')restored=await explore(returnTrip);else if(p==='stays')await staysPage();else if(p==='traveler')await travelerCenterPage();else if(p==='socialsearch')await socialSearch();else if(p==='saved')await savedPage();else if(p==='weeks')await renderWeeks();else if(p==='community')await community();else if(p==='trips')await trips();else if(p==='chat')await chats();else if(p==='chatroom')await chatroom();else if(p==='profile'||p==='settings')await profilePage();else if(p==='notifications')await renderNotifications();else if(p==='details')await details();else if(p==='resort')await resortDetails();else if(p==='help')await helpCenterPage();else if(p==='executive')await executivePage();}catch(e){if(version!==navigationVersion)return;$('main').innerHTML='<div class="card"><b>Não foi possível carregar esta tela.</b><p class="muted">'+(navigator.onLine?'Tente novamente em alguns instantes.':'Confira a conexão e tente novamente.')+'</p><button class="btn blue" data-reload>Recarregar</button></div>';}if(version===navigationVersion&&!restored)window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}




// Source and attribution checked against 20261230042016_verified_catalog_assets.sql in tests/global/catalog.mjs.
const localStays=[
 {"name":"Disney’s Grand Floridian Resort & Spa","city":"Lake Buena Vista","state":"Flórida","country":"Estados Unidos","model":"Resort","description":"Na região de Orlando, às margens da Seven Seas Lagoon.","cover_url":"/assets/stays/gran-floridian.jpg","website_url":"https://disneyworld.disney.go.com/pt-br/resorts/grand-floridian-resort-and-spa/","source_url":"https://commons.wikimedia.org/wiki/File:Disneygrandfloridian.jpg"},
 {"name":"Ritz Paris","city":"Paris","state":"Île-de-France","country":"França","model":"Hotel","description":"Hotel na Place Vendôme, no centro de Paris.","cover_url":"/assets/stays/ritz-paris.jpg","website_url":null,"source_url":"https://commons.wikimedia.org/wiki/File:Place_Vend%C3%B4me_-_H%C3%B4tel_Ritz_%28Paris%29.jpg"},
 {"name":"Copacabana Palace, A Belmond Hotel","city":"Rio de Janeiro","state":"RJ","country":"Brasil","model":"Hotel","description":"Em frente à praia de Copacabana, na Avenida Atlântica.","cover_url":"/assets/stays/copacabana.jpg","website_url":"https://www.belmond.com/pt-br/hotels/south-america/brazil/copacabana-palace-rio-de-janeiro","source_url":"https://commons.wikimedia.org/wiki/File:Copacabanapalace.jpg"},
 {"name":"Hotel Adlon Kempinski Berlin","city":"Berlim","state":"Berlim","country":"Alemanha","model":"Hotel","description":"Junto ao Portão de Brandemburgo, no centro de Berlim.","cover_url":"/assets/stays/adlon.jpg","website_url":"https://www.kempinski.com/pt/hotel-adlon","source_url":"https://commons.wikimedia.org/wiki/File:Hotel_Adlon%2C_Berlin%2C_June_2011.jpg"},
 {"name":"Hotel das Cataratas, A Belmond Hotel","city":"Foz do Iguaçu","state":"PR","country":"Brasil","model":"Hotel","description":"Dentro do Parque Nacional do Iguaçu.","cover_url":"/assets/stays/cataratas.jpg","website_url":"https://www.belmond.com/pt-br/hotels/south-america/brazil/hotel-das-cataratas-iguassu-falls/location","source_url":"https://commons.wikimedia.org/wiki/File:Hotel_das_Cataratas_Foz_de_Igua%C3%A7u_09_2009_AR_7277.jpg"},
 {"name":"Fairmont Chateau Lake Louise","city":"Lake Louise","state":"Alberta","country":"Canadá","model":"Hotel","description":"No Parque Nacional Banff, às margens do Lake Louise.","cover_url":"/assets/stays/lake-louise.jpg","website_url":"https://www.fairmont.com/en/hotels/lake-louise/fairmont-chateau-lake-louise.html","source_url":"https://commons.wikimedia.org/wiki/File:Fairmont_Chateau_Lake_Louise_Through_the_Trees_01.jpg"},
 {"name":"Pestana Palace Lisboa","city":"Lisboa","state":"Lisboa","country":"Portugal","model":"Hotel","description":"Hotel em um palácio com jardins em Lisboa.","cover_url":"/assets/stays/pestana.jpg","website_url":null,"source_url":"https://commons.wikimedia.org/wiki/File:Pestana_Palace_Lisbon.jpg"},
 {"name":"Jumeirah Burj Al Arab","city":"Dubai","state":"Dubai","country":"Emirados Árabes Unidos","model":"Hotel","description":"Edifício em forma de vela na costa de Dubai.","cover_url":"/assets/stays/burj.jpg","website_url":"https://www.jumeirah.com/pt/stay/dubai/jumeirah-burj-al-arab-a-jumeirah-icon","source_url":"https://commons.wikimedia.org/wiki/File:Burj_Al_Arab%2C_Dubai.jpg"},
 {"name":"Hôtel de Paris Monte-Carlo","city":"Monte Carlo","state":"Monte Carlo","country":"Mônaco","model":"Hotel","description":"Hotel na Place du Casino, em Monte Carlo.","cover_url":"/assets/stays/monte-carlo.jpg","website_url":null,"source_url":"https://commons.wikimedia.org/wiki/File:Hotel_de_Paris_%C3%A0_Monaco.JPG"},
 {"name":"Hotel Unique","city":"São Paulo","state":"SP","country":"Brasil","model":"Hotel","description":"Na região do Jardim Paulista, próximo ao Parque Ibirapuera.","cover_url":"/assets/stays/unique.jpg","website_url":"https://www.hotelunique.com/","source_url":"https://commons.wikimedia.org/wiki/File:Hotel_Unique_-_S%C3%A3o_Paulo.jpg"}
];
// These are directory pages only. Never add display identifiers to inventory,
// owner forms, the public data cache, or requests to the booking service.
// Additional licensed photos only apply to existing directory records.
const catalogPhotography=[
 {"name":"Taua Grande Hotel Araxa","city":"Araxá","country":"BR","files":["araxa"]},
 {"name":"Wish Hotel da Bahía by GJP","city":"Salvador","country":"BR","files":["wish-bahia","wish-bahia-2"]},
 {"name":"Wish Hotel da Bahía by GJP LG","city":"Salvador","country":"BR","files":["wish-bahia","wish-bahia-2"]},
 {"name":"Somerpointe Resort - Tahiti Village","city":"Las Vegas","country":"USA","files":["tahiti-village"]},
 {"name":"The Grandview at Las Vegas","city":"Las Vegas","country":"USA","files":["grandview","grandview-2"]},
 {"name":"Marriott's Grand Chateau","city":"Las Vegas","country":"USA","files":["grand-chateau","grand-chateau-2"]},
 {"name":"Marriott's MountainSide","city":"Park City","country":"USA","files":["mountainside","mountainside-2"]},
 {"name":"Flamingo, a Hilton Grand Vacations Club","city":"Las Vegas","country":"USA","files":["flamingo"]},
 {"name":"The Westin Lagunamar Ocean Resort","city":"Cancun","country":"Mexico","files":["lagunamar"]},
 {"name":"Club Wyndham Grand Desert","city":"Las Vegas","country":"USA","files":["grand-desert"]},
 {"name":"Marriott's BeachPlace Towers","city":"Fort Lauderdale","country":"USA","files":["beachplace"]},
 {"name":"Marriott's Grande Vista","city":"Orlando","country":"USA","files":["grande-vista","grande-vista-2","grande-vista-3"]},
 {"name":"Marriott's Ko Olina Beach Club","city":"Kapolei","country":"USA","files":["ko-olina","ko-olina-2","ko-olina-3"]},
 {"name":"Acqua Beach Park Resort","city":"Aquiraz","country":"Brasil","files":["acqua-beach-park"]},
 {"name":"Beach Park Acqua","city":"AQUIRAZ","country":"BR","files":["acqua-beach-park"]},
 {"name":"Oceani Beach Park Resort","city":"Aquiraz","country":"Brasil","files":["oceani-beach-park"]},
 {"name":"Oceani Beach Park Hotel","city":"AQUIRAZ","country":"BR","files":["oceani-beach-park"]},
 {"name":"Oceani Resort","city":"Aquiraz","country":"BR","files":["oceani-beach-park"]},
 {"name":"Suites Beach Park Resort","city":"Aquiraz","country":"Brasil","files":["suites-beach-park"]},
 {"name":"Beach Park Suites Resort","city":"Aquiraz","country":"BR","files":["suites-beach-park"]},
 {"name":"Royal Holiday- Rio Othon Palace","city":"Río de Janeiro","country":"BR","files":["rio-othon","rio-othon-2","rio-othon-3"]},
 {"name":"Castelo de Itaipava","city":"Petrópolis","country":"BR","files":["itaipava"]},
 {"name":"Costão do Santinho Resort, Golf & Spa","city":"Florianópolis","country":"Brasil","files":["santinho"]},
 {"name":"Costao do Santinho Resort Golf & Spa","city":"Florianopolis","country":"BR","files":["santinho"]},
 {"name":"Costao do Santinho Resort, Golf & Spa (DB81)","city":"Florianopolis","country":"BR","files":["santinho"]},
 {"name":"Marriott's Marbella Beach Resort","city":"Marbella","country":"Spain","files":["marbella","marbella-2"]},
 {"name":"Marriott's Village d'Ile-de-France","city":"Bailly-Romainvilliers","country":"France","files":["ville-france"]},
 {"name":"Massanutten Resort","city":"McGaheysville","country":"USA","files":["massanutten"]},
 {"name":"Anfi Resorts","city":"Mogan","country":"Spain","files":["anfi-del-mar"]}
];
const catalogPath=slug=>'/assets/stays/'+slug+'.jpg';
const localStayPaths=new Set([...localStays.map(row=>row.cover_url),...catalogPhotography.flatMap(row=>row.files.map(catalogPath))]);
function safeStayUrl(raw){
 if(typeof raw!=='string'||!raw.trim())return '';
 try{
  const u=new URL(raw,localStayPaths.has(raw)?location.origin:undefined);
  if(u.username||u.password)return '';
  if((u.origin===location.origin||u.origin==='https://swapstay.com.br'||u.origin==='https://rent-share-preview2.pages.dev')&&localStayPaths.has(u.pathname))
   return new URL(u.pathname,location.origin).href;
  return u.protocol==='https:'?u.href:'';
 }catch{return ''}
}
const stayKey=row=>[row.name,row.city].map(t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').trim().toLowerCase()).join('|');
const stayCountry=row=>{
 const country=String(row.country||'').toLowerCase().trim();
 if(['br','brasil','brazil'].includes(country))return 'br';
 if(['us','usa','estados unidos','united states'].includes(country))return 'us';
 return country==='méxico'?'mexico':country;
};
const locationKey=row=>stayCountry(row)+'|'+stayKey(row);
const knownStays=new Map(localStays.map(row=>[locationKey(row),row]));
const additionalPhotos=new Map(catalogPhotography.map(row=>[locationKey(row),row.files.map(catalogPath)]));
// Only these reviewed Brazilian pairs may share a display card. Never combine
// the source records, memberships, prices, owner forms or booking identifiers.
const reviewedCatalogPairs=new Set([
 "acqua beach park resort|aquiraz",
 "adagio rio de janeiro ipanema|rio de janeiro",
 "aldeia do mar|itacare",
 "aquan prime resort|foz do iguacu",
 "barretos country hotel & acquapark|barretos",
 "blue tree park lins|lins",
 "bourbon atibaia convention & spa resort|atibaia",
 "brasil tropical residence|fortaleza",
 "buzios beach resort|armacao dos buzios",
 "carnaubinha praia resort|luis correia",
 "castelmar hotel|florianopolis",
 "diroma exclusive|caldas novas",
 "hot beach suites|olimpia",
 "hotel turismo rio quente resorts|rio quente",
 "jurere beach village|florianopolis",
 "manhattan beach riviera|aquiraz",
 "mar hotel recife|recife",
 "maracajau piramide|maxaranguape",
 "morro das pedras clube hotel|florianopolis",
 "porto seguro praia resort|porto seguro",
 "praia brava hotel|florianopolis",
 "praias brancas|florianopolis",
 "pratagy beach resort wyndham|maceio",
 "prive thermas hotel|caldas novas",
 "resort do lago|caldas novas",
 "rio quente cristal resort|rio quente",
 "salinas exclusive resort|salinopolis",
 "salinas park resort|salinopolis",
 "sauipe class|mata de sao joao",
 "sauipe club|mata de sao joao",
 "sauipe fun|mata de sao joao",
 "sauipe pousadas|mata de sao joao",
 "suites beach park resort|aquiraz",
 "wellness beach park resort|aquiraz",
 "wish natal by gjp|natal",
 "wyndham gramado termas resort & spa|gramado",
 "wyndham olimpia royal hotels|olimpia",
 "zagaia eco resort hotel|bonito"
]);
function sameCatalogPair(a,b){
 if(!a.id||!b.id||a.id===b.id)return false;
 for(const key of ['state','address','website_url']){
  const value=row=>String(row[key]||'').trim().replace(/\/$/,'');
  if(value(a)&&value(b)&&value(a)!==value(b))return false;
 }
 for(const key of ['latitude','longitude']){
  if(a[key]!=null&&b[key]!=null&&Math.abs(Number(a[key])-Number(b[key]))>.002)return false;
 }
 return true;
}
function stayImages(row,known){
 const gallery=Array.isArray(row.gallery_urls)?row.gallery_urls:[];
 const additions=row.is_catalog===true?additionalPhotos.get(locationKey(row))||[]:[];
 return [...new Set([row.cover_url,...gallery,known?.cover_url,...additions].map(safeStayUrl).filter(Boolean))];
}
const photoIndexByCatalog=new WeakMap();
function resortDirectory(){
 const included=new Set(),pairs=new Map(),rows=[];
 for(const row of resorts){
  const known=row.is_catalog===true?knownStays.get(locationKey(row)):null;
  if(known)included.add(known);
  const photos=stayImages(row,known);
  const card={...row,cover_url:photos[0]||'',gallery_urls:photos.slice(1)};
  rows.push(card);
  if(row.is_catalog!==true||stayCountry(row)!=='br')continue;
  const key=stayKey(row);
  if(!reviewedCatalogPairs.has(key))continue;
  if(!pairs.has(key))pairs.set(key,[]);
  pairs.get(key).push(card);
 }
 const hidden=new Set();
 for(const group of pairs.values()){
  if(group.length!==2||!sameCatalogPair(...group))continue;
  const rank=r=>(r.cover_url?8:0)+(r.details_verified_at?4:0)+(r.website_url?2:0)+(r.description?1:0);
  const [lead,alias]=group.sort((a,b)=>rank(b)-rank(a));
  lead.directoryIds=[lead.id,alias.id];
  const images=[...new Set([lead.cover_url,...lead.gallery_urls,alias.cover_url,...alias.gallery_urls].filter(Boolean))];
  lead.cover_url=images[0]||'';
  lead.gallery_urls=images.slice(1);
  hidden.add(alias);
 }
 for(const stay of localStays){
  const src=safeStayUrl(stay.cover_url);
  if(included.has(stay)||rows.some(row=>row.cover_url===src||(stay.website_url&&stay.website_url===row.website_url)))continue;
  rows.push({...stay,id:'guide-'+stay.cover_url.split('/').pop().slice(0,-4),is_catalog:true,guideOnly:true,
    cover_url:src,gallery_urls:[],operational_status:'Consulte o estabelecimento'});
 }
 const visible=hidden.size?rows.filter(row=>!hidden.has(row)):rows;
 const byId=new Map();
 for(const row of visible)for(const id of row.directoryIds||[row.id])byId.set(id,row);
 photoIndexByCatalog.set(resorts,byId);
 return visible;
}
function stayVisual(){
 return '<span class="ss-landscape" role="img" aria-label="Paisagem ilustrativa"><small>Imagem ilustrativa</small></span>';
}
function stayPhoto(url,label,extra=''){
 const src=safeStayUrl(url);if(!src)return stayVisual();
 return '<img data-stay-image loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(src)+'" alt="'+esc(label)+'" '+extra+'>';
}
// Keep alternatives on the rendered offer. A refresh may replace the market while an image loads.
function emptyOfferPhoto(compact){
 return compact?'<span class="swap-club-offer-placeholder" aria-hidden="true">✦</span>':stayVisual();
}
function offerPhoto(offer,compact=false){
 const gallery=Array.isArray(offer.image_urls)?offer.image_urls:[];
 const [first,...rest]=new Set([offer.cover_url,...gallery].map(safeStayUrl).filter(Boolean));
 if(!first)return emptyOfferPhoto(compact);
 return stayPhoto(first,offer.resort_name||offer.title||'Hospedagem',
  'data-offer-gallery="'+esc(JSON.stringify(rest))+'"');
}
// Preserve the thumbnail retry before falling back to an explicitly labeled illustration.
document.addEventListener('error',event=>{
 const img=event.target;
 if(!(img instanceof HTMLImageElement)||!img.matches('[data-stay-image],.resort-gallery img,.ss-place img,.home-destination img,.host-property-gallery img,.clubs-flash-photo img,.social-result-place img'))return;
 if(img.dataset.fallbackSrc&&img.onerror&&!img.dataset.retried){img.dataset.retried='1';return}
 if(img.hasAttribute('data-offer-gallery')){
  let urls=[];
  try{urls=JSON.parse(img.dataset.offerGallery)}catch{}
  if(Array.isArray(urls)){
   const index=Number(img.dataset.photoIndex||0),next=safeStayUrl(urls[index]);
   if(next&&next!==img.src){
    img.dataset.photoIndex=String(index+1);
    img.src=next;
    return;
   }
  }
  img.outerHTML=emptyOfferPhoto(img.closest('.swap-club-offer,.ss-club-room-offer'));
  return;
 }
 // Use only the gallery rendered with this card, even if the catalog refreshed.
 if(img.hasAttribute('data-stay-hero')){
  const hero=img.closest('.resort-detail-card');
  if(!hero?.isConnected)return;
  hero.querySelector('.ss-photo-credit')?.remove();
  const gallery=hero.parentElement.querySelector('.resort-gallery');
  const first=gallery?.querySelector('figure');
  const next=safeStayUrl(first?.querySelector('img')?.src);
  if(first){
   const credit=first.querySelector('.ss-photo-credit');
   if(credit)img.after(credit);
   first.remove();
   if(!gallery.childElementCount)gallery.closest('section')?.remove();
  }
  if(next&&next!==img.src){img.removeAttribute('srcset');img.removeAttribute('sizes');img.src=next}
  else img.outerHTML=stayVisual();
  return;
 }
 const tile=img.closest('.resort-gallery a');
 if(tile){
  const gallery=tile.closest('.resort-gallery');
  (tile.closest('figure')||tile).remove();
  if(!gallery.childElementCount)gallery.closest('section')?.remove();
  return;
 }
 const id=img.closest('[data-resort]')?.dataset.resort||img.dataset.stay;
 if(id&&!photoIndexByCatalog.has(resorts))resortDirectory();
 const row=id&&photoIndexByCatalog.get(resorts)?.get(id);
 if(row){
  const candidates=[row.cover_url,...row.gallery_urls].filter(Boolean);
  // Always advance, even if the cover or a gallery entry is repeated.
  const at=Math.max(Number(img.dataset.photoIndex||0),candidates.indexOf(img.src)+1);
  const next=candidates[at];
  if(next&&next!==img.src){
   img.dataset.photoIndex=String(at+1);
   img.removeAttribute('srcset');img.removeAttribute('sizes');img.onerror=null;img.src=next;
   return;
  }
 }
 img.outerHTML=stayVisual();
},true);
function listingCard(l){
 const saved=savedListingIds.includes(l.listing_id);
 const kind=l.listing_type==='exchange'?'Troca':'Aluguel';
 return '<article class="card listing market-card"><button class="market-card-photo" data-listing="'+l.listing_id+'" aria-label="Ver oferta de '+esc(l.title||l.resort_name)+'">'+offerPhoto(l)+'<span class="market-kind '+(l.listing_type==='exchange'?'exchange':'')+'">'+kind+'</span></button><div class="content"><h3>'+esc(l.title||l.resort_name)+'</h3>'+(l.resort_id?'<button class="market-resort-link" data-resort="'+l.resort_id+'">⌖ '+esc(l.resort_name||'Conhecer resort')+' · Ver informações →</button>':'<div class="market-location">⌖ '+esc([l.city,l.state].filter(Boolean).join(', ')||'Localização a confirmar')+'</div>')+'<div class="market-date">▦ '+date(l.start_date)+' – '+date(l.end_date)+'</div><p class="muted small">'+esc(l.description||'Consulte os detalhes desta oportunidade.')+'</p><div class="market-card-bottom"><div><small>'+(l.listing_type==='rental'?'Valor anunciado':'Modalidade')+'</small><strong>'+(l.listing_type==='rental'?money(l.price):'Proposta de troca')+'</strong></div><button class="btn light sm" data-save-listing="'+l.listing_id+'" data-no-translate aria-pressed="'+saved+'" aria-label="'+saveLabel(saved)+'">'+saveCaption(saved)+'</button></div>'+(l.listing_type==='exchange'?'<p class="muted small">Confirme as regras e a elegibilidade de troca do empreendimento antes de enviar sua proposta.</p><button class="btn blue block market-exchange-cta" data-interest-exchange="'+l.listing_id+'">⇄ Quero trocar</button>':'<button class="btn green block" data-rent="'+l.listing_id+'">⌂ Quero locar</button><button class="btn light block" data-listing="'+l.listing_id+'">Ver oportunidade <span>→</span></button>')+'</div></article>'
}

function resortImageProxyUrl(raw,width,height,quality=70){
 const source=new URL(String(raw),location.href),proxy=new URL('https://wsrv.nl/');
 proxy.searchParams.set('url',source.host+source.pathname+source.search);
 proxy.searchParams.set('w',String(width));proxy.searchParams.set('h',String(height));
 proxy.searchParams.set('fit','cover');proxy.searchParams.set('output','webp');proxy.searchParams.set('q',String(quality));
 return proxy.href;
}
function resortResponsiveImageUrl(url){
 const original=String(url||'');if(!original)return '';
 try{
  const parsed=new URL(original,location.href);
  if(parsed.hostname==='cf.bstatic.com'&&parsed.pathname.includes('/max1024x768/')){const small=original.replace('/max1024x768/','/max400x300/');return resortImageProxyUrl(small,400,300,65)}
  if(parsed.hostname==='dynamic-media-cdn.tripadvisor.com'&&parsed.searchParams.get('w')==='900')return resortImageProxyUrl(parsed.origin+parsed.pathname,360,260,45);
  if(parsed.hostname==='www.buziosresort.com.br'||parsed.hostname==='buziosresort.com.br')return resortImageProxyUrl(original,360,360,60);
 }catch(e){}
 return original;
}
function resortResponsiveImageAttrs(url){
 const original=String(url||'');if(!original)return '';
 const fallback="data-fallback-src=\""+esc(original)+"\" onerror=\"if(this.dataset.fallbackSrc){this.onerror=null;this.removeAttribute('srcset');this.src=this.dataset.fallbackSrc}\"";
 try{
  const parsed=new URL(original,location.href);
  if(parsed.hostname==='cf.bstatic.com'&&parsed.pathname.includes('/max1024x768/')){
   const tiny=original.replace('/max1024x768/','/max300x225/'),small=original.replace('/max1024x768/','/max400x300/');
   return 'srcset="'+esc(resortImageProxyUrl(tiny,300,225,65))+' 300w, '+esc(resortImageProxyUrl(small,400,300,65))+' 400w" sizes="(max-width:760px) 46vw, 341px" '+fallback;
  }
  if(parsed.hostname==='dynamic-media-cdn.tripadvisor.com'&&parsed.searchParams.get('w')==='900'){
   const mobile=resortImageProxyUrl(parsed.origin+parsed.pathname,220,220,45),desktop=resortImageProxyUrl(parsed.origin+parsed.pathname,360,260,45);
   return 'srcset="'+esc(mobile)+' 220w, '+esc(desktop)+' 360w" sizes="(max-width:760px) 46vw, 341px" '+fallback;
  }
  if(parsed.hostname==='www.buziosresort.com.br'||parsed.hostname==='buziosresort.com.br'){
   const mobile=resortImageProxyUrl(original,220,220,55),desktop=resortImageProxyUrl(original,360,360,60);
   return 'srcset="'+esc(mobile)+' 220w, '+esc(desktop)+' 360w" sizes="(max-width:760px) 46vw, 341px" '+fallback;
  }
 }catch(e){}
 return '';
}
function pickBrazilRegionalResorts(rows){
 const regions=[{name:'Norte',states:['AC','AP','AM','PA','RO','RR','TO'],prefer:['Salinas Park Resort','Beach GAV Resorts','Salinas Exclusive Resort']},{name:'Nordeste',states:['AL','BA','CE','MA','PB','PE','PI','RN','SE'],prefer:['Dom Pedro Laguna Beach Resort & Golf','Cana Brava All Inclusive Resort','Ipioca Beach Residence & Resort']},{name:'Centro-Oeste',states:['DF','GO','MT','MS'],prefer:['Encontro das Águas Thermas Resort','Ilhas do Lago Eco Resort','Resort do Lago']},{name:'Sudeste',states:['ES','MG','RJ','SP'],prefer:['Búzios Beach Resort','Aldeia das Águas Park Resort','Hot Beach Resort']},{name:'Sul',states:['PR','RS','SC'],prefer:['Solar Pedra da Ilha','Golden Gramado Resort Laghetto','Jangal das Araucárias']}];
 const regionByState=new Map();regions.forEach((region,index)=>region.states.forEach(state=>regionByState.set(state,index)));
 const chosen=Array(regions.length).fill(null);
 for(const row of Array.isArray(rows)?rows:[]){
  if(!row?.cover_url)continue;
  const index=regionByState.get(String(row.state||'').toUpperCase());if(index===undefined)continue;
  const current=chosen[index];if(!current){chosen[index]=row;continue}
  const region=regions[index],rowPreference=region.prefer.indexOf(row.name),currentPreference=region.prefer.indexOf(current.name);
  const rowRank=rowPreference<0?999:rowPreference,currentRank=currentPreference<0?999:currentPreference;
  const rowVerified=!!row.details_verified_at,currentVerified=!!current.details_verified_at;
  if(rowRank<currentRank||rowRank===currentRank&&(rowVerified&&!currentVerified||rowVerified===currentVerified&&Number(row.rating||0)>Number(current.rating||0)))chosen[index]=row;
 }
 const used=new Set();return chosen.map((item,index)=>{if(!item||used.has(item.id))return null;used.add(item.id);return {...item,featured_region:regions[index].name}}).filter(Boolean);
}
// One account may have several devices. An enrollment elsewhere cannot
// substitute for a subscription in this browser.
async function shouldOfferDevicePush(owner){
 let timeout;
 const check=async()=>{
  if(!window.isSecureContext)return false;
  if(install.isIOS()&&!install.isStandalone())return 'install';
  if(!navigator.serviceWorker)return false;
  if(!window.PushManager||!window.Notification||Notification.permission==='denied')return false;
  if(Notification.permission==='default')return true;
  const reg=await navigator.serviceWorker.getRegistration('/');
  const sub=await reg?.pushManager?.getSubscription();
  if(!reg?.active||!sub?.endpoint||(sub.expirationTime!=null&&sub.expirationTime<=Date.now()))return true;
  if(user?.id!==owner)return false;
  const result=await sb.from('push_subscriptions').select('id').eq('user_id',owner).eq('endpoint',sub.endpoint).maybeSingle();
  return !result.error&&!result.data?.id;
 };
 try{return await Promise.race([check(),new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),1500)})])}
 finally{clearTimeout(timeout)}
}
let homeGeneration=0;
window.addEventListener('ss-account-change',()=>{
 homeGeneration++;
 const main=$('main');
 if(main?.querySelector('#homeSearchForm')){
  main.__homeRenderToken=null;
  main.removeAttribute('aria-busy');
  main.querySelectorAll('[data-home-personalized]').forEach(node=>node.remove());
 }
});
async function home(){
 if(page!=='home')return;
 const generation=++homeGeneration,route=navigationVersion,owner=user?.id;
 const current=()=>generation===homeGeneration&&route===navigationVersion&&page==='home'&&owner===user?.id;
 // Share one immutable view per render between regional and consent-based suggestions.
 let source,directory;
 const homeDirectory=()=>{
  if(!directory||source!==resorts){source=resorts;directory=resortDirectory()}
  return directory;
 };
 if(user){try{await refreshMarket()}catch(error){console.warn('Marketplace indisponível ao montar a página inicial; mantendo dados já carregados:',error)}}

 if(!current())return;
 let needsPushOptIn=false,showClubsWelcome=!user,personalizedResorts=[],personalizedClubs=[];
 if(user){
  const [pushResult,joinedResult]=await Promise.allSettled([
   shouldOfferDevicePush(owner),
   sb.from('swapstay_club_members').select('club_id').eq('user_id',owner).limit(1)
  ]);
  if(!current())return;
  needsPushOptIn=pushResult.status==='fulfilled'&&pushResult.value;
  if(joinedResult.status==='fulfilled'&&!joinedResult.value.error)showClubsWelcome=!(joinedResult.value.data||[]).length;else{showClubsWelcome=true;console.warn('Visibilidade de boas-vindas dos Clubs em modo seguro:',joinedResult.status==='rejected'?joinedResult.reason:joinedResult.value.error)}
  try{
   const consent=await sb.from('luma_personalization_consents').select('consented,revoked_at').eq('user_id',owner).maybeSingle();
   if(!current())return;
   if(!consent.error&&consent.data?.consented===true&&!consent.data?.revoked_at){
    const pref=await sb.from('luma_travel_profiles').select('travel_preferences').eq('user_id',owner).maybeSingle();
    if(!current())return;
    if(pref.error)throw pref.error;
    const raw=pref.data?.travel_preferences||{},travel=raw.travel||raw;
    const signals=[travel.climate_preference,travel.dream_destination,travel.stay_style,travel.preferred_season,...(Array.isArray(travel.interests)?travel.interests:[])].filter(Boolean).map(normalizeTravelSearch);
    if(signals.length){
     personalizedResorts=homeDirectory().filter(r=>!r.guideOnly).map(r=>{const blob=normalizeTravelSearch([r.name,r.city,r.state,r.description,r.model,(r.amenities||[]).join(' '),(r.differentiators||[]).join(' ')].join(' '));const score=signals.reduce((n,s)=>n+(s&&blob.includes(s)?2:0),0)+(/praia|mar/.test(signals.join(' '))&&/praia|mar|litoral/.test(blob)?2:0)+(/frio|montanha|serra/.test(signals.join(' '))&&/frio|montanha|serra|gramado/.test(blob)?2:0);return {resort:r,score}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.resort);
     const [clubResult,memberResult]=await Promise.allSettled([
      sb.from('swapstay_clubs').select('id,name,description,slug,emoji').eq('is_active',true).order('sort_order'),
      sb.from('swapstay_club_members').select('club_id').eq('user_id',owner)
     ]);
     if(!current())return;
     const clubRes=clubResult.status==='fulfilled'?clubResult.value:null,joined=memberResult.status==='fulfilled'?memberResult.value:null,joinedIds=new Set((joined?.data||[]).map(x=>x.club_id));
     if(clubRes&&!clubRes.error&&joined&&!joined.error)personalizedClubs=(clubRes.data||[]).filter(c=>!joinedIds.has(c.id)).map(c=>{const blob=normalizeTravelSearch([c.name,c.description,c.slug].join(' '));const score=signals.reduce((n,signal)=>n+(signal&&blob.includes(signal)?2:0),0)+(/praia|mar/.test(signals.join(' '))&&/praia|mar|litoral/.test(blob)?2:0)+(/frio|montanha|serra/.test(signals.join(' '))&&/frio|montanha|serra/.test(blob)?2:0);return {...c,score}}).filter(c=>c.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
    }
   }
  }catch(e){console.warn('Recomendações personalizadas indisponíveis:',e)}
 }
 const main=$('main');
 const homeParts=[
  ()=>'<section class="home-hero"><div class="home-hero-content"><span class="home-overline">COMPARTILHE A LIBERDADE · SINTA-SE EM CASA</span><h1>Viajar melhor.<br><em>Compartilhar possibilidades.</em></h1><p>Descubra resorts, encontre semanas para alugar ou trocar e conecte-se com uma comunidade que também ama viajar.</p><form id="homeSearchForm" class="home-search"><span>⌕</span><input id="homeSearchInput" aria-label="Buscar destino, cidade ou resort" placeholder="Destino ou tipo de viagem"><button type="submit">Buscar destinos <b>→</b></button></form><div class="home-hero-links"><button data-page="explore">Explorar resorts e ofertas</button><button data-page="community">Conhecer a comunidade</button></div></div></section>',
  ()=>needsPushOptIn==='install'?'<section class="home-clubs-welcome"><div class="home-clubs-welcome-copy"><span class="home-overline">SWAPSTAY</span><h2>'+
   installText('Receba avisos no seu iPhone ou iPad','Get alerts on your iPhone or iPad','Recibe avisos en tu iPhone o iPad')+'</h2><p>'+
   installText('Adicione o SwapStay à Tela de Início e abra pelo ícone antes de ativar as notificações.','Add SwapStay to your Home Screen and open the icon before turning on notifications.','Añade SwapStay a tu pantalla de inicio y ábrelo desde el icono antes de activar las notificaciones.')+
   '</p></div><button class="btn blue" data-install-app>'+installText('Como instalar','How to install','Cómo instalar')+'</button></section>':needsPushOptIn?'<section class="home-clubs-welcome" role="region" aria-label="Ative notificações do SwapStay"><div class="home-clubs-welcome-icon" aria-hidden="true">🔔</div><div class="home-clubs-welcome-copy"><span class="home-overline">FIQUE POR DENTRO</span><h2>Receba avisos importantes sobre suas viagens.</h2><p>Ative as notificações neste dispositivo para acompanhar mensagens, pedidos e novidades mesmo quando não estiver com o SwapStay aberto.</p></div><button class="btn blue" data-page="notifications">Ativar notificações <b>→</b></button></section>':'',
  ()=>showClubsWelcome?'<section class="home-clubs-welcome" role="region" aria-labelledby="homeClubsTitle"><div class="home-clubs-welcome-icon" aria-hidden="true">✦</div><div class="home-clubs-welcome-copy"><span class="home-overline">SWAPSTAY CLUBS · SUA COMUNIDADE DE VIAGEM</span><h2 id="homeClubsTitle">Sua próxima viagem começa com boas conexões.</h2><p>Encontre pessoas que amam praia, montanha, viagens em família e novas experiências. Descubra conversas, dicas e encontros — mesmo quando não estiver viajando.</p></div><button class="btn blue" data-page="clubs">Conhecer os Clubs <b>→</b></button></section>':'',
  ()=>'<section class="home-trust-row"><div><b>✦ Descubra</b><span>Novos destinos e empreendimentos</span></div><div><b>⇄ Conecte</b><span>Aluguel e troca entre viajantes</span></div><div><b>♡ Compartilhe</b><span>Experiências e dicas de viagem</span></div></section>',
  ()=>{const featured=pickBrazilRegionalResorts(homeDirectory());const resortTiles=featured.map(r=>'<button class="home-destination" data-resort="'+r.id+'">'+stayPhoto(resortResponsiveImageUrl(r.cover_url),r.name,resortResponsiveImageAttrs(r.cover_url))+'<span class="home-destination-shade"></span><span class="home-destination-copy"><small>'+esc(r.featured_region||'Brasil')+' · '+esc([r.city,r.state].filter(Boolean).join(' · '))+'</small><b>'+esc(r.name)+'</b><em>Conhecer empreendimento →</em></span></button>').join('');return '<section class="home-section"><div class="home-section-heading"><div><span class="home-overline">INSPIRAÇÃO PARA VIAJAR</span><h2>Destinos em destaque</h2><p>Explore empreendimentos e conheça sua estrutura.</p></div><button class="home-text-link" data-page="explore">Ver todos os resorts <b>→</b></button></div><div class="home-destinations">'+(resortTiles||'<div class="card empty">O catálogo de destinos está sendo atualizado.</div>')+'</div></section>'},
  ()=>personalizedResorts.length?'<section data-home-personalized class="home-section"><div class="home-section-heading"><div><span class="home-overline">SELEÇÃO DA LUMA · COM SUA AUTORIZAÇÃO</span><h2>Destinos que combinam com seu jeito de viajar</h2><p>Recomendações baseadas nas preferências que você autorizou salvar.</p></div></div><div class="home-destinations">'+personalizedResorts.map(r=>'<button class="home-destination" data-resort="'+r.id+'">'+stayPhoto(resortResponsiveImageUrl(r.cover_url),r.name,resortResponsiveImageAttrs(r.cover_url))+'<span class="home-destination-shade"></span><span class="home-destination-copy"><small>'+esc([r.city,r.state].filter(Boolean).join(' · '))+'</small><b>'+esc(r.name)+'</b><em>Ver por que combina →</em></span></button>').join('')+'</div></section>':'',
  ()=>personalizedClubs.length?'<section data-home-personalized class="home-section"><div class="home-section-heading"><div><span class="home-overline">LUMA · CLUBS QUE PODEM COMBINAR</span><h2>Encontre viajantes com afinidades parecidas</h2><p>Sugestões baseadas nos interesses que você autorizou. Participar é sempre opcional.</p></div><button class="home-text-link" data-page="community">Explorar Clubs →</button></div><div class="grid">'+personalizedClubs.map(c=>'<article class="card" style="padding:16px"><div style="font-size:25px">'+esc(c.emoji||'✈️')+'</div><b>'+esc(c.name)+'</b><p class="muted small">'+esc(c.description||'Conheça viajantes com interesses em comum.')+'</p><button class="btn light sm" data-page="community">Conhecer comunidade →</button></article>').join('')+'</div></section>':'',
  ()=>'<section class="home-market-section"><div class="home-section-heading"><div><span class="home-overline">OPORTUNIDADES DA COMUNIDADE</span><h2>Semanas anunciadas</h2><p>Encontre oportunidades reais publicadas por proprietários.</p></div><button class="home-text-link" data-page="explore">Ver ofertas <b>→</b></button></div>'+(user?'<div class="home-market-meta">'+market.length+' oferta(s) disponível(is) no momento</div><div class="grid home-offers">'+(market.map(listingCard).join('')||'<div class="card empty">Ainda não há ofertas ativas. Volte em breve para conferir novidades.</div>')+'</div>':'<div class="home-join-card"><div><span class="home-overline">FAÇA PARTE DO SWAPSTAY</span><h3>As melhores oportunidades começam com uma conexão.</h3><p>Entre para consultar semanas anunciadas, salvar ofertas e conversar com proprietários.</p></div><button class="btn blue" data-authopen>Entrar ou criar conta <b>→</b></button></div>')+'</section>',
  ()=>'<section class="home-community-banner"><div><span class="home-overline">MAIS QUE UMA PLATAFORMA DE VIAGENS</span><h2>Uma comunidade para quem vive novas experiências.</h2><p>Compartilhe momentos, acompanhe viajantes e descubra ideias para sua próxima viagem.</p><button class="btn light" data-page="community">Acessar o feed <b>→</b></button></div><div class="home-community-symbol">◎</div></section>',
  ()=>'<footer class="home-footer"><b>SwapStay</b><span>Multipropriedade. Trocas. Aluguéis. Experiências.</span><button data-page="explore">Começar a explorar ↑</button></footer>'
 ];
 if(!current())return;
 const homeRenderToken={};main.__homeRenderToken=homeRenderToken;
 main.innerHTML=homeParts.shift()();compactLabels(); const form=main.querySelector('#homeSearchForm'),input=main.querySelector('#homeSearchInput');
 if(form)form.addEventListener('submit',e=>{e.preventDefault();searchText=(input?.value||'').trim();go('explore')});
 main.setAttribute('aria-busy','true');
 let homePartIndex=0;
 const scheduleFrame=window.requestAnimationFrame?window.requestAnimationFrame.bind(window):callback=>setTimeout(callback,16);
 const appendHomePart=()=>{if(main.__homeRenderToken!==homeRenderToken)return;if(!current()||!form?.isConnected){main.removeAttribute('aria-busy');return}if(homePartIndex>=homeParts.length){main.removeAttribute('aria-busy');return}const part=homeParts[homePartIndex++]?.();if(part)main.insertAdjacentHTML('beforeend',part);scheduleFrame(appendHomePart)};
 scheduleFrame(()=>scheduleFrame(appendHomePart));
}














function normalizeTravelSearch(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\s-]/g,' ').replace(/\s+/g,' ').trim()}























let postSwipeGesture=null;
document.addEventListener('pointerdown',e=>{const wrap=e.target.closest('[data-post-carousel]');if(!wrap||e.pointerType==='mouse')return;postSwipeGesture={id:wrap.dataset.postCarousel,x:e.clientX,y:e.clientY}},{passive:true});
document.addEventListener('pointerup',e=>{if(!postSwipeGesture)return;const dx=e.clientX-postSwipeGesture.x,dy=e.clientY-postSwipeGesture.y;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.25)movePostMedia(postSwipeGesture.id,dx<0?'next':'prev');postSwipeGesture=null},{passive:true});
document.addEventListener('pointercancel',()=>{postSwipeGesture=null},{passive:true});







/* Club room: feed, member directory, opportunities, weekly challenges and merit highlights. */














































async function initNotificationRealtime(){
 const openedPushId=new URL(location.href).searchParams.get('pushNotificationId');
 if(openedPushId&&user){
  const cleanUrl=new URL(location.href);cleanUrl.searchParams.delete('pushNotificationId');
  history.replaceState({},'',cleanUrl.pathname+cleanUrl.search+cleanUrl.hash);
  sb.functions.invoke('push-track',{body:{notification_id:openedPushId}})
   .then(({error})=>{if(error)console.warn('push open tracking failed',error.message)});
 }
 if(!window.__swapstayPushClickBound){
  navigator.serviceWorker?.addEventListener('message',event=>{
   if(event.data?.type==='SWAPSTAY_PUSH_OPENED'&&event.data.notificationId&&user){
    sb.functions.invoke('push-track',{body:{notification_id:event.data.notificationId}})
      .then(({error})=>{if(error)console.warn('push open tracking failed',error.message)})
   }
  });
  window.__swapstayPushClickBound=true;
 }
 const owner=user?.id;
 const current=()=>!!owner&&owner===user?.id&&!window.__ssSignedOut;
 if(notificationChannel){await sb.removeChannel(notificationChannel);notificationChannel=null}if(messageChannel){await sb.removeChannel(messageChannel);messageChannel=null}if(socialChannel){await sb.removeChannel(socialChannel);socialChannel=null}
 if(!user){unreadNotificationCount=0;unreadMessageCount=0;drawNav();return}
 try{
  const count=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);
  if(!current())return;
  if(count.error)throw count.error;
  unreadNotificationCount=count.count||0;await refreshUnreadMessageCount();if(!current())return;messageChannel=sb.channel('swapstay-messages-'+user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},async payload=>{if(!current())return;const m=payload.new||{};if(m.sender_id===user.id)return;if(page==='chatroom'&&activeChat===m.conversation_id){const marked=await sb.rpc('mark_conversation_read',{p_conversation_id:activeChat});if(!current())return;if(marked.error)console.warn(marked.error);await refreshUnreadMessageCount().catch(err)}else{await refreshUnreadMessageCount().catch(err);if(!current())return;toast('Você recebeu uma nova mensagem.')}if(page==='chat')await chats().catch(err)}).subscribe();
  notificationChannel=sb.channel('swapstay-notifications-'+user.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'user_id=eq.'+user.id},async payload=>{
    if(!current())return;
    unreadNotificationCount++;
    drawNav();
    const n=payload.new||{};
    toast(n.message||'Você recebeu uma nova notificação.');
    if(page==='notifications')await renderNotifications().catch(err);else if(n.type==='exchange_request'&&page==='chat')await chats().catch(err);else if((n.type==='exchange_status'||n.type==='exchange_request')&&page==='trips')await trips().catch(err);
   })
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'notifications',filter:'user_id=eq.'+user.id},async()=>{
    if(!current())return;
    const c=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);
    if(!current())return;
    if(!c.error){unreadNotificationCount=c.count||0;drawNav()}
    if(page==='notifications')await renderNotifications().catch(err);
   }).subscribe();
  const queueSocialRefresh=()=>{if(page!=='community'&&page!=='socialsearch')return;clearTimeout(socialRefreshTimer);socialRefreshTimer=setTimeout(()=>{if(page==='community'){if($('quickpost')?.value.trim()||selectedPostFiles.length||$('modalroot')?.children.length)return;const update=$('feedRefreshNotice');if(update)update.hidden=false;}else if(page==='socialsearch')socialSearch().catch(err)},900)};
  socialChannel=sb.channel('swapstay-social-'+user.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'posts'},payload=>{if(payload.new?.author_id!==user.id)queueSocialRefresh()})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'stories'},payload=>{if(payload.new?.author_id!==user.id)queueSocialRefresh()})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'post_likes'},queueSocialRefresh)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'comments'},queueSocialRefresh)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'follows'},queueSocialRefresh)
   .subscribe();
 }catch(e){console.warn('notifications realtime',e)}
}




async function verifyAvatar(file){
 const invalid=()=>new Error('Escolha uma foto JPG, PNG ou WEBP válida de até 8 MB.');
 if(!file.size||file.size>8*1024*1024)throw invalid();
 const head=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const at=(i,...bytes)=>bytes.every((value,k)=>head[i+k]===value);
 const mime=at(0,255,216,255)?'image/jpeg':
  at(0,137,80,78,71,13,10,26,10)?'image/png':
  at(0,82,73,70,70)&&at(8,87,69,66,80)?'image/webp':'';
 if(!mime||mime!==file.type)throw invalid();
 const temp=URL.createObjectURL(file),img=new Image();
 try{
  img.src=temp;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight)throw invalid();
 }catch{throw invalid()}finally{URL.revokeObjectURL(temp)}
}
async function editProfile(){await ensureSecondaryStyles();
 if(!user?.id||profile?.id!==user.id)return;
 const ownerId=user.id;
 const currentAvatar=/^https:\/\//i.test(profile.avatar_url||'')?profile.avatar_url:'';
 const initials=(profile.full_name||profile.username||'S').trim().slice(0,1).toUpperCase();
 modal('Editar perfil',`
 <form id="profileform" class="profile-edit-form">
  <div class="ss-editor-body">
   <section class="ss-portrait">
    <div class="ss-portrait-frame">
     <img id="profileEditPreview" class="profile-edit-avatar" ${currentAvatar?'src="'+esc(currentAvatar)+'"':'hidden'} referrerpolicy="no-referrer" alt="Prévia da foto de perfil">
     <div id="profileEditInitial" class="profile-edit-avatar profile-edit-initial" ${currentAvatar?'hidden':''}>${esc(initials)}</div>
    </div>
    <div><b data-no-translate>${esc(profile.full_name||profile.username||'')}</b>
     <div class="ss-picture-tools">
      <button type="button" id="choosePortrait">Alterar foto</button>
      <input hidden id="profileAvatarFile" type="file" name="avatar_file" accept="image/jpeg,image/png,image/webp">
      <label><input type="checkbox" name="remove_avatar" value="yes"> Remover foto</label>
     </div>
     <div id="profilePhotoStatus" class="ss-hint" role="status">JPG, PNG ou WEBP · até 8 MB.</div>
    </div>
   </section>
   <details class="ss-url"><summary>Usar link da foto</summary><input class="input" id="profileAvatarUrl" type="url" name="avatar_url" maxlength="1000" value="${esc(currentAvatar)}" aria-label="Link da foto" placeholder="https://..."></details>
   <label class="label" for="profileFullName">Nome de exibição</label>
   <input class="input" id="profileFullName" name="full_name" maxlength="100" autocomplete="name" required value="${esc(profile.full_name||'')}">
   <label class="label" for="profileUsername">Nome de usuário</label>
   <div class="ss-handle"><span aria-hidden="true">@</span><input class="input" id="profileUsername" name="username" maxlength="30" autocapitalize="none" spellcheck="false" autocomplete="username" aria-describedby="handleStatus" required pattern="[a-zA-Z0-9._]{3,30}" value="${esc(profile.username||'')}"></div>
   <small class="ss-hint" id="handleStatus" role="status">Seu @ deve ser único, de 3 a 30 caracteres.</small>
   <div class="ss-bio-line"><label class="label" for="profileBio">Biografia</label><small id="profileBioCount">${(profile.bio||'').length}/500</small></div>
   <textarea class="input" id="profileBio" name="bio" maxlength="500" rows="3" aria-describedby="profileBioCount" placeholder="Conte um pouco sobre suas viagens">${esc(profile.bio||'')}</textarea>
   <details class="ss-locale" ${profile.city||profile.state?'open':''}><summary>Localização pública (opcional)</summary>
    <div class="formgrid">
     <div><label class="label" for="profileCity">Cidade</label><input class="input" id="profileCity" name="city" maxlength="80" autocomplete="address-level2" value="${esc(profile.city||'')}"></div>
     <div><label class="label" for="profileState">Estado / Região</label><input class="input" id="profileState" name="state" maxlength="80" autocomplete="address-level1" value="${esc(profile.state||'')}"></div>
    </div>
    <label class="label" for="profileCountry">País</label><input class="input" id="profileCountry" name="country" maxlength="80" autocomplete="country-name" value="${esc(profile.country||'')}">
   </details>
   <p id="ssEditError" role="alert" hidden></p>
  </div>
  <div class="profile-edit-actions"><button type="button" class="btn light" data-close>Cancelar</button><button type="submit" class="btn blue">Salvar alterações</button></div>
 </form>`);
 const form=$('profileform'),preview=$('profileEditPreview'),initial=$('profileEditInitial'),fileInput=$('profileAvatarFile'),urlInput=$('profileAvatarUrl'),bio=$('profileBio'),count=$('profileBioCount'),photoStatus=$('profilePhotoStatus'),saveButton=form.querySelector('button[type="submit"]');let previewObjectUrl=null;const setPhotoStatus=(message,state='')=>{photoStatus.textContent=message;photoStatus.dataset.state=state};
 const handle=$('profileUsername'),hint=$('handleStatus'),errorLine=$('ssEditError');
 let timer,version=0;
 $('choosePortrait').onclick=()=>fileInput.click();
 const cleanup=()=>{clearTimeout(timer);if(previewObjectUrl)URL.revokeObjectURL(previewObjectUrl)};
 const observer=new MutationObserver(()=>{if(!form.isConnected){observer.disconnect();cleanup()}});
 observer.observe($('modalroot'),{childList:true});
 handle.oninput=()=>{
  clearTimeout(timer);const seq=++version;
  handle.value=handle.value.replace(/^@/,'').toLowerCase();
  const value=handle.value;
  handle.setCustomValidity('');hint.dataset.state='';
  if(!/^[a-z0-9._]{3,30}$/.test(value)||value===profile.username){hint.textContent='Seu @ deve ser único, de 3 a 30 caracteres.';return}
  hint.textContent='Verificando disponibilidade…';
  timer=setTimeout(async()=>{
   try{
    const result=await sb.from('profiles').select('id').eq('username',value).neq('id',ownerId).limit(1);
    if(result.error)throw result.error;
    if(seq!==version||!form.isConnected||ownerId!==user?.id)return;
    const taken=!!result.data?.length;
    hint.textContent=taken?'Esse nome de usuário já está em uso.':'Nome de usuário disponível.';
    handle.setCustomValidity(taken?hint.textContent:'');hint.dataset.state=taken?'error':'ok';
   }catch{if(seq===version)hint.textContent='Vamos verificar ao salvar.'}
  },350);
 };
 wireLocationFields(form);
 const setPreview=(url,keepObjectUrl=false)=>{if(!keepObjectUrl&&previewObjectUrl){URL.revokeObjectURL(previewObjectUrl);previewObjectUrl=null}if(url){preview.src=url;preview.hidden=false;initial.hidden=true;preview.onerror=()=>{preview.hidden=true;initial.hidden=false}}else{preview.removeAttribute('src');preview.hidden=true;initial.hidden=false}};
 let checkingPhoto=null;
 const checkPhoto=file=>{
  if(checkingPhoto?.file!==file)checkingPhoto={file,task:verifyAvatar(file)};
  return checkingPhoto.task;
 };
 fileInput.addEventListener('change',async()=>{
  const file=fileInput.files?.[0];if(!file)return;
  setPhotoStatus('Verificando foto…','selected');
  const current=()=>form.isConnected&&user?.id===ownerId&&fileInput.files?.[0]===file;
  try{await checkPhoto(file)}catch(error){
   if(!current())return;
   fileInput.value='';checkingPhoto=null;
   setPreview(urlInput.value.trim()||currentAvatar);
   setPhotoStatus(error.message,'error');return;
  }
  if(!current())return;
  if(previewObjectUrl)URL.revokeObjectURL(previewObjectUrl);
  previewObjectUrl=URL.createObjectURL(file);urlInput.value='';
  setPreview(previewObjectUrl,true);form.elements.remove_avatar.checked=false;
  setPhotoStatus('Prévia pronta. Toque em Salvar alterações para publicar a foto.','selected');
 });
 urlInput.addEventListener('input',()=>{if(urlInput.value.trim()){if(!/^https:\/\//i.test(urlInput.value.trim()))return;form.elements.remove_avatar.checked=false;fileInput.value='';setPreview(urlInput.value.trim());setPhotoStatus('URL informada. A imagem será validada ao salvar.','selected')}else setPhotoStatus(currentAvatar?'Foto atual carregada.':'Nenhuma foto selecionada.')});
 form.elements.remove_avatar.addEventListener('change',()=>{if(form.elements.remove_avatar.checked){fileInput.value='';urlInput.value='';setPreview('');setPhotoStatus('A foto será removida ao salvar.','selected')}else{setPreview(currentAvatar);setPhotoStatus(currentAvatar?'Foto atual carregada.':'Nenhuma foto selecionada.')}});
 bio.addEventListener('input',()=>{count.textContent=bio.value.length+'/500'});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(form.dataset.saving==='true')return;form.dataset.saving='true';saveButton.disabled=true;saveButton.textContent='Salvando…';
  errorLine.hidden=true;
  const data=new FormData(form),username=String(data.get('username')||'').trim().replace(/^@/,'').replace(/\s+/g,'').toLowerCase();
  if(!/^[a-zA-Z0-9._]{3,30}$/.test(username)){toast('Use de 3 a 30 caracteres no nome de usuário: letras, números, ponto ou underline.');form.dataset.saving='false';saveButton.disabled=false;saveButton.textContent='Salvar alterações';return}
  let avatarUrl=form.elements.remove_avatar.checked?null:(String(data.get('avatar_url')||'').trim()||currentAvatar||null),uploadedPath=null;
  if(avatarUrl&&!/^https:\/\//i.test(avatarUrl)){toast('A URL da foto precisa começar com https://.');form.dataset.saving='false';saveButton.disabled=false;saveButton.textContent='Salvar alterações';return}
  try{
   if(!form.isConnected||ownerId!==user?.id)throw new Error('Sua sessão mudou. Entre novamente.');
   if(!String(data.get('full_name')||'').trim())throw new Error('Informe seu nome.');
   if(fileInput.files?.length){
    const chosen=fileInput.files[0];
    await checkPhoto(chosen);
    if(!form.isConnected||ownerId!==user?.id||fileInput.files?.[0]!==chosen)throw new Error('A seleção mudou. Confira sua foto e salve novamente.');
    uploadedPath=user.id+'/avatars/'+crypto.randomUUID()+'-'+chosen.name.replace(/[^a-zA-Z0-9._-]+/g,'_');
    setPhotoStatus('Enviando sua foto… não feche esta janela.','uploading');
    const upload=await uploadFileWithProgress('listing-images',uploadedPath,chosen);
    if(upload.error)throw new Error('Não foi possível enviar sua foto: '+upload.error.message);
    if(!form.isConnected||ownerId!==user?.id||fileInput.files?.[0]!==chosen)throw new Error('A seleção mudou. Confira sua foto e salve novamente.');
    avatarUrl=sb.storage.from('listing-images').getPublicUrl(uploadedPath).data.publicUrl;
    setPhotoStatus('Upload concluído. Salvando a foto no seu perfil…','uploading');
   }
   const values={full_name:String(data.get('full_name')||'').trim(),username,avatar_url:avatarUrl,city:String(data.get('city')||'').trim(),state:String(data.get('state')||'').trim(),country:String(data.get('country')||'').trim(),bio:String(data.get('bio')||'').trim(),updated_at:new Date().toISOString()};
   const saved=await sb.from('profiles').update(values).eq('id',ownerId).select('id,full_name,username,avatar_url,bio,city,state,country,created_at,updated_at').single();
   if(saved.error){if(saved.error.code==='23505')throw new Error('Esse @ já está sendo usado. Escolha outro nome de usuário.');if(saved.error.code==='23514')throw new Error('Use de 3 a 30 caracteres: letras, números, ponto ou underline.');throw saved.error}
   uploadedPath=null;
   if(user?.id!==ownerId||!form.isConnected)return;
   profile={...profile,...saved.data};if(avatarUrl){setPhotoStatus('Foto salva e publicada no seu perfil!','success')}else setPhotoStatus('Foto removida do perfil.','success');closeModal();toast(avatarUrl?'Perfil atualizado. Foto confirmada!':'Perfil atualizado com sucesso.');await go('profile');
  }catch(error){if(uploadedPath&&user?.id===ownerId&&!window.__ssSignedOut)await sb.storage.from('listing-images').remove([uploadedPath]).catch(()=>{});errorLine.hidden=false;errorLine.textContent=error.code?'Não foi possível salvar. Tente novamente.':error.message;errorLine.scrollIntoView({block:'nearest'})}finally{form.dataset.saving='false';saveButton.disabled=false;saveButton.textContent='Salvar alterações'}
 });
}


const lazyScreenBridge = {
  get user(){return user}, set user(value){user=value},
  get profile(){return profile}, set profile(value){profile=value},
  get isLumaAdmin(){return isLumaAdmin}, set isLumaAdmin(value){isLumaAdmin=value},
  get page(){return page}, set page(value){page=value},
  get authMode(){return authMode}, set authMode(value){authMode=value},
  get searchText(){return searchText}, set searchText(value){searchText=value},
  get filterType(){return filterType}, set filterType(value){filterType=value},
  get selectedResortId(){return selectedResortId}, set selectedResortId(value){selectedResortId=value},
  get selectedListing(){return selectedListing}, set selectedListing(value){selectedListing=value},
  get market(){return market}, set market(value){market=value},
  get resorts(){return resorts}, set resorts(value){resorts=value},
  get weeks(){return weeks}, set weeks(value){weeks=value},
  get posts(){return posts}, set posts(value){posts=value},
  get notifications(){return notifications}, set notifications(value){notifications=value},
  get unreadNotificationCount(){return unreadNotificationCount}, set unreadNotificationCount(value){unreadNotificationCount=value},
  get unreadMessageCount(){return unreadMessageCount}, set unreadMessageCount(value){unreadMessageCount=value},
  get notificationChannel(){return notificationChannel}, set notificationChannel(value){notificationChannel=value},
  get messageChannel(){return messageChannel}, set messageChannel(value){messageChannel=value},
  get socialRefreshTimer(){return socialRefreshTimer}, set socialRefreshTimer(value){socialRefreshTimer=value},
  get bookings(){return bookings}, set bookings(value){bookings=value},
  get exchanges(){return exchanges}, set exchanges(value){exchanges=value},
  get conversations(){return conversations}, set conversations(value){conversations=value},
  get activeChat(){return activeChat}, set activeChat(value){activeChat=value},
  get chatChannel(){return chatChannel}, set chatChannel(value){chatChannel=value},
  get chatReconnectTimer(){return chatReconnectTimer}, set chatReconnectTimer(value){chatReconnectTimer=value},
  get chatReconnectAttempts(){return chatReconnectAttempts}, set chatReconnectAttempts(value){chatReconnectAttempts=value},
  get socialChannel(){return socialChannel}, set socialChannel(value){socialChannel=value},
  get storyTimer(){return storyTimer}, set storyTimer(value){storyTimer=value},
  get storyQueue(){return storyQueue}, set storyQueue(value){storyQueue=value},
  get storyIndex(){return storyIndex}, set storyIndex(value){storyIndex=value},
  get selectedPostFiles(){return selectedPostFiles}, set selectedPostFiles(value){selectedPostFiles=value},
  get activeDailyChallenge(){return activeDailyChallenge}, set activeDailyChallenge(value){activeDailyChallenge=value},
  get savedListingIds(){return savedListingIds}, set savedListingIds(value){savedListingIds=value},
  get authCallbackMessage(){return authCallbackMessage}, set authCallbackMessage(value){authCallbackMessage=value},
  get chatTab(){return chatTab}, set chatTab(value){chatTab=value},
  get requestTab(){return requestTab}, set requestTab(value){requestTab=value},
  get requestChannel(){return requestChannel}, set requestChannel(value){requestChannel=value},
  get swapstayNoticePopoverOpen(){return swapstayNoticePopoverOpen}, set swapstayNoticePopoverOpen(value){swapstayNoticePopoverOpen=value},
  get appLanguage(){return appLanguage}, set appLanguage(value){appLanguage=value},
  get SUPA_URL(){return SUPA_URL},
  get SUPA_KEY(){return SUPA_KEY},
  get sb(){return sb},
  get $(){return $},
  get attachEmojiPicker(){return attachEmojiPicker},
  get attachPhotonAutocomplete(){return attachPhotonAutocomplete},
  get authMsg(){return authMsg},
  get authSubmit(){return authSubmit},
  get boot(){return boot},
  get supportsService(){return supportsService},
  get callApi(){return callApi},
  get closeAuth(){return closeAuth},
  get closeModal(){return closeModal},
  get closeSwapstayNoticePopover(){return closeSwapstayNoticePopover},
  get date(){return date},
  get drawNav(){return drawNav},
  get err(){return err},
  get esc(){return esc},
  get finishLoading(){return finishLoading},
  get go(){return go},
  get navigationVersion(){return navigationVersion},
  get forgot(){return forgot},
  get oauth(){return oauth},
  get onboardingPage(){return onboardingPage},
  get initNotificationRealtime(){return initNotificationRealtime},
  get head(){return head},
  get loadBase(){return loadBase},
  get listingCard(){return listingCard},
  get removeSavedCard(){return removeSavedCard},
  get modal(){return modal},
  get money(){return money},
  get navIcon(){return navIcon},
  get openAuth(){return openAuth},
  get openInstallGuide(){return openInstallGuide},
  get openMobileNavigationMenu(){return openMobileNavigationMenu},
  get pickBrazilRegionalResorts(){return pickBrazilRegionalResorts},
  get refreshMarket(){return refreshMarket},
  get resortResponsiveImageUrl(){return resortResponsiveImageUrl},
  get resortDirectory(){return resortDirectory},
  get catalogUnavailable(){return catalogUnavailable},
  get refreshExploreCatalog(){return refreshExploreCatalog},
  get stayVisual(){return stayVisual},
  get stayPhoto(){return stayPhoto},
  get offerPhoto(){return offerPhoto},
  get safeStayUrl(){return safeStayUrl},
  get resortResponsiveImageAttrs(){return resortResponsiveImageAttrs},
  get revealApp(){return revealApp},
  get runInstallPrompt(){return runInstallPrompt},
  get saveFeedPreferences(){return saveFeedPreferences},
  get requestPasswordReset(){return requestPasswordReset},
  get savePassword(){return savePassword},
  get sendOtp(){return sendOtp},
  get setAuthMode(){return setAuthMode},
  get signOut(){return signOut},
  get returnToLogin(){return returnToLogin},
  get startLoading(){return startLoading},
  get updateLoading(){return updateLoading},
  get toast(){return toast},
  get toggleSavedListing(){return toggleSavedListing},
  get track(){return track},
  get uploadFileWithProgress(){return uploadFileWithProgress},
  get verifyOtp(){return verifyOtp},
  get wireLocationFields(){return wireLocationFields},
  get translateSwapStay(){return translateSwapStay},
  get resetText(){return resetText},
  get openPushSettingsPanel(){return openPushSettingsPanel},
  get brStates(){return brStates},
  get normalizeTravelSearch(){return normalizeTravelSearch},

};
for(const key of Object.keys(lazyScreenBridge)){
 const descriptor=Object.getOwnPropertyDescriptor(lazyScreenBridge,key);
 const existing=Object.getOwnPropertyDescriptor(window,key);
 if(existing&&!existing.configurable)throw new Error('Cannot expose lazy screen binding: '+key);
 Object.defineProperty(window,key,{
  configurable:true,
  enumerable:false,
  get:()=>lazyScreenBridge[key],
  set:descriptor.set?value=>{lazyScreenBridge[key]=value}:undefined
 });
}

let secondaryScreensPromise=null,secondaryStylesPromise=null,secondaryRetries=0;
function ensureSecondaryStyles(){
 if(!secondaryStylesPromise)secondaryStylesPromise=new Promise((resolve,reject)=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='/secondary.20261227-v5.css?v=20270102-global-v43';link.dataset.swapstaySecondaryStyles='true';
  const deadline=setTimeout(resolve,3500);link.onload=()=>{clearTimeout(deadline);resolve()};link.onerror=()=>{clearTimeout(deadline);secondaryStylesPromise=null;link.remove();console.warn('Estilos adicionais indisponíveis; mantendo a navegação.');resolve()};
  document.head.appendChild(link);
 });
 return secondaryStylesPromise;
}
async function ensureSecondaryScreens(){await ensureSecondaryStyles();if(!secondaryScreensPromise)secondaryScreensPromise=(secondaryRetries?import('/secondary-screens.js?v=20270102-global-v43&retry='+secondaryRetries):import('/secondary-screens.js?v=20270102-global-v43')).then(m=>m.initSecondaryScreens()).catch(e=>{secondaryRetries++;secondaryScreensPromise=null;throw e});return secondaryScreensPromise}
window.__swapstayEnsureSecondaryScreens=ensureSecondaryScreens;
const secondaryFunctionNames=["travelerCenterPage","staysPage","helpCenterPage","executivePage","customerDashboard","socialSearch","loadCustomGroupSearch","createCustomGroupModal","joinCustomGroup","openCustomGroupRoom","hostPropertyDetails","interpretTravelIntent","matchesTravelIntent","explore","resortDetails","publicProfileModal","openPostDetail","savePost","reportPostModal","editExchangePreferences","findExchangeMatches","details","sendListingInterest","rentListing","exchangeModal","sendExchange","renderWeeks","resortModal","ownershipModal","weekModal","publishModal","renderPostPreview","postMediaMarkup","movePostMedia","ensureClubsLeaflet","renderClubsWorldMap","closeClubRoom","openClubRoom","joinClubFromButton","clubsDirectoryPage","community","closeStoryViewer","storyAdvance","renderStoryViewer","openStory","newStoryModal","openPostComposerModal","createStory","publishPost","likePost","commentModal","postOptionsModal","editPostModal","deletePostModal","storyOptionsModal","editStoryModal","confirmDeleteStory","deleteOwnPostModal","deleteOwnStory","sharePost","followUser","confirmExchangeCompletion","confirmRentalCompletion","reviewModal","trips","respondRental","cancelRental","respondExchange","cancelExchange","chats","openChat","chatroom","pushKeyBytes","withPushTimeout","requestNotificationPermissionSafely","pushDeviceId","enablePushNotifications","disablePushNotifications","refreshUnreadMessageCount","notificationTypeLabel","notificationTypeIcon","renderNotifications","markRead","profilePage","verification","openSwapstayNoticePopover"];
for(const name of secondaryFunctionNames){if(name==='closeStoryViewer'||name==='closeClubRoom'){Object.defineProperty(window,name,{configurable:true,enumerable:false,writable:true,value:(...args)=>window.__swapstayScreens?.[name]?.(...args)})}else{Object.defineProperty(window,name,{configurable:true,enumerable:false,writable:true,value:(...args)=>{
 const route=navigationVersion,owner=user?.id,login=accountGeneration;
 return ensureSecondaryScreens().then(api=>{
  if((name==='publicProfileModal'||name==='followUser'||name==='openSwapstayNoticePopover'||name==='joinCustomGroup'||name==='openCustomGroupRoom'||name==='chats'||name==='chatroom'||name==='openChat'||
      ['renderWeeks','resortModal','ownershipModal','weekModal','publishModal','editExchangePreferences','findExchangeMatches',
       'openStory','storyOptionsModal','editPostModal','deletePostModal','editStoryModal','confirmDeleteStory','deleteOwnPostModal','deleteOwnStory',
       'savePost','likePost','postOptionsModal','commentModal','reportPostModal','openPostDetail','customerDashboard','executivePage','travelerCenterPage','openClubRoom','publishPost','createStory','newStoryModal','reviewModal','sendExchange','exchangeModal','respondRental','respondExchange','cancelRental','cancelExchange','confirmExchangeCompletion','confirmRentalCompletion','rentListing'].includes(name))&&
     (login!==accountGeneration||route!==navigationVersion||owner!==user?.id||window.__ssSignedOut))return;
  return api[name](...args);
 });
}})}}
function openAuth(message){$('auth').classList.remove('hidden');if(message)authMsg(message)}function closeAuth(){
 if(recovery){void savePassword(true);return}
 $('auth').classList.add('hidden');
 if(awaitingLinkDismissal){awaitingLinkDismissal=false;authCallbackMessage='';void boot().catch(err)}
}
let signingOut=false,awaitingLinkDismissal=false;
try{
 const notice=sessionStorage.getItem('ss-erased');
 if(notice){sessionStorage.removeItem('ss-erased');setTimeout(()=>toast(notice),750)}
}catch{}
function clearTabState(){
 try{
  for(const k of ['swapstay:resume-snapshot:v1','swapstay-current-page','swapstay-public-profile',
    'swapstay-selected-listing','swapstay-selected-resort','swapstay-active-chat','swapstay-search-text',
    'ss_luma_sid','swapstay_luma_visitor_history','swapstay_luma_visitor_session','swapstay-tab-owner']){
   sessionStorage.removeItem(k);
  }
 }catch{}
}
function bindTabToAccount(id){
 try{
  const owner=id||'guest';
  // Old builds kept an unexpired second copy of the search outside the tab snapshot.
  sessionStorage.removeItem('swapstay-search-text');
  if(sessionStorage.getItem('swapstay-tab-owner')!==owner)clearTabState();
  sessionStorage.setItem('swapstay-tab-owner',owner);
 }catch{}
}
function clearAccountUI(){
 window.__ssSignedOut=true;
 window.dispatchEvent(new Event('ss-account-change'));
 clearTabState();
 try{if(user?.id)localStorage.removeItem('swapstay:bookings:v1:'+user.id)}catch{}
 user=null;profile=null;isLumaAdmin=false;
 $('swapAiPanel')?.classList.remove('open');
 $('swapAiMessages')?.replaceChildren();
 $('swapstayNoticePopover')?.remove();
 $('main').replaceChildren();$('modalroot').replaceChildren();
 $('app').classList.add('hidden');
}
function returnToLogin(){
 if(window.__ssSignedOut)return;
 clearAccountUI();
 $('authpass').value='';
 setAuthMode('login');openAuth();
 location.replace(location.pathname+'?login=1');
}
async function detachBrowserPush(owner){
 if(!owner||!navigator.serviceWorker)return;
 const reg=await navigator.serviceWorker.getRegistration('/');
 const sub=await reg?.pushManager?.getSubscription();
 if(!sub||owner!==user?.id||!signingOut)return;
 const remove=sb.from('push_subscriptions').delete().eq('user_id',owner).eq('endpoint',sub.endpoint);
 const results=await Promise.allSettled([remove,sub.unsubscribe()]);
 if((results[0].status==='rejected'||results[0].value?.error)&&
    (results[1].status==='rejected'||!results[1].value))throw new Error('push');
}
async function signOut(){
 if(signingOut)return;
 signingOut=true;
 try{
  // A disconnected push provider must not prevent a user from signing out.
  const owner=user?.id;
  let timer;
  try{
   await Promise.race([detachBrowserPush(owner),new Promise(resolve=>{timer=setTimeout(resolve,2500)})]);
  }catch{console.warn('Não foi possível confirmar a desativação do push.')}finally{clearTimeout(timer)}
  if(user?.id!==owner||window.__ssSignedOut)return;
  const {error}=await sb.auth.signOut({scope:'local'});
  if(error)throw error;
  returnToLogin();
 }catch{signingOut=false;toast('Não foi possível sair. Verifique sua conexão e tente novamente.')}
}
// A suspended document can miss an account event. Check the SDK's current
// session before exposing a live draft, including restores from Back/Forward.
const sessionGate=$('resumeSessionGate'),retrySession=$('resumeSessionRetry');
const authStorageKey='sb-'+new URL(SUPA_URL).hostname.split('.')[0]+'-auth-token';
let resumeGeneration=0,checkingResume=false;
function resumeOwner(){return recovery?.owner||user?.id}
function shieldTab(){
 if(!resumeOwner()||window.__ssSignedOut)return;
 resumeGeneration++;
 checkingResume=false;
 document.documentElement.setAttribute('data-session-check','');
 sessionGate.hidden=false;
 $('resumeSessionMessage').textContent=resetText('Conferindo sua sessão…','Checking your session…','Comprobando tu sesión…');
 retrySession.hidden=true;
}
function uncoverTab(){
 resumeGeneration++;
 checkingResume=false;
 document.documentElement.removeAttribute('data-session-check');
 sessionGate.hidden=true;
}
async function verifyTab(){
 const owner=resumeOwner();
 if(!owner||window.__ssSignedOut||document.hidden||sessionGate.hidden||checkingResume)return;
 const generation=resumeGeneration;
 checkingResume=true;
 retrySession.hidden=true;
 let timer;
 try{
  const result=await Promise.race([sb.auth.getSession(),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(new Error('session timeout')),8000);
  })]);
  if(generation!==resumeGeneration||window.__ssSignedOut)return;
  if(result.error||!result.data)throw new Error('session unavailable');
  const current=result.data.session?.user?.id;
  if(!current||current!==owner||owner!==resumeOwner()){
   if(recovery)clearPasswordForm();
   if(!current){returnToLogin();return}
   clearAccountUI();location.replace(location.pathname);return;
  }
  if(!recovery&&result.data.session.user.factors?.some(f=>f.status==='verified')){
   const level=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
   const latest=await sb.auth.getSession();
   if(generation!==resumeGeneration||window.__ssSignedOut)return;
   if(level.error||latest.error)throw Error('session');
   if(level.data?.currentLevel!=='aal2'||latest.data?.session?.user?.id!==owner||
      latest.data.session.access_token!==result.data.session.access_token){
    // Discard the private page before the login challenge is shown again.
    clearAccountUI();location.replace(location.pathname);return;
   }
  }
  uncoverTab();
 }catch{
  if(generation!==resumeGeneration||window.__ssSignedOut)return;
  $('resumeSessionMessage').textContent=resetText('Não foi possível conferir sua sessão. Verifique a conexão.',
   'Could not check your session. Check your connection.','No se pudo comprobar tu sesión. Revisa la conexión.');
  retrySession.textContent=resetText('Tentar novamente','Try again','Volver a intentar');
  retrySession.hidden=false;
 }finally{
  clearTimeout(timer);
  if(generation===resumeGeneration)checkingResume=false;
 }
}
retrySession.addEventListener('click',verifyTab);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)shieldTab();
 else void verifyTab();
});
window.addEventListener('pagehide',e=>{if(e.persisted)shieldTab()});
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 if(sessionGate.hidden)shieldTab();
 void verifyTab();
});
window.addEventListener('storage',e=>{
 if((e.key!==null&&e.key!==authStorageKey)||!resumeOwner()||window.__ssSignedOut)return;
 shieldTab();void verifyTab();
});
window.addEventListener('online',verifyTab);

async function openPushSettingsPanel(){
 const owner=user?.id;
 if(!owner){openAuth();return}
 await go('settings');
 if(owner!==user?.id||page!=='settings')return;
 const prefs=$('notificationPreferencesForm');
 if(!prefs)return;
 prefs.tabIndex=-1;
 prefs.focus({preventScroll:true});
 prefs.scrollIntoView({block:'center',behavior:'instant'});
}

document.addEventListener('click',e=>{
 const trigger=e.target?.closest?.('[data-open-push-settings]');
 if(!trigger)return;
 e.preventDefault();e.stopImmediatePropagation();
 openPushSettingsPanel().catch(()=>toast('Não foi possível abrir o painel. Recarregue a página e tente novamente.'));
},true);

/* SwapStay notification popover: header bell never navigates away. */
let swapstayNoticePopoverOpen=false;
function closeSwapstayNoticePopover(){
 const panel=$('swapstayNoticePopover');
 swapstayNoticePopoverOpen=false;
 document.querySelectorAll('header [data-page="notifications"], .social-top-actions [data-page="notifications"]').forEach(trigger=>trigger.setAttribute('aria-expanded','false'));
 if(!panel)return;
 panel.classList.add('is-closing');
 panel.setAttribute('aria-hidden','true');
 panel._closeTimer=window.setTimeout(()=>{if(panel.isConnected)panel.remove()},190);
}

document.addEventListener('click',e=>{
 const bell=e.target?.closest?.('header [data-page="notifications"], .social-top-actions [data-page="notifications"]');
 if(bell){e.preventDefault();e.stopImmediatePropagation();openSwapstayNoticePopover(bell);return}
 if(swapstayNoticePopoverOpen&&!e.target?.closest?.('#swapstayNoticePopover'))closeSwapstayNoticePopover();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSwapstayNoticePopover()});

document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const busy=!!(b.dataset.notificationOpenchat||b.dataset.notificationExchanges||b.dataset.notificationRentals||b.dataset.follow||b.dataset.msgrequestaccept||b.dataset.msgrequestdecline||b.dataset.chatmain||b.dataset.chatrequesttab||b.dataset.postdelete||b.dataset.postmenu||b.dataset.profilepostmenu||b.dataset.profiledelete||b.dataset.profilestorydelete||b.dataset.storymenu||b.dataset.storyedit||b.dataset.storydeleteconfirm||b.dataset.storydelete||b.id==='verifyotp'||b.id==='signout'||b.dataset.listing||b.dataset.resort||b.dataset.saveListing||b.dataset.interestRent||b.dataset.interestExchange||b.dataset.rent||b.dataset.confirmexchange||b.dataset.weekstatus||b.dataset.contact||b.dataset.createstory||b.dataset.story||b.dataset.publishquick||b.dataset.like||b.dataset.postsave||b.dataset.postreport||b.dataset.follow||b.dataset.messageuser||b.dataset.respond||b.dataset.rentalrespond||b.dataset.cancelexchange||b.dataset.openchat||b.dataset.readnotice||b.hasAttribute('data-readall')||b.hasAttribute('data-enablepush')||b.hasAttribute('data-disablepush')||b.dataset.verification||b.dataset.reload||b.dataset.findmatches);const oldButtonText=b.textContent;if(busy){b.disabled=true;b.setAttribute('aria-busy','true')}try{
if(b.hasAttribute('data-mobile-more-page')){const targetPage=b.dataset.page;closeModal();if(targetPage)await go(targetPage);return}if(b.hasAttribute('data-mobile-more')){openMobileNavigationMenu();return}if(b.id==='accountbtn'){openAuth();return}if(b.id==='closeauth'){closeAuth();return}if(b.hasAttribute('data-authopen')){openAuth('Entre ou crie sua conta para participar da comunidade.');return}if(b.hasAttribute('data-newpost')){if(!user){openAuth('Entre ou crie uma conta para publicar.');return}if(page==='community'&&$('quickpost')){$('quickpost').scrollIntoView({block:'center',behavior:'smooth'});$('quickpost').focus();return}await openPostComposerModal();return}if(b.dataset.page){
 if(b.dataset.page==='explore'&&window.__swapstayScreens?.useExploreBack?.())return;
 await go(b.dataset.page);return
}
if(b.dataset.authmode){setAuthMode(b.dataset.authmode);return}
if(b.dataset.oauth){await oauth(b.dataset.oauth);return}
if(b.id==='forgot'){await forgot();return}

if(b.id==='sendotp'){await sendOtp();return}
if(b.id==='verifyotp'){await verifyOtp();return}
if(b.id==='signout'){await signOut();return}
if(b.dataset.homesearch){searchText=$('homesearch').value.trim();filterType='Todos';await track('search');await go('explore');return}
if(b.dataset.filter){filterType=b.dataset.filter;await go('explore');return}
if(b.dataset.listing||b.dataset.resort)window.__swapstayScreens?.rememberExploreCard?.(b);
if(b.dataset.listing){selectedListing=b.dataset.listing;await go('details');return}if(b.dataset.publicprofile){await publicProfileModal(b.dataset.publicprofile);return}if(b.dataset.hostProperty){await hostPropertyDetails(b.dataset.hostProperty);return}if(b.dataset.resort){selectedResortId=b.dataset.resort;await go('resort');return}if(b.dataset.saveListing){await toggleSavedListing(b.dataset.saveListing);return}
if(b.dataset.interestRent){await sendListingInterest(b.dataset.interestRent,'rent');return}if(b.dataset.interestExchange){await sendListingInterest(b.dataset.interestExchange,'exchange');return}if(b.dataset.rent){await rentListing(b.dataset.rent);return}
if(b.dataset.exchange){await exchangeModal(b.dataset.exchange);return}
if(b.dataset.confirmexchange){await sendExchange(b.dataset.confirmexchange,$('offeredweek')?.value,$('exchangemsg')?.value);return}
if(b.dataset.addownership!==undefined){ownershipModal();return}
if(b.dataset.addresort!==undefined){resortModal();return}
if(b.dataset.addweek){weekModal(b.dataset.addweek);return}
if(b.dataset.publishweek){publishModal(b.dataset.publishweek);return}
if(b.dataset.editmatchprefs){await editExchangePreferences(b.dataset.editmatchprefs);return}
if(b.dataset.findmatches){await findExchangeMatches(b.dataset.findmatches);return}
if(b.dataset.mapDestination){searchText=b.dataset.mapDestination;await go('explore');return}
if(b.dataset.weekstatus){
 const context=accountContext(),w=weeks.find(x=>x.id===b.dataset.weekstatus);
 if(!context.owner||!w||!['available','reserved'].includes(w.status)||w.status!==b.dataset.status)return;
 const next=w.status==='available'?'reserved':'available';
 try{
  await callApi('set_week_status',{week_id:w.id,status:next},context.owner);
  if(!context.here()||!b.isConnected)return;
  toast('Status da semana atualizado.');await go('weeks');
 }catch(error){if(context.here()&&b.isConnected)throw error}
 return;
}
if(b.dataset.contact){await openChat(b.dataset.contact);return}

if(b.dataset.communityPrompt){const input=$('quickpost');if(!user){openAuth('Entre ou crie uma conta para compartilhar sua experiência.');return}if(input){input.value=b.dataset.communityPrompt+' ';input.focus();input.setSelectionRange(input.value.length,input.value.length)}return}
if(b.hasAttribute('data-authopen')){openAuth('Crie sua conta para participar da comunidade.');return}
if(b.dataset.feedfilter){document.querySelectorAll('[data-feedfilter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});window.__swapstayFilterFeed?.();return}
if(b.dataset.authrequired){openAuth('Entre ou crie uma conta para interagir com a comunidade.');return}
if(b.hasAttribute('data-newstory')){await newStoryModal();return}
if(b.dataset.createstory){await createStory();return}
if(b.dataset.story){await openStory(b.dataset.story);return}
if(b.hasAttribute('data-storynext')){storyAdvance(1);return}if(b.hasAttribute('data-storyprev')){storyAdvance(-1);return}if(b.hasAttribute('data-storyclose')){closeStoryViewer();return}if(b.dataset.storymenu){storyOptionsModal(b.dataset.storymenu);return}if(b.dataset.storyedit){await editStoryModal(b.dataset.storyedit);return}if(b.dataset.storydeleteconfirm){const st=storyQueue.find(x=>x.id===b.dataset.storydeleteconfirm);if(st){storyIndex=storyQueue.findIndex(x=>x.id===st.id);confirmDeleteStory()}return}if(b.dataset.storydelete){confirmDeleteStory();return}if(b.dataset.profiledelete){await deleteOwnPostModal(b.dataset.profiledelete);return}if(b.dataset.profilepostmenu){await postOptionsModal(b.dataset.profilepostmenu);return}if(b.dataset.postmenu){await postOptionsModal(b.dataset.postmenu);return}if(b.dataset.profilestorydelete){await deleteOwnStory(b.dataset.profilestorydelete);return}
if(b.dataset.mediaNav){movePostMedia(b.dataset.post,b.dataset.mediaNav);return}
if(b.dataset.publishquick){return}
if(b.dataset.saveinterests!==undefined){await saveFeedPreferences();return}if(b.dataset.like){await likePost(b.dataset.like,b.dataset.liked==='true');return}
if(b.dataset.comment){commentModal(b.dataset.comment);return}if(b.dataset.postsave){await savePost(b.dataset.postsave,b.dataset.saved==='true');return}if(b.dataset.postreport){reportPostModal(b.dataset.postreport);return}if(b.dataset.postedit){await editPostModal(b.dataset.postedit);return}if(b.dataset.postdelete){deletePostModal(b.dataset.postdelete);return}if(b.dataset.sharepost){await sharePost(b.dataset.sharepost);return}
if(b.dataset.follow){await followUser(b.dataset.follow,b.dataset.following==='true');return}
if(b.dataset.messageuser){await openChat(b.dataset.messageuser);return}
if(b.dataset.reviewopen){reviewModal(b.dataset.reviewListing,b.dataset.reviewUser,b.dataset.reviewType);return}
if(b.dataset.completeexchange){await confirmExchangeCompletion(b.dataset.completeexchange);return}
if(b.dataset.completerental){await confirmRentalCompletion(b.dataset.completerental);return}
if(b.dataset.respond){await respondExchange(b.dataset.request,b.dataset.respond,b.dataset.requester);return}
if(b.dataset.rentalrespond){await respondRental(b.dataset.booking,b.dataset.rentalrespond);return}
if(b.dataset.cancelrental){await cancelRental(b.dataset.cancelrental);return}
if(b.dataset.cancelexchange){await cancelExchange(b.dataset.cancelexchange);return}
if(b.dataset.openchat){activeChat=b.dataset.openchat;await go('chatroom');return}if(b.dataset.chatmain){chatTab=b.dataset.chatmain;await chats();return}if(b.dataset.chatrequesttab){requestTab=b.dataset.chatrequesttab;chatTab='requests';await chats();return}if(b.dataset.msgrequestaccept){await respondExchange(b.dataset.msgrequestaccept,'accepted',b.dataset.requester);return}if(b.dataset.msgrequestdecline){await respondExchange(b.dataset.msgrequestdecline,'rejected',b.dataset.requester);return}
if(b.dataset.notificationOpenchat){
 // chatroom marks the selected conversation only after loading it for this member.
 activeChat=b.dataset.notificationOpenchat;await go('chatroom');return;
}if(b.dataset.notificationExchanges){await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).eq('type','exchange_request').is('read_at',null);const c=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);if(!c.error)unreadNotificationCount=c.count||0;chatTab='requests';requestTab='received';drawNav();await go('chat');return}if(b.dataset.notificationRentals){await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).eq('type','rental_request').is('read_at',null);const c=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);if(!c.error)unreadNotificationCount=c.count||0;drawNav();await go('trips');return}if(b.dataset.readnotice){await markRead(b.dataset.readnotice);return}
if(b.hasAttribute("data-install-app")){openInstallGuide();return}if(b.hasAttribute("data-run-install")){await runInstallPrompt();return}if(b.hasAttribute('data-enablepush')){await enablePushNotifications();return}if(b.hasAttribute('data-disablepush')){await disablePushNotifications();return}if(b.hasAttribute('data-readall')){const owner=user?.id;if(!owner)return;const r=await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',owner).is('read_at',null);if(owner!==user?.id)return;if(r.error)throw r.error;unreadNotificationCount=0;drawNav();if(page==='notifications')await renderNotifications();return}
if(b.dataset.profilepost){await openPostDetail(b.dataset.profilepost);return}
if(b.hasAttribute('data-editprofile')){editProfile();return}
if(b.dataset.verification){await verification();return}
if(b.hasAttribute('data-reload')){await go(page);return}
if(b.hasAttribute('data-close')){closeModal();return}
}catch(ex){err(ex)}finally{if(busy){b.disabled=false;b.removeAttribute('aria-busy');finishLoading()}}});
document.addEventListener('click',e=>{const x=e.target.closest('[data-backdrop]');if(x&&e.target===x)closeModal()});
$('authform').addEventListener('submit',authSubmit);
$('recoverywrap').addEventListener('submit',e=>{e.preventDefault();void savePassword()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeStoryViewer();closeModal();closeAuth()}if(e.target.id==='homesearch'&&e.key==='Enter'){searchText=e.target.value.trim();go('explore')}});
window.addEventListener('online',()=>toast('Conexão restabelecida. Seus dados serão atualizados.'));
window.addEventListener('offline',()=>toast('Você está offline. Clubs e histórico salvo continuam disponíveis para consulta.'));
sb.auth.onAuthStateChange((event,session)=>{
 if(event==='SIGNED_OUT'){
  if(recovery?.leaving){recovery.localEnded=true;return}
  if(recovery)clearPasswordForm();
  returnToLogin();return;
 }
 if(recovery){
  if(recovery.owner&&session?.user?.id&&session.user.id!==recovery.owner){exitChangedRecovery();return}
  if(event==='PASSWORD_RECOVERY'&&session?.user?.id&&!recovery.owner)recovery.confirm(session.user.id);
  return;
 }
 // A recovery in a different tab must not open a password form here.
 if(event==='PASSWORD_RECOVERY'&&session?.user?.id!==user?.id){
  clearAccountUI();location.replace(location.pathname);return;
 }
 if(['SIGNED_IN','TOKEN_REFRESHED','USER_UPDATED'].includes(event)&&user?.id&&
    session?.user?.id===user.id&&session.user.factors?.some(f=>f.status==='verified')){
  shieldTab();setTimeout(verifyTab,0);
 }
 if(event==='SIGNED_IN'&&session){
 if(awaitingLinkDismissal){
  if(session.user?.id===rejectedPreviousUser)return;
  awaitingLinkDismissal=false;authCallbackMessage='';
 }
 // A refocus notification for the same account must not rebuild the current page.
 if(window.__ssSignedOut||session.user?.id===user?.id)return;
 const changed=session.user?.id!==user?.id;
 if(changed&&user?.id){
  // Never keep the other account's DOM, cached state or conversations on screen.
  clearAccountUI();
  location.replace(location.pathname);return;
 }
 boot().then(()=>{if(changed&&session.user?.id===user?.id)window.dispatchEvent(new Event('ss-login'))}).catch(err)
}});
wireLocationFields($('authform'));setAuthMode('login');
function readAuthReturn(){
 const hash=new URLSearchParams(location.hash.slice(1)),query=new URLSearchParams(location.search);
 const failed=[hash,query].some(params=>['error','error_description','error_code'].some(key=>params.has(key)));
 if(failed||recoveryLanding)appLanguage=preferredLanguage();
 if(failed){
  authCallbackMessage=invalidLinkMessage();
  history.replaceState({},document.title,location.pathname);
 }else if(!recoveryLanding&&hash.get('type')==='signup'){
  toast('E-mail confirmado! Carregando sua conta...');
 }
}
function invalidLinkMessage(){
 return resetText('O link expirou ou não pôde ser validado. Para criar uma nova senha, digite seu e-mail e toque em “Esqueci minha senha?”.',
  'This link expired or could not be verified. Enter your email and select “Forgot password?” to request another link.',
  'El enlace caducó o no se pudo verificar. Escribe tu correo y pulsa “Olvidé mi contraseña” para solicitar otro.');
}
let rejectedPreviousUser;
function showRejectedLink(){
 // A rejected callback must not start loading an earlier account in the background.
 awaitingLinkDismissal=true;
 $('brandIntro')?.remove();
 $('app').classList.add('hidden');
 setAuthMode('login');
 openAuth(authCallbackMessage);
 $('authemail').focus();
}
async function startSession(){
 readAuthReturn();
 const task=recovery;
 const result=await sb.auth.getSession();
 if(window.__ssSignedOut||task!==recovery)return;
 if(task){
  // The SDK can finish reading its session before it dispatches PASSWORD_RECOVERY.
  // Never use an older, still-valid session as evidence for a rejected link.
  const id=result.data?.session?.user?.id;
  let timer;
  const confirmed=id&&!result.error&&!authCallbackMessage&&await Promise.race([
   task.verified,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),2000)})
  ]);
  clearTimeout(timer);
  if(task!==recovery)return;
  history.replaceState({},document.title,location.pathname);
  if(confirmed&&confirmed===id){
   task.owner=id;bindTabToAccount(id);
   showPasswordForm();return;
  }
  recovery=null;
  authCallbackMessage=invalidLinkMessage();
 }
 if(authCallbackMessage){rejectedPreviousUser=result.data?.session?.user?.id;showRejectedLink();return}
 await boot();
 const sharedPost=new URLSearchParams(location.search).get('post');
 if(sharedPost&&!window.__ssSignedOut){await go('community');setTimeout(()=>openPostDetail(sharedPost),180)}
}
startSession().catch(error=>{
 if(!recovery){err(error);return}
 history.replaceState({},document.title,location.pathname);
 clearPasswordForm();
 authCallbackMessage=invalidLinkMessage();
 showRejectedLink();
});

const aiLaunch=document.createElement('button');aiLaunch.id='swapAiLauncher';aiLaunch.type='button';
const lumaImageFallback='assets/luma/luma-main.webp?v=20261228';
const lumaImageSrc=(location.hostname==='localhost'||location.hostname==='127.0.0.1')?lumaImageFallback:resortImageProxyUrl(location.origin+'/assets/luma/luma-main.webp?v=20261228',88,150,60);
aiLaunch.innerHTML='<img src="'+esc(lumaImageSrc)+'" data-fallback-src="'+lumaImageFallback+'" onerror="if(this.dataset.fallbackSrc){this.onerror=null;this.src=this.dataset.fallbackSrc}" width="88" height="150" loading="eager" decoding="async" fetchpriority="low" alt="Luma"><span></span>';document.body.appendChild(aiLaunch);
aiLaunch.setAttribute('aria-label','Abrir conversa com a Luma');
aiLaunch.setAttribute('title','Conversar com a Luma');
aiLaunch.setAttribute('aria-expanded','false');aiLaunch.setAttribute('aria-haspopup','dialog');

/* LUMA COMPACT LAUNCHER — rosto circular com mensagem contextual no hover */
const lumaCompactLauncherCss=document.createElement('style');
lumaCompactLauncherCss.id='swapstay-luma-compact-launcher-v1';
lumaCompactLauncherCss.textContent=`
#swapAiLauncher{position:fixed!important;right:22px!important;bottom:24px!important;z-index:190!important;width:58px!important;height:58px!important;min-width:58px!important;min-height:58px!important;padding:3px!important;display:grid!important;place-items:center!important;gap:0!important;border:2px solid #ffffff!important;border-radius:50%!important;background:#10264a!important;box-shadow:0 8px 26px #07173545,0 0 0 1px #ffffff70!important;overflow:visible!important;cursor:pointer!important;touch-action:manipulation!important;transition:transform .18s ease,box-shadow .18s ease!important}
#swapAiLauncher>img{display:block!important;position:absolute!important;inset:0!important;min-width:0!important;min-height:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:50%!important;object-fit:cover!important;object-position:center 20%!important;padding:0!important;background:#17345f!important}
#swapAiLauncher>span{display:none!important}
#swapAiLauncher:after{content:attr(data-tooltip);position:absolute;right:calc(100% + 12px);top:50%;transform:translate(5px,-50%);width:max-content;max-width:min(280px,calc(100vw - 112px));white-space:normal;text-align:left;line-height:1.4;font-size:12px;font-weight:700;color:#fff;background:#10264a;padding:11px 14px;border:1px solid #ffffff25;border-radius:13px;box-shadow:0 10px 28px #07173535;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .18s ease,transform .18s ease,visibility .18s ease}
#swapAiLauncher:before{content:"";position:absolute;right:calc(100% + 6px);top:50%;width:9px;height:9px;background:#10264a;border-right:1px solid #ffffff25;border-top:1px solid #ffffff25;transform:translateY(-50%) rotate(45deg);opacity:0;visibility:hidden;transition:opacity .18s ease}
#swapAiLauncher:hover,#swapAiLauncher:focus-visible{transform:scale(1.045)!important;box-shadow:0 10px 30px #07173555,0 0 0 4px #7189df45!important}
#swapAiLauncher:hover:after,#swapAiLauncher:focus-visible:after{opacity:1;visibility:visible;transform:translate(0,-50%)}
#swapAiLauncher:hover:before,#swapAiLauncher:focus-visible:before{opacity:1;visibility:visible}
@media(max-width:760px){#swapAiLauncher{bottom:calc(var(--ss-mobile-nav,68px) + 8px)!important;width:52px!important;height:52px!important;min-width:52px!important;min-height:52px!important;padding:2px!important}#swapAiLauncher:after,#swapAiLauncher:before{display:none!important}}
@media(prefers-reduced-motion:reduce){#swapAiLauncher,#swapAiLauncher:after,#swapAiLauncher:before{transition:none!important}}
`;
document.head.appendChild(lumaCompactLauncherCss);

/* Luma launcher: drag-and-drop com posição persistida por dispositivo. */
(()=>{
 const launcher=aiLaunch;
 let startX=0,startY=0,originX=0,originY=0,dragging=false,moved=false,pointerId=null;
 const storageKey='swapstay:luma-launcher-position:v1';
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const apply=(left,top,persist=false)=>{
  const maxX=Math.max(0,window.innerWidth-launcher.offsetWidth);
  const maxY=Math.max(0,window.innerHeight-launcher.offsetHeight);
  const x=clamp(left,0,maxX),y=clamp(top,0,maxY);
  launcher.style.setProperty('left',x+'px','important');launcher.style.setProperty('top',y+'px','important');
  launcher.style.setProperty('right','auto','important');launcher.style.setProperty('bottom','auto','important');
  if(persist)try{localStorage.setItem(storageKey,JSON.stringify({x,y}))}catch(_){}
 };
 const restore=()=>{
  let saved=null;try{saved=JSON.parse(localStorage.getItem(storageKey)||'null')}catch(_){}
  if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y))apply(saved.x,saved.y);
 };
 requestAnimationFrame(restore);
 launcher.style.touchAction='none';
 launcher.style.cursor='grab';
 launcher.setAttribute('aria-label','Abrir conversa com a Luma. Arraste para mudar de posição.');
 let dragFrame=0,pendingX=0,pendingY=0,lastX=0,lastY=0;
 launcher.addEventListener('pointerdown',event=>{
  if(event.button!==undefined&&event.button!==0)return;
  const rect=launcher.getBoundingClientRect();
  startX=event.clientX;startY=event.clientY;originX=rect.left;originY=rect.top;
  pendingX=lastX=originX;pendingY=lastY=originY;
  dragging=true;moved=false;pointerId=event.pointerId;
  try{launcher.setPointerCapture(pointerId)}catch(_){}
 });
 launcher.addEventListener('pointermove',event=>{
  if(!dragging||event.pointerId!==pointerId)return;
  const dx=event.clientX-startX,dy=event.clientY-startY;
  if(!moved&&Math.hypot(dx,dy)<3)return;
  moved=true;launcher.style.cursor='grabbing';
  pendingX=lastX=originX+dx;pendingY=lastY=originY+dy;
  if(!dragFrame)dragFrame=requestAnimationFrame(()=>{
   dragFrame=0;
   if(dragging)apply(pendingX,pendingY,false);
  });
 });
 const finish=event=>{
  if(!dragging||event.pointerId!==pointerId)return;
  dragging=false;pointerId=null;launcher.style.cursor='grab';
  if(dragFrame){cancelAnimationFrame(dragFrame);dragFrame=0}
  if(moved){apply(lastX,lastY,true);event.preventDefault?.();launcher.dataset.dragged='1';requestAnimationFrame(()=>{delete launcher.dataset.dragged})}
 };
 launcher.addEventListener('pointerup',finish);
 launcher.addEventListener('pointercancel',finish);
 launcher.addEventListener('click',event=>{
  if(launcher.dataset.dragged==='1'){event.preventDefault();event.stopImmediatePropagation();delete launcher.dataset.dragged}
 });
 window.addEventListener('resize',()=>{
  const rect=launcher.getBoundingClientRect();
  if(launcher.style.left)apply(rect.left,rect.top);
 });
 launcher.addEventListener('keydown',event=>{
  const step=event.shiftKey?24:8;
  const moves={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
  if(!moves[event.key])return;
  event.preventDefault();
  const rect=launcher.getBoundingClientRect(),[dx,dy]=moves[event.key];
  apply(rect.left+dx,rect.top+dy);
 });
})();

let lumaModulePromise=null,lumaStylesPromise=null,lumaOpening=false;
function ensureLumaStyles(){
 if(!lumaStylesPromise)lumaStylesPromise=new Promise((resolve,reject)=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='/luma.20261227.css?v=20261230';link.dataset.swapstayLumaStyles='true';
  link.onload=()=>resolve();link.onerror=()=>{lumaStylesPromise=null;link.remove();console.warn('Estilos da Luma indisponíveis; usando estilos internos.');resolve()};
  document.head.appendChild(link);
 });
 return lumaStylesPromise;
}
async function ensureLuma(){
 if(!lumaModulePromise)lumaModulePromise=(async()=>{
  await ensureLumaStyles();
  const module=await import('/luma.js?v=20270102-global-v43');
  return module.initLuma({sb,toast,getUser:()=>user,getLanguage:()=>appLanguage});
 })().catch(error=>{lumaModulePromise=null;throw error});
 return lumaModulePromise;
}
window.__swapstayEnsureLuma=ensureLuma;
aiLaunch.addEventListener('click',async event=>{
 event.preventDefault();
 if(lumaOpening)return;
 lumaOpening=true;
 try{
  const owner=user?.id;
  const luma=await ensureLuma();
  if(owner===user?.id&&!window.__ssSignedOut)await luma.launch();
 }catch(error){
  console.error('Falha ao carregar o módulo da Luma:',error);
  toast('Não foi possível carregar a Luma. Tente novamente.');
 }finally{lumaOpening=false}
});
})();
