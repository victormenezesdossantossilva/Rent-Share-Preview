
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
 const dictionary=await loadTranslations();
 if(!dictionary){appLanguage='pt';document.documentElement.lang='pt-BR';return}
 const escapeRegExp=value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const reverse=Object.create(null);
 const preferred=Object.entries(dictionary[appLanguage]||{});
 const otherLanguage=appLanguage==='en'?'es':'en';
 const others=appLanguage==='pt'?[...Object.entries(dictionary.en||{}),...Object.entries(dictionary.es||{})]:Object.entries(dictionary[otherLanguage]||{});
 for(const [key,value] of [...preferred,...others])if(value&&!reverse[value])reverse[value]=key;
 const reverseEntries=Object.entries(reverse).sort((a,b)=>b[0].length-a[0].length);
 const sourceEntries=Object.entries(dictionary[appLanguage]||{}).sort((a,b)=>b[0].length-a[0].length);
 const replacePhrase=(input,from,to)=>{
  if(!from||from===to)return input;
  if(/^\\s|\\s$/u.test(from))return input.replace(new RegExp(escapeRegExp(from),'giu'),to);
  const pattern=new RegExp('(^|[^\\p{L}\\p{N}])('+escapeRegExp(from)+')(?=$|[^\\p{L}\\p{N}])','giu');
  return input.replace(pattern,(match,prefix)=>prefix+to);
 };
 const translateValue=raw=>{
  if(!raw||appLanguage==='pt'&& !/[A-Za-z]/.test(raw))return raw;
  let canonical=String(raw);
  for(const [localized,key] of reverseEntries)canonical=replacePhrase(canonical,localized,key);
  let result=canonical;
  for(const [key,value] of sourceEntries)result=replacePhrase(result,key,value);
  return result;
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
  if(el.closest('[data-no-translate]'))return;
  for(const attr of ['placeholder','aria-label','title','alt']){
   if(el.hasAttribute(attr)){const raw=el.getAttribute(attr),next=translateValue(raw);if(next!==raw)el.setAttribute(attr,next)}
  }
  if(el.matches('input[type="button"],input[type="submit"],input[type="reset"]')&&el.hasAttribute('value')){
   const raw=el.getAttribute('value'),next=translateValue(raw);if(next!==raw)el.setAttribute('value',next);
  }
  if(el.tagName==='OPTION'){const next=translateValue(el.textContent);if(next!==el.textContent)el.textContent=next}
 });
 if(root===document.body){const pageTitle=translateValue(document.title);if(pageTitle!==document.title)document.title=pageTitle;
 const description=document.querySelector('meta[name="description"]');
 if(description){const next=translateValue(description.content);if(next!==description.content)description.content=next}}
 document.querySelectorAll('[data-language]').forEach(button=>button.classList.toggle('active',button.dataset.language===appLanguage));
}
function initLanguage(){
 let lang='pt';try{lang=localStorage.getItem('swapstay-language')||'pt'}catch(e){}
 // O idioma padrão da interface já é português. Evite percorrer todo o DOM e
 // executar centenas de substituições regex no primeiro carregamento.
 appLanguage=['pt','en','es'].includes(lang)?lang:'pt';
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
const navs=[['home','home','Início'],['traveler','plane','Central do viajante'],['dashboard','layout-dashboard','Painel'],['profile','user-round','Meu perfil'],['clubs','users-round','Club'],['community','message-circle','Feed'],['socialsearch','search','Pesquisar'],['explore','compass','Explorar destinos'],['stays','briefcase-business','Serviços de Viagem'],['saved','heart','Salvos'],['weeks','calendar-days','Semanas'],['trips','luggage','Minhas viagens'],['chat','messages-square','Chat'],['notifications','bell','Avisos'],['help','circle-help','Ajuda e Luma'],['executive','chart-no-axes-combined','Painel Executivo']];
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function money(n){const locale=appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR';return Number(n||0).toLocaleString(locale,{style:'currency',currency:'BRL',maximumFractionDigits:0})}
function date(s){if(!s)return translations[appLanguage]?.['Data a combinar']||'Data a combinar';let d=new Date(s+'T12:00:00');const locale=appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR';return isNaN(d)?esc(s):d.toLocaleDateString(locale,{day:'2-digit',month:'short'})}
function toast(s){$('toast').textContent=s;$('toast').classList.remove('hidden');clearTimeout(window._toast);window._toast=setTimeout(()=>$('toast').classList.add('hidden'),6000)}
let loadingTasks=0;
function startLoading(title,detail){loadingTasks++}
function updateLoading(title,detail,percent){}
function finishLoading(){loadingTasks=Math.max(0,loadingTasks-1)}
async function uploadFileWithProgress(bucket,path,file){const ownTask=loadingTasks===0;if(ownTask)startLoading('Enviando arquivo…','Preparando transferência');try{const session=await sb.auth.getSession();const token=session.data.session?.access_token;if(!token)return {data:null,error:new Error('Sua sessão expirou. Entre novamente para enviar arquivos.')};return await new Promise(resolve=>{const xhr=new XMLHttpRequest(),url=SUPA_URL+'/storage/v1/object/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/');xhr.open('POST',url,true);xhr.setRequestHeader('apikey',SUPA_KEY);xhr.setRequestHeader('Authorization','Bearer '+token);xhr.setRequestHeader('Content-Type',file.type||'application/octet-stream');xhr.setRequestHeader('x-upsert','false');xhr.timeout=120000;xhr.upload.onprogress=e=>{if(e.lengthComputable)updateLoading('Enviando '+file.name,'Transferindo arquivo…',e.loaded/e.total*100)};xhr.onload=()=>{let body={};try{body=JSON.parse(xhr.responseText||'{}')}catch{}if(xhr.status>=200&&xhr.status<300){updateLoading('Arquivo enviado','Salvando publicação…',100);resolve({data:{path},error:null})}else resolve({data:null,error:new Error(body.message||body.error||'Falha no upload ('+xhr.status+'). Verifique as permissões do armazenamento.')})};xhr.onerror=()=>resolve({data:null,error:new Error('Falha de conexão durante o upload. Confira sua internet e tente novamente.')});xhr.ontimeout=()=>resolve({data:null,error:new Error('O upload demorou demais. Tente um arquivo menor.')});xhr.send(file)})}finally{if(ownTask)finishLoading()}}
function err(e){
 console.error(e);
 const raw=String(e&&e.message?e.message:e||'');
 const known=[
  ['cpf_registration_required','Cadastre seu CPF com segurança para continuar.'],
  ['identity_verification_required','Cadastre seu CPF com segurança para publicar ofertas.'],
  ['host_role_required','Ative o modo anfitrião no seu perfil para continuar.'],
  ['host_has_active_marketplace_items','Resolva suas ofertas e solicitações antes de desativar o modo anfitrião.'],
  ['week_already_listed','Esta semana já possui uma oferta ativa.'],
  ['week_not_available','Esta semana não está disponível no momento.'],
  ['week_already_booked','Esta semana já recebeu uma solicitação de reserva.'],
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
  void go('profile').then(()=>$('trustStart')?.click()).catch(navError=>console.error('CPF navigation',navError));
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
EventTarget.prototype.addEventListener=function(type,listener,options){if(type==='submit'&&this instanceof HTMLFormElement&&this.id!=='authform'&&this.id!=='sendform'&&typeof listener==='function'){const form=this;const wrapped=async function(event){if(form.dataset.busySubmit==='1'){event.preventDefault();return}form.dataset.busySubmit='1';const button=form.querySelector('button[type="submit"],button:not([type])');const previous=button?.textContent;if(button){button.disabled=true;button.textContent='Processando…'}startLoading('Salvando informações…');try{return await listener.call(this,event)}finally{if(button){button.disabled=false;button.textContent=previous||'Enviar'}delete form.dataset.busySubmit;finishLoading()}};return nativeAddEventListener.call(this,type,wrapped,options)}return nativeAddEventListener.call(this,type,listener,options)}
function head(t,s,extra){return '<div class="head"><div><h1>'+t+'</h1><div class="muted small">'+(s||'')+'</div></div>'+(extra||'')+'</div>'}
function navIcon(name){const p={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',plane:'<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>', 'layout-dashboard':'<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="10" width="8" height="11" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/>', 'user-round':'<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>', 'users-round':'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>', 'message-circle':'<path d="M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 21l2.1-5.3A8.5 8.5 0 1 1 21 11.5Z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>', 'briefcase-business':'<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',heart:'<path d="M20.8 8.7c0 5.5-8.8 11.3-8.8 11.3S3.2 14.2 3.2 8.7A4.7 4.7 0 0 1 12 6.2a4.7 4.7 0 0 1 8.8 2.5Z"/>','calendar-days':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"/>',luggage:'<rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2M8 21v-3M16 21v-3M8 11v6M16 11v6"/>','messages-square':'<path d="M21 15a3 3 0 0 1-3 3H8l-5 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z"/><path d="M8 9h8M8 13h5"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',star:'<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>','circle-help':'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.2 1.2-1.9 1.4-1.9 3M12 17h.01"/>','chart-no-axes-combined':'<path d="M3 3v18h18M7 14l4-4 4 3 6-7"/><path d="M17 6h4v4"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'};return '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(p[name]||p['circle-help'])+'</svg>'}
function navMarkup(){return navs.filter(n=>n[0]!=='executive'||isLumaAdmin).map(n=>'<button class="navbtn '+(page===n[0]?'active':'')+'" data-page="'+n[0]+'"><span>'+navIcon(n[1])+'</span>'+n[2]+(n[0]==='notifications'&&unreadNotificationCount?'<i class="nav-unread-count">'+(unreadNotificationCount>99?'99+':unreadNotificationCount)+'</i>':'')+(n[0]==='chat'&&unreadMessageCount?'<i class="nav-unread-count">'+(unreadMessageCount>99?'99+':unreadMessageCount)+'</i>':'')+'</button>').join('')}
function drawNav(){ $('side').innerHTML=navMarkup()+'<div class="notice">Conta conectada à plataforma SwapStay. Dados reais aparecem conforme permissões e conteúdo cadastrado.</div>'; const primaryNav=navs.filter(n=>['home','explore','traveler','community'].includes(n[0])); $('bottom').innerHTML=primaryNav.map(n=>'<button type="button" class="'+(page===n[0]?'active':'')+'" data-page="'+n[0]+'" aria-label="'+n[2]+'" '+(page===n[0]?'aria-current="page"':'')+'><b>'+navIcon(n[1])+'</b><span>'+(n[0]==='traveler'?'Planejar':n[2])+'</span></button>').join('')+'<button type="button" class="'+(!primaryNav.some(n=>n[0]===page)?'active':'')+'" data-mobile-more aria-label="Abrir todas as abas do SwapStay" aria-haspopup="dialog" aria-expanded="false"><b>'+navIcon('menu')+'</b><span>Menu</span></button>';const bell=$("headerNoticeCount");if(bell){bell.textContent=unreadNotificationCount>99?'99+':String(unreadNotificationCount);bell.classList.toggle('hidden',!unreadNotificationCount);bell.setAttribute('aria-label',unreadNotificationCount+' notificações não lidas')}const chatBadge=$("headerChatCount");if(chatBadge){chatBadge.textContent=unreadMessageCount>99?'99+':String(unreadMessageCount);chatBadge.classList.toggle('hidden',!unreadMessageCount);chatBadge.setAttribute('aria-label',unreadMessageCount+' mensagens não lidas')} }
let deferredInstallPrompt=null;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstallPrompt=event;const b=document.getElementById('installAppBtn');if(b){b.classList.add('install-ready');b.setAttribute('aria-label','Instalar SwapStay neste dispositivo')}});
window.addEventListener('appinstalled',()=>{deferredInstallPrompt=null;toast('SwapStay instalado com sucesso neste dispositivo!')});
async function openInstallGuide(){await ensureSecondaryStyles();
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),android=/android/i.test(navigator.userAgent),desktop=/windows|macintosh|linux/i.test(navigator.userAgent)&&!ios&&!android;
 const installAction=deferredInstallPrompt?'<button class="btn blue block" data-run-install>Instalar SwapStay agora</button>':'<div class="notice">Se o navegador oferecer <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>, use essa opção.</div>';
 const iosCard='<article class="install-guide-card"><b>iPhone / iPad</b><p>1. Abra no <strong>Safari</strong>.<br>2. Toque em <strong>Compartilhar</strong> (quadrado com seta).<br>3. Escolha <strong>Adicionar à Tela de Início</strong> e confirme.</p></article>';
 const androidCard='<article class="install-guide-card"><b>Android</b><p>1. Abra no Chrome.<br>2. Toque no menu <strong>⋮</strong>.<br>3. Escolha <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</p></article>';
 const desktopCard='<article class="install-guide-card"><b>Computador</b><p>No Chrome ou Edge, use o ícone de instalação na barra de endereço ou o menu do navegador e selecione <strong>Instalar SwapStay</strong>.</p></article>';
 const cards=ios?iosCard:android?androidCard:desktop?desktopCard:iosCard+androidCard+desktopCard;
 modal('Baixe o SwapStay','<p class="muted">Tenha o SwapStay sempre à mão, com abertura rápida e experiência em tela cheia. A instalação é feita pelo navegador.</p>'+installAction+'<div class="install-guide-grid">'+cards+'</div><div class="notice">No iPhone, adicione pelo Safari e depois abra o ícone criado na Tela de Início.</div>');
}
async function runInstallPrompt(){if(!deferredInstallPrompt){openInstallGuide();return}const promptEvent=deferredInstallPrompt;deferredInstallPrompt=null;try{await promptEvent.prompt();const choice=await promptEvent.userChoice;if(choice?.outcome!=='accepted')toast('Você pode instalar o SwapStay depois pelo menu do navegador.')}catch(error){console.warn('PWA install prompt',error);openInstallGuide()}}
function modal(title,body){$('modalroot').innerHTML='<div class="modalback" data-backdrop><section class="modal" role="dialog" aria-modal="true"><div class="modalhead"><h2>'+esc(title)+'</h2><button class="close" data-close aria-label="Fechar">×</button></div><div style="height:1px;background:#e2e9f2;margin:13px 0"></div>'+body+'</section></div>'}
let mobileMenuScrollY=null;
function lockMobileMenuScroll(){if(mobileMenuScrollY!==null)return;mobileMenuScrollY=window.scrollY||window.pageYOffset||0;document.documentElement.classList.add('ss-menu-open');document.body.classList.add('ss-menu-open');document.body.style.position='fixed';document.body.style.top='-'+mobileMenuScrollY+'px';document.body.style.left='0';document.body.style.right='0';document.body.style.width='100%';document.body.style.overflow='hidden'}
function unlockMobileMenuScroll(){if(mobileMenuScrollY===null)return;const y=mobileMenuScrollY;mobileMenuScrollY=null;document.documentElement.classList.remove('ss-menu-open');document.body.classList.remove('ss-menu-open');document.body.style.position='';document.body.style.top='';document.body.style.left='';document.body.style.right='';document.body.style.width='';document.body.style.overflow='';window.scrollTo(0,y)}
function openMobileNavigationMenu(){
 const groups=[{title:'Planejar e viajar',desc:'Organize sua próxima experiência.',ids:['traveler','explore','stays','trips']},{title:'Comunidade',desc:'Conecte-se com outros viajantes.',ids:['clubs','community','socialsearch','chat']},{title:'Minha conta',desc:'Acompanhe seus dados e atividades.',ids:['home','dashboard','profile','saved','weeks','notifications']}];
 const descriptions={traveler:'Serviços e ferramentas para sua viagem',explore:'Descubra destinos e hospedagens',stays:'Serviços, experiências e parceiros',trips:'Acompanhe seus planos e viagens',clubs:'Participe dos clubes de viajantes',community:'Veja histórias e publicações',socialsearch:'Encontre pessoas da comunidade',chat:'Suas conversas e mensagens',home:'Volte para a página inicial',dashboard:'Resumo da sua atividade',profile:'Seus dados e preferências',saved:'Ofertas que você guardou',weeks:'Gerencie suas semanas anunciadas',notifications:'Atualizações e solicitações'};
 const sections=groups.map(group=>{const items=group.ids.map(id=>{const n=navs.find(item=>item[0]===id);if(!n)return '';const unread=id==='notifications'?unreadNotificationCount:id==='chat'?unreadMessageCount:0;const badge=unread?'<i class="ss-mobile-menu-badge">'+(unread>99?'99+':unread)+'</i>':'';return '<button type="button" class="ss-mobile-menu-item '+(page===id?'active':'')+'" data-page="'+id+'" data-mobile-more-page aria-label="Abrir '+esc(n[2])+'" '+(page===id?'aria-current="page"':'')+'><span class="ss-mobile-menu-icon">'+navIcon(n[1])+'</span><span class="ss-mobile-menu-copy"><b>'+esc(n[2])+'</b><small>'+descriptions[id]+'</small></span>'+badge+'<span class="ss-mobile-menu-arrow" aria-hidden="true">›</span></button>'}).join('');return '<section class="ss-mobile-menu-section"><div class="ss-mobile-menu-section-head"><h3>'+group.title+'</h3><p>'+group.desc+'</p></div><div class="ss-mobile-menu-list">'+items+'</div></section>'}).join('');
 lockMobileMenuScroll();modal('Explore o SwapStay','<p class="ss-mobile-menu-intro">Tudo o que você precisa, organizado em um só lugar.</p><div class="ss-mobile-menu-content">'+sections+'</div>');
 const root=$('modalroot');root.querySelector('.modalback')?.classList.add('ss-mobile-menu-backdrop');root.querySelector('.modal')?.classList.add('ss-mobile-menu-modal');const trigger=$('bottom')?.querySelector('[data-mobile-more]');if(trigger)trigger.setAttribute('aria-expanded','true');
}
function closeModal(){$('modalroot').innerHTML='';unlockMobileMenuScroll();const trigger=$('bottom')?.querySelector('[data-mobile-more]');if(trigger)trigger.setAttribute('aria-expanded','false')}
async function callApi(op,body){const s=await sb.auth.getSession();const token=s.data.session&&s.data.session.access_token;if(!token)throw new Error('Sua sessão expirou. Entre novamente.');const r=await fetch(SUPA_URL+'/functions/v1/rent-share-api?op='+encodeURIComponent(op),{method:'POST',headers:{Authorization:'Bearer '+token,apikey:SUPA_KEY,'Content-Type':'application/json'},body:JSON.stringify(body||{})});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.error||'Não foi possível concluir a operação.');return data}
function authMsg(s){const el=$('authmsg');el.textContent=s||'';const success=/conectando|conta criada|senha atualizada|solicitação aceita|link validado|e-mail confirmado|entrando/i.test(s||'');el.className='auth-feedback'+(success?' success':'')}
function authRedirect(){return 'https://rent-share-preview2.pages.dev/'}
function setAuthMode(m){authMode=m;document.querySelectorAll('[data-authmode]').forEach(b=>b.classList.toggle('active',b.dataset.authmode===m));$('namewrap').classList.toggle('hidden',m!=='signup');$('signupHandle').classList.toggle('hidden',m!=='signup');$('signupLocation').classList.toggle('hidden',m!=='signup');$('signupConsents').classList.toggle('hidden',m!=='signup');$('authsubmit').textContent=m==='signup'?'Criar conta':'Entrar';$('authpass').autocomplete=m==='signup'?'new-password':'current-password';$('authusername').required=m==='signup';$('authmsg').textContent=''}
function strongPass(p){return p.length>=10&&/[A-Z]/.test(p)&&/[a-z]/.test(p)&&/[0-9]/.test(p)&&/[^A-Za-z0-9]/.test(p)}
async function authRequest(promise){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('A conexão com o serviço de login demorou mais de 15 segundos. Verifique sua internet e tente novamente.')),15000)})])}finally{clearTimeout(timer)}}
async function authSubmit(e){e.preventDefault();const button=$('authsubmit'),email=$('authemail').value.trim().toLowerCase(),password=$('authpass').value;if(button.disabled)return;if(!email){authMsg('Informe seu e-mail.');$('authemail').focus();return}if(!password){authMsg('Informe sua senha.');$('authpass').focus();return}authMsg('Conectando ao SwapStay…');button.disabled=true;button.textContent='Conectando…';startLoading('Autenticando…','Validando seus dados de acesso');try{if(!window.supabase)throw new Error('O serviço de autenticação não carregou. Atualize a página e tente novamente.');if(authMode==='signup'){if(!$('termsAccepted').checked)throw new Error('Para criar sua conta, é necessário aceitar os Termos de Uso e confirmar que leu a Política de Privacidade.');if(!strongPass(password))throw new Error('Use uma senha com 10+ caracteres, maiúscula, minúscula, número e símbolo.');const signupLocation=$('authform'),signupCity=signupLocation.querySelector('[name=city]')?.value.trim()||'',signupState=signupLocation.querySelector('[name=state]')?.value.trim()||'',signupCountry=signupLocation.querySelector('[name=country]')?.value.trim()||'Brasil';const username=String($('authusername').value||'').trim().replace(/^@/,'').toLowerCase(),fullName=String($('authname')?.value||'').trim()||username;if(!/^[a-z0-9._]{3,30}$/.test(username))throw new Error('Crie um @ com 3 a 30 caracteres: letras, números, ponto ou underline.');const taken=await sb.from('profiles').select('id').ilike('username',username).limit(1);if(taken.error)throw taken.error;if(taken.data?.length)throw new Error('Esse @ já está em uso. Escolha outro.');const r=await authRequest(sb.auth.signUp({email,password,options:{data:{full_name:fullName,username,city:signupCity,state:signupState,country:signupCountry,terms_accepted:true,privacy_acknowledged:true,terms_version:'swapstay-terms-draft-2026-12-26',privacy_version:'swapstay-privacy-draft-2026-12-26',consent_accepted_at:new Date().toISOString(),personalization_consent:$('personalizationConsent').checked,marketing_consent:$('marketingConsent').checked,marketing_channels:$('marketingConsent').checked?['email']:[]}}}));if(r.error){if(r.error.code==='23505'||/profiles_username_(unique_lower|key)|duplicate key/i.test(r.error.message||''))throw new Error('Esse @ acabou de ser escolhido por outra pessoa. Tente outro nome de usuário.');throw r.error;}if(!r.data.session)throw new Error('Sua conta foi criada, mas o projeto ainda exige confirmação por e-mail. A configuração de confirmação precisa ser desativada no Supabase para liberar o acesso imediato.');if(r.data.user){const pr=await sb.from('profiles').update({full_name:fullName,username,city:signupCity,state:signupState,country:signupCountry}).eq('id',r.data.user.id).select('id').maybeSingle();if(pr.error)console.warn('Não foi possível gravar a localização inicial do perfil:',pr.error)}authMsg('Conta criada. Entrando…')}else{const r=await authRequest(sb.auth.signInWithPassword({email,password}));if(r.error){const message=r.error.message?.toLowerCase()||'';if(message.includes('email not confirmed'))throw new Error('Esta conta ainda precisa ser confirmada no Supabase.');if(message.includes('invalid login credentials'))throw new Error('E-mail ou senha incorretos. Confira os dados ou use “Esqueci minha senha”.');throw r.error}}await boot()}catch(e){console.error('Falha no login SwapStay:',e);const message=e?.message||'Falha de autenticação. Tente novamente.';authMsg(/failed to fetch|network|fetch/i.test(message)?'Não foi possível conectar ao servidor de login. Confira sua internet ou tente novamente em instantes.':message)}finally{button.disabled=false;button.textContent=authMode==='signup'?'Criar conta':'Entrar';finishLoading()}}


async function savePassword(){const password=$('newpassword').value;if(!strongPass(password)){authMsg('Use 10+ caracteres, com maiúscula, minúscula, número e símbolo.');return}const b=$('savepassword');b.disabled=true;try{const r=await sb.auth.updateUser({password});if(r.error)throw r.error;$('recoverywrap').classList.add('hidden');authMsg('Senha atualizada. Sua conta está pronta para uso.');await boot()}catch(e){authMsg(e.message||'Não foi possível atualizar a senha.')}finally{b.disabled=false}}
async function forgot(){const email=$('authemail').value.trim().toLowerCase();if(!email){authMsg('Digite seu e-mail no campo acima e depois clique em “Esqueci minha senha”.');$('authemail').focus();return}const b=$('forgot');if(b.disabled)return;b.disabled=true;const old=b.textContent;b.textContent='Solicitando...';authMsg('Solicitando recuperação de senha...');try{const r=await sb.auth.resetPasswordForEmail(email,{redirectTo:authRedirect()});if(r.error)throw r.error;authMsg('Solicitação aceita pelo Supabase. O link de recuperação foi enviado; confira Entrada, Spam e Promoções. Aguarde pelo menos 60 segundos antes de solicitar outro.');b.textContent='E-mail solicitado';let left=60;const timer=setInterval(()=>{left--;if(left<=0){clearInterval(timer);b.disabled=false;b.textContent=old}else b.textContent='Aguarde '+left+'s'},1000)}catch(e){const m=e.message||'Não foi possível solicitar a recuperação.';const n=Number((m.match(/(\\d+)\\s*seconds?/i)||[])[1]||60);if(m.includes('429')||/rate limit|security purposes/i.test(m)){authMsg('O Supabase limitou temporariamente os envios. Aguarde '+n+' segundos e use o último e-mail solicitado.');b.textContent='Aguarde '+n+'s';let left=n;const timer=setInterval(()=>{left--;if(left<=0){clearInterval(timer);b.disabled=false;b.textContent=old}else b.textContent='Aguarde '+left+'s'},1000)}else{authMsg(m);b.disabled=false;b.textContent=old}}}
async function oauth(provider){authMsg('Abrindo login '+provider+'...');try{const r=await sb.auth.signInWithOAuth({provider,options:{redirectTo:location.href.split('#')[0]}});if(r.error)throw r.error}catch(e){authMsg(e.message||'Não foi possível iniciar o login social. Confira a configuração do provedor no Supabase.')}}
async function sendOtp(){const phone=$('phone').value.trim();if(!/^\+\d{10,15}$/.test(phone)){authMsg('Informe o telefone no formato internacional, exemplo +5585999999999.');return}try{const r=await sb.auth.signInWithOtp({phone,options:{channel:$('phonechannel').value}});if(r.error)throw r.error;$('otpwrap').classList.remove('hidden');authMsg('Código solicitado. Confira o SMS/WhatsApp.')}catch(e){authMsg(e.message||'Configure um provedor SMS/WhatsApp no Supabase para enviar códigos.')}}
async function verifyOtp(){const phone=$('phone').value.trim(),token=$('otp').value.trim();if(!token){authMsg('Digite o código recebido.');return}try{const r=await sb.auth.verifyOtp({phone,token,type:'sms'});if(r.error)throw r.error;authMsg('Telefone confirmado. Entrando...');await boot()}catch(e){authMsg(e.message||'Código inválido ou expirado.')}}
let bootPromise=null;

async function onboardingPage(){
 page='onboarding';
 $('main').innerHTML='<section class="onboarding-shell"><div class="onboarding-intro"><span class="home-overline">BEM-VINDO AO SWAPSTAY</span><h1>Vamos preparar seu perfil</h1><p>Seu perfil começa agora. Você pode completar seus dados e cadastrar sua hospedagem depois.</p></div><form id="onboardingForm" class="onboarding-card"><label class="label">Como você vai usar o SwapStay?</label><select class="input" id="onboardRole"><option value="traveler">Viajante</option><option value="host">Anfitrião</option><option value="both">Ambos</option></select><div id="onboardHostFields" class="hidden"><div class="divider"></div><h2>Sua primeira propriedade</h2><label class="label">Tipo</label><select class="input" id="onboardPropertyType"><option value="multiproperty">Multipropriedade / time share</option><option value="room">Quarto</option><option value="house">Casa / apartamento</option><option value="hotel">Hotel / resort</option><option value="inn">Pousada</option></select><label class="label">Nome</label><input class="input" id="onboardPropertyTitle" maxlength="120"><label class="label">Descrição</label><textarea class="input" id="onboardPropertyDescription" maxlength="1500" rows="3" placeholder="Descreva a estrutura, capacidade e diferenciais"></textarea><label class="label">Endereço</label><input class="input" id="onboardAddress" maxlength="240"><div class="formgrid"><div><label class="label">Cidade</label><input class="input" id="onboardCity" maxlength="80"></div><div><label class="label">Estado / região</label><input class="input" id="onboardState" maxlength="80"></div></div><label class="label">País</label><input class="input" id="onboardCountry" value="Brasil" maxlength="80"><label class="label">Vincular a um resort do catálogo (opcional)</label><select class="input" id="onboardResort"><option value="">Não vincular a um resort</option>'+(resorts||[]).filter(r=>r.is_catalog).map(r=>'<option value="'+r.id+'">'+esc(r.name+' · '+[r.city,r.country].filter(Boolean).join(', '))+'</option>').join('')+'</select><div class="formgrid"><div><label class="label">Latitude (opcional)</label><input class="input" id="onboardLat" type="number" step="any" min="-90" max="90"></div><div><label class="label">Longitude (opcional)</label><input class="input" id="onboardLng" type="number" step="any" min="-180" max="180"></div></div><button type="button" class="btn light sm" id="onboardUseLocation">Usar localização deste dispositivo</button><label class="label">Fotos</label><input class="input" id="onboardPhotos" type="file" accept="image/jpeg,image/png,image/webp" multiple><small class="muted">Fotos são opcionais nesta etapa. Você pode adicionar imagens ao publicar sua hospedagem.</small></div><p class="muted small">A verificação de identidade poderá ser solicitada posteriormente, quando necessária para uma operação.</p><div id="onboardError" class="auth-feedback" role="alert"></div><button class="btn blue block" id="onboardSubmit" type="submit">Concluir cadastro</button></form></section>';
 const form=$('onboardingForm'),role=$('onboardRole'),host=$('onboardHostFields');
 role.addEventListener('change',()=>host.classList.toggle('hidden',role.value==='traveler'));

 const locate=$('onboardUseLocation');
 locate?.addEventListener('click',()=>{
  if(!navigator.geolocation){toast('Seu navegador não oferece geolocalização.');return;}
  locate.disabled=true;locate.textContent='Obtendo localização…';
  navigator.geolocation.getCurrentPosition(pos=>{$('onboardLat').value=pos.coords.latitude.toFixed(6);$('onboardLng').value=pos.coords.longitude.toFixed(6);locate.disabled=false;locate.textContent='Localização preenchida';},error=>{toast(error.code===1?'Permita o acesso à localização no navegador.':'Não foi possível obter sua localização.');locate.disabled=false;locate.textContent='Usar localização deste dispositivo';},{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
 });
 const submitOnboarding=async e=>{
  e?.preventDefault?.();
  const b=$('onboardSubmit'),errorBox=$('onboardError');
  const fail=m=>{errorBox.textContent=m;errorBox.classList.remove('success');};
  const status=m=>{errorBox.textContent=m;errorBox.classList.add('success');};
  const wantsHost=role.value!=='traveler';
  if(b.dataset.busy==='1')return;
  const canHost=profile?.cpf_registered===true;
  const propertyReady=wantsHost&&canHost&&['onboardPropertyTitle','onboardAddress','onboardCity'].every(id=>$(id).value.trim());
  const files=[...($('onboardPhotos').files||[])];
  if(files.length>8||files.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)){fail('Envie até 8 imagens JPG, PNG ou WebP de no máximo 8 MB cada.');return;}
  const shouldCreateProperty=propertyReady&&files.length>0;
  const lat=$('onboardLat')?.value.trim(),lng=$('onboardLng')?.value.trim();
  if(wantsHost&&((lat&&!lng)||(!lat&&lng))){fail('Informe latitude e longitude juntas.');return;}
  b.dataset.busy='1';b.disabled=true;b.textContent='Concluindo…';status('Validando sua sessão…');
  const timeout=ms=>new Promise((_,reject)=>setTimeout(()=>reject(new Error('A operação demorou mais que o esperado. Verifique sua conexão e tente novamente.')),ms));
  try{
   const run=async(promise,label)=>{status(label);return await Promise.race([promise,timeout(25000)]);};
   const sessionResult=await run(sb.auth.getSession(),'Conferindo sua conta…');
   if(sessionResult.error)throw sessionResult.error;
   const activeUser=sessionResult.data.session?.user;
   if(!activeUser)throw new Error('Sua sessão expirou. Entre novamente para concluir o cadastro.');
   user=activeUser;
   const hostActivationPending=wantsHost&&!canHost;
   const roles=role.value==='both'?(canHost?['traveler','host']:['traveler']):role.value==='host'?(canHost?['host']:['traveler']):['traveler'];
   if(shouldCreateProperty){
    const urls=[];
    for(let index=0;index<files.length;index++){
     const file=files[index];status('Enviando foto '+(index+1)+' de '+files.length+'…');
     const safe=file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'-').slice(-80);
     const path=user.id+'/host-properties/'+crypto.randomUUID()+'-'+safe;
     const up=await run(sb.storage.from('listing-images').upload(path,file,{cacheControl:'31536000',upsert:false,contentType:file.type}),'Enviando fotos da propriedade…');
     if(up.error)throw up.error;
     urls.push(sb.storage.from('listing-images').getPublicUrl(path).data.publicUrl);
    }
    const prop=await run(sb.from('host_properties').insert({owner_id:user.id,property_type:$('onboardPropertyType').value,title:$('onboardPropertyTitle').value.trim(),description:$('onboardPropertyDescription').value.trim()||null,address:$('onboardAddress').value.trim(),city:$('onboardCity').value.trim(),state:$('onboardState').value.trim()||null,country:$('onboardCountry').value.trim(),latitude:lat?Number(lat):null,longitude:lng?Number(lng):null,resort_id:$('onboardResort')?.value||null,photo_urls:urls,publication_status:'published'}),'Salvando sua propriedade…');
    if(prop.error)throw prop.error;
   }
   const done=await run(sb.rpc('complete_my_onboarding',{p_roles:roles}),'Finalizando seu perfil…');
   if(done.error)throw done.error;
   if(done.data!==true)throw new Error('O banco não confirmou a conclusão do cadastro.');
   profile={...(profile||{}),id:user.id,account_roles:roles,onboarding_completed:true};
   try{
    const fresh=await run(sb.from('profiles').select('id,full_name,username,avatar_url,bio,city,state,country,is_verified,created_at,updated_at').eq('id',user.id).single(),'Abrindo sua página inicial…');
    if(!fresh.error&&fresh.data)profile={...profile,...fresh.data};
   }catch(profileReadError){console.warn('Perfil concluído; leitura complementar pendente:',profileReadError);}
   try{await loadBase();}catch(dataError){console.warn('Cadastro concluído; dados complementares serão carregados depois:',dataError);}
   try{await initNotificationRealtime();}catch(notificationError){console.warn('Notificações serão iniciadas depois:',notificationError);}
   toast(hostActivationPending?'Perfil criado! Para ativar o modo anfitrião, cadastre seu CPF na área de verificação.':shouldCreateProperty?'Cadastro concluído! Sua propriedade foi enviada.':wantsHost?'Perfil de anfitrião criado. Você pode cadastrar a propriedade depois.':'Cadastro concluído! Bem-vindo ao SwapStay.');
   status('Cadastro concluído! Abrindo a página inicial…');
   try{await go('home');}catch(navError){console.error('Falha na navegação pós-cadastro:',navError);page='home';$('main').innerHTML='<section class="card"><h2>Cadastro concluído!</h2><p>Seu perfil foi salvo. Clique abaixo para entrar no SwapStay.</p><button class="btn blue" id="onboardingGoHome" type="button">Ir para a página inicial</button></section>';$('onboardingGoHome')?.addEventListener('click',()=>go('home'));}
  }catch(error){
   console.error('Onboarding SwapStay:',error);
   const code=error?.code||'',message=String(error?.message||''),lower=message.toLowerCase();
   fail(lower.includes('authentication_required')||lower.includes('sessão expirou')?'Sua sessão expirou. Entre novamente para concluir o cadastro.':
    code==='42501'||lower.includes('permission denied')?'O banco bloqueou a gravação dos dados. A equipe técnica precisa revisar as permissões.':
    message.length<220?message:'Não foi possível concluir agora. Tente novamente em instantes.');
  }finally{delete b.dataset.busy;b.disabled=false;b.textContent='Concluir cadastro';}
 };
 wireLocationFields(form);
 form.addEventListener('submit',submitOnboarding);
 $('onboardSubmit').addEventListener('click',e=>{e.preventDefault();submitOnboarding(e);});
}

function boot(){
 initLanguage();
 if(bootPromise)return bootPromise;
 startLoading('Conectando ao SwapStay…','Verificando sua sessão e carregando seus dados');
 bootPromise=(async()=>{
  let ss=null;try{ss=await sb.auth.getSession();if(ss.error)throw ss.error;user=ss.data.session&&ss.data.session.user}catch(sessionError){console.warn('Sessão temporariamente indisponível; abrindo a área pública:',sessionError);user=null}
  isLumaAdmin=false;
  if(!user){
   profile={full_name:'viajante',id:null};
   revealApp();$('accountbtn').classList.remove('hidden');$('signout').classList.add('hidden');
   if(authCallbackMessage){$('auth').classList.remove('hidden');authMsg(authCallbackMessage)}else $('auth').classList.add('hidden');
   const publicResort=new URLSearchParams(location.search).get('openResort');if(publicResort){await loadBase();selectedResortId=publicResort;await go('resort')}else{const catalogLoad=loadBase();await go('home');catalogLoad.then(()=>{if(!user&&page==='home')home().catch(err)}).catch(error=>{console.warn('Catálogo público ainda não disponível; a página inicial permanece acessível:',error)})}return;
  }
  try{const adminCheck=await sb.from('luma_crm_admins').select('user_id').eq('user_id',user.id).maybeSingle();isLumaAdmin=!adminCheck.error&&!!adminCheck.data}catch(adminError){isLumaAdmin=false;console.warn('Admin panel check unavailable:',adminError)}
  const fallbackProfile={id:user.id,full_name:user.user_metadata?.full_name||user.user_metadata?.name||user.email?.split('@')[0]||'Usuário',username:'',avatar_url:null,bio:'',city:'',state:'',country:'BR',is_verified:false};
  try{
   const p=await sb.from('profiles').select('id,full_name,username,avatar_url,bio,city,state,country,is_verified,created_at,updated_at').eq('id',user.id).maybeSingle();
   if(p.error){console.warn('profile load',p.error);profile=fallbackProfile}
   else profile=p.data||null;
   if(!profile){
    const up=await sb.from('profiles').insert({id:user.id,full_name:fallbackProfile.full_name}).select('id,full_name,username,avatar_url,bio,city,state,country,is_verified,created_at,updated_at').maybeSingle();
    if(up.error){console.warn('profile create',up.error);profile=fallbackProfile}else profile=up.data||fallbackProfile;
   }
  }catch(profileError){console.warn('profile fallback',profileError);profile=fallbackProfile}
  try{const flags=await sb.rpc('get_my_profile_flags');if(flags.error)throw flags.error;if(flags.data)profile={...profile,...flags.data};}catch(flagsError){console.warn('Private profile flags unavailable; continuing with safe defaults:',flagsError);profile={...profile,account_roles:profile.account_roles||['traveler'],onboarding_completed:profile.onboarding_completed===true};}
  $('auth').classList.add('hidden');revealApp();$('accountbtn').classList.add('hidden');$('signout').classList.remove('hidden');
  try{await loadBase({deferCatalog:true})}catch(dataError){console.error('loadBase',dataError);toast('Você entrou. Alguns dados ainda não carregaram; tente atualizar a página.')}
  if(profile?.onboarding_completed!==true){try{const quickStart=await sb.rpc('complete_my_onboarding',{p_roles:['traveler']});if(!quickStart.error&&quickStart.data===true){profile={...profile,account_roles:['traveler'],onboarding_completed:true};const refreshed=await sb.from('profiles').select('id,full_name,username,avatar_url,bio,city,state,country,is_verified,created_at,updated_at').eq('id',user.id).maybeSingle();if(!refreshed.error&&refreshed.data)profile={...profile,...refreshed.data}}else console.warn('Onboarding não bloqueia o acesso inicial:',quickStart.error||quickStart.data)}catch(onboardingError){console.warn('Onboarding adiado; app permanece acessível:',onboardingError)}}
  try{await initNotificationRealtime()}catch(notificationError){console.warn('Notificações em tempo real indisponíveis; a navegação continuará:',notificationError)}
  let restorePage='home',restoreProfile=null;const pushChat=new URLSearchParams(location.search).get('openChat'),pushNotifications=new URLSearchParams(location.search).get('openNotifications'),pushListing=new URLSearchParams(location.search).get('openListing');const publicResort=new URLSearchParams(location.search).get('openResort');try{restorePage=sessionStorage.getItem('swapstay-current-page')||'home';restoreProfile=sessionStorage.getItem('swapstay-public-profile');selectedListing=sessionStorage.getItem('swapstay-selected-listing');selectedResortId=sessionStorage.getItem('swapstay-selected-resort');activeChat=sessionStorage.getItem('swapstay-active-chat');searchText=sessionStorage.getItem('swapstay-search-text')||''}catch(e){}
  try{if(publicResort){selectedResortId=publicResort;await go('resort');history.replaceState({},document.title,location.pathname)}else if(pushListing){selectedListing=pushListing;await go('details');history.replaceState({},document.title,location.pathname)}else if(pushChat){activeChat=pushChat;await go('chatroom');history.replaceState({},document.title,location.pathname)}else if(pushNotifications){await go('notifications');history.replaceState({},document.title,location.pathname)}else if(restorePage==='publicprofile'&&restoreProfile)await publicProfileModal(restoreProfile);else if(['home','dashboard','explore','socialsearch','saved','weeks','community','clubs','trips','chat','chatroom','profile','notifications','details','resort','traveler','stays','help','executive'].includes(restorePage))await go(restorePage);else await go('home');window.__swapstayRestoreSnapshot?.()}catch(pageError){console.error('home',pageError);$('main').innerHTML='<section class="card"><h2>Você está conectado!</h2><p>A página inicial não carregou agora. Atualize a página para tentar novamente.</p><button class="primary" onclick="location.reload()">Recarregar</button></section>'}
 })().catch(e=>{
  console.error('boot',e);
  if(user){
   profile=profile||{id:user.id,full_name:user.email||'Usuário',username:'',bio:'',city:'',state:'',country:'BR',is_verified:false};
   $('auth').classList.add('hidden');revealApp();$('accountbtn').classList.add('hidden');$('signout').classList.remove('hidden');
   $('main').innerHTML='<section class="card"><h2>Sua conta está autenticada</h2><p>Ocorreu uma falha ao carregar parte do SwapStay: '+esc(e.message||'erro inesperado')+'</p><button class="primary" onclick="location.reload()">Tentar novamente</button></section>';
  }else{revealApp();$('main').innerHTML='<section class="card" role="alert"><h2>Não foi possível carregar o SwapStay</h2><p class="muted">'+esc(e.message||'Ocorreu uma falha na conexão. Verifique sua internet e tente novamente.')+'</p><button class="btn blue" onclick="location.reload()">Tentar novamente</button></section>';err(e);$('auth').classList.remove('hidden')}
 }).finally(()=>{bootPromise=null;finishLoading()});
 return bootPromise;
}

const brStates=[['AC','Acre'],['AL','Alagoas'],['AP','Amapá'],['AM','Amazonas'],['BA','Bahia'],['CE','Ceará'],['DF','Distrito Federal'],['ES','Espírito Santo'],['GO','Goiás'],['MA','Maranhão'],['MT','Mato Grosso'],['MS','Mato Grosso do Sul'],['MG','Minas Gerais'],['PA','Pará'],['PB','Paraíba'],['PR','Paraná'],['PE','Pernambuco'],['PI','Piauí'],['RJ','Rio de Janeiro'],['RN','Rio Grande do Norte'],['RS','Rio Grande do Sul'],['RO','Rondônia'],['RR','Roraima'],['SC','Santa Catarina'],['SP','São Paulo'],['SE','Sergipe'],['TO','Tocantins']];
const isoCountries='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
const countryNames=(()=>{const dn=new Intl.DisplayNames(['pt-BR'],{type:'region'});return [...new Set(isoCountries.map(c=>dn.of(c)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))})();
const cityCache={};
function attachEmojiPicker(input){
 if(!input||input.dataset.emojiReady)return;input.dataset.emojiReady='1';
 const tools=document.createElement('div');tools.className='emoji-tools';
 const toggle=document.createElement('button');toggle.type='button';toggle.className='emoji-toggle';toggle.textContent='😊';toggle.title='Abrir teclado de emojis';toggle.setAttribute('aria-label','Abrir teclado completo de emojis');
 const panel=document.createElement('div');panel.className='emoji-panel hidden';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Teclado de emojis');
 const search=document.createElement('input');search.type='search';search.className='emoji-search';search.placeholder='Buscar emoji…';search.setAttribute('aria-label','Buscar emoji');
 const tabs=document.createElement('div');tabs.className='emoji-tabs';tabs.setAttribute('role','tablist');
 const grid=document.createElement('div');grid.className='emoji-grid';grid.setAttribute('role','group');grid.setAttribute('aria-label','Emojis disponíveis');
 const suggest=document.createElement('div');suggest.className='emoji-smart-suggestions hidden';suggest.setAttribute('role','group');suggest.setAttribute('aria-label','Sugestões de emojis enquanto digita');
 const categories=[
  ['Recentes','🕘','😀 😃 😄 😁 😆 😅 😂 🤣 🥹 😊 😍 🥰 😎 🤩 🥳 😭 😢 😉 🙌 👏 👍 ❤️ 💕 🔥 ✨ 🎉 🙏 ✈️ 🏖️ 🌴 🍔 ☕ 📍'],
  ['Carinhas','😀 😃 😄 😁 😆 😅 😂 🤣 🥲 🥹 ☺️ 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🤔 🫡 🤐 🤨 😐 😑 😶 🫥 😏 😒 🙄 😬 😮‍💨 🤥 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 🫤 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 🥹 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👻 👽 🤖'],
  ['Pessoas','👋 🤚 🖐️ ✋ 🖖 🫱 🫲 🫳 🫴 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦿 🦵 🦶 👂 🦻 👃 🧠 🫀 🫁 🦷 🦴 👀 👁️ 👅 👄 🫦 👶 🧒 👦 👧 🧑 👨 👩 🧔 👴 👵 👮 🧑‍⚕️ 🧑‍🍳 🧑‍🎓 🧑‍🏫 🧑‍💻 🧑‍🔧 🧑‍🚀 🧑‍🎤 🏃 🚶 💃 🕺 🧘 🏋️ 🤸 🧍'],
  ['Corações','❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 🩷 🩵 🩶 💔 ❤️‍🔥 ❤️‍🩹 💕 💞 💓 💗 💖 💘 💝 💟 ♥️ ❣️ 💌'],
  ['Animais','🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐻‍❄️ 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐒 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🪱 🦋 🐌 🐞 🐜 🪰 🪲 🦟 🦗 🕷️ 🦂 🐢 🐍 🦎 🐙 🦑 🦀 🦞 🦐 🐠 🐟 🐬 🐳 🦈 🐊 🐅 🐆 🦓 🦍 🦧 🐘 🦛 🦏 🐪 🦒 🦘 🦬 🐃 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🐈 🐓 🦃 🦚 🦜 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦦 🦥 🐁 🐀 🐿️ 🦔 🐾'],
  ['Natureza','🌵 🎄 🌲 🌳 🌴 🪵 🌱 🌿 ☘️ 🍀 🎍 🪴 🎋 🍃 🍂 🍁 🍄 🪨 🌾 💐 🌷 🪷 🌹 🥀 🌺 🌸 🌼 🌻 🌞 🌝 🌛 🌜 🌚 🌕 🌖 🌗 🌘 🌑 🌒 🌓 🌔 🌙 🌎 🌍 🌏 🪐 💫 ⭐ 🌟 ✨ ⚡ ☄️ 💥 🔥 🌪️ 🌈 ☀️ 🌤️ ⛅ 🌥️ ☁️ 🌦️ 🌧️ ⛈️ 🌩️ 🌨️ ❄️ ☃️ ⛄ 🌬️ 💨 💧 💦 ☔ 🌊'],
  ['Comidas','🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🫑 🌽 🥕 🫒 🧄 🧅 🥔 🍠 🥐 🥯 🍞 🥖 🥨 🧀 🥚 🍳 🧈 🥞 🧇 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🫓 🥪 🥙 🧆 🌮 🌯 🫔 🥗 🥘 🫕 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🦪 🍤 🍙 🍚 🍘 🍥 🥠 🥮 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 ☕ 🫖 🍵 🧃 🥤 🧋 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🧉'],
  ['Viagem','🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🛹 🛼 🚏 🛣️ 🛤️ 🛢️ ⛽ 🚨 🚥 🚦 🚧 ⚓ 🛟 ⛵ 🚤 🛳️ ⛴️ 🛥️ 🚢 ✈️ 🛩️ 🛫 🛬 🪂 💺 🚁 🚟 🚠 🚡 🛰️ 🚀 🛸 🧳 🗺️ 🧭 🏖️ 🏝️ 🏜️ 🏕️ 🏞️ 🏟️ 🏛️ 🏗️ 🧱 🏘️ 🏚️ 🏠 🏡 🏢 🏣 🏤 🏥 🏦 🏨 🏩 🏪 🏫 🏬 🏭 🏯 🏰 💒 🗼 🗽 ⛪ 🕌 🛕 🕍 ⛩️ 🕋 ⛲ 🌁 🌃 🌆 🌇 🌉 ♨️ 🎠 🎡 🎢 🎪'],
  ['Atividades','⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🪂 🏋️ 🤼 🤸 ⛹️ 🤺 🤾 🏌️ 🏇 🧘 🏄 🏊 🤽 🚣 🧗 🚵 🚴 🏆 🥇 🥈 🥉 🏅 🎖️ 🏵️ 🎗️ 🎫 🎟️ 🎪 🎭 🩰 🎨 🧵 🪡 🧶 🎼 🎤 🎧 🎷 🪗 🎸 🎹 🎺 🎻 🪕 🥁 🎬 🎮 🕹️ 🎯 🎲 ♟️ 🎳'],
  ['Objetos','⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🖲️ 💽 💾 💿 📀 📷 📸 📹 🎥 📽️ 🎞️ 📞 ☎️ 📟 📠 📺 📻 🎙️ 🎚️ 🎛️ 🧭 ⏱️ ⏲️ ⏰ 🕰️ ⌛ ⏳ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🛢️ 💸 💵 💴 💶 💷 💰 💳 🪙 💎 ⚖️ 🧰 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪓 🪚 🔩 ⚙️ 🧱 ⛓️ 🧲 🔫 💣 🧨 🪃 🪝 🧪 🧫 🧬 🔬 🔭 📚 📖 📝 ✏️ 🖊️ 🖋️ 🖌️ 🖍️ 📌 📍 📎 🖇️ 📏 📐 ✂️ 🗃️ 📁 📂 🗂️ 🗑️ 🔒 🔓 🔑 🗝️'],
  ['Símbolos','❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💯 🔥 ✨ ⭐ 🌟 💫 ⚡ ☀️ 🌙 ☮️ ✝️ ☪️ 🕉️ ✡️ 🔯 🕎 ☯️ ☦️ 🛐 ⛎ ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ 🆔 ⚛️ 🉑 ☢️ ☣️ 📴 📳 🈶 🈚 🈸 🈺 🈷️ ✴️ 🆚 💮 🉐 ㊙️ ㊗️ 🈴 🈵 🈹 🈲 🅰️ 🅱️ 🆎 🆑 🅾️ 🆘 ❌ ⭕ 🚫 ⛔ 📛 🚷 🚯 🚳 🚱 🔞 📵 🚭 ❗ ❕ ❓ ❔ ‼️ ⁉️ 💢 ♨️ 💤 💬 🗯️ 💭 🗨️ 🛑 ✅ ☑️ ✔️ ❎ ➕ ➖ ➗ ✖️ ♾️'],
  ['Bandeiras','🏳️ 🏴 🏁 🚩 🏳️‍🌈 🏳️‍⚧️ 🇧🇷 🇵🇹 🇺🇸 🇦🇷 🇨🇱 🇺🇾 🇵🇾 🇨🇴 🇵🇪 🇲🇽 🇪🇸 🇫🇷 🇮🇹 🇩🇪 🇬🇧 🇨🇦 🇯🇵 🇨🇳 🇰🇷 🇦🇺 🇳🇿 🇿🇦 🇦🇪 🇹🇷 🇮🇳 🇹🇭 🇮🇩 🇨🇭 🇳🇱 🇧🇪 🇸🇪 🇳🇴 🇩🇰 🇫🇮 🇬🇷 🇮🇪 🇵🇱 🇺🇦']
 ];
 const names={'amor':'❤️ 🥰 😍 💕','apaixonado':'😍 🥰 ❤️','saudade':'🥹 ❤️ 🫶','feliz':'😊 😄 🥳 ✨','alegria':'😄 😁 🎉','triste':'😢 😭 🥺','obrigado':'🙏 ❤️ 😊','parabens':'🎉 🥳 🎂 👏','aniversario':'🎂 🎉 🎁','viagem':'✈️ 🧳 🌍 🏝️','viajar':'✈️ 🧳 🌍 🏖️','praia':'🏖️ 🌊 ☀️ 🍹','ferias':'🏝️ ☀️ ✈️ 😎','hotel':'🏨 🛎️ 🧳 ✨','resort':'🏨 🏝️ 🌴 🍹','comida':'🍔 🍕 😋 🍰','fome':'🍔 🍕 😋','cafe':'☕ 😋 🤎','festa':'🥳 🎉 🎊 🥂','dinheiro':'💰 💸 🤑','fogo':'🔥 💯 ✨','top':'🔥 👏 💯','lindo':'😍 ✨ ❤️','perfeito':'😍 ✨ 👏','bomdia':'☀️ 😊 🌅','boatarde':'☀️ 😊','boanoite':'🌙 😴 ✨','parceria':'🤝 💙 ✨','familia':'❤️ 🥰','amigo':'🤝 ❤️ 😎','risada':'😂 🤣 😆','kkk':'😂 🤣 😆','sim':'✅ 👍 🙌','nao':'❌ 👎','local':'📍 🗺️','mapa':'📍 🗺️','natureza':'🌳 🏞️ 🌿 🌎','musica':'🎵 🎶 🎧 🎤','dinheiro':'💰 💸 🤑'};
 const close=()=>{panel.classList.add('hidden');suggest.classList.add('hidden');toggle.setAttribute('aria-expanded','false')};
 const insert=(emoji,replaceWord=false)=>{const end=input.selectionStart??input.value.length;let start=input.selectionEnd??end;if(replaceWord){const before=input.value.slice(0,end),m=before.match(/[\p{L}]{2,}$/u);if(m)start=end-m[0].length}if(typeof input.setRangeText==='function')input.setRangeText(emoji,start,end,'end');else input.value+=emoji;input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));refreshSuggestions()};
 function renderGrid(list){grid.replaceChildren();list.forEach(emoji=>{const b=document.createElement('button');b.type='button';b.textContent=emoji;b.title=emoji;b.setAttribute('aria-label','Inserir '+emoji);b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('click',()=>insert(emoji));grid.appendChild(b)});if(!list.length){const empty=document.createElement('div');empty.className='emoji-empty';empty.textContent='Nenhum emoji encontrado';grid.appendChild(empty)}}
 let activeCategory=0;
 function renderTabs(){tabs.replaceChildren();categories.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=c[1];b.title=c[0];b.setAttribute('aria-label',c[0]);b.setAttribute('role','tab');b.setAttribute('aria-selected',String(i===activeCategory));b.addEventListener('click',()=>{activeCategory=i;search.value='';renderTabs();renderGrid(categories[i][2].split(' '))});tabs.appendChild(b)})}
 function searchEmoji(q){const term=q.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();if(!term)return categories[activeCategory][2].split(' ');const direct=Object.entries(names).filter(([k])=>k.includes(term)||term.includes(k)).flatMap(([,v])=>v.split(' '));const category=categories.find(c=>c[0].toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(term));const list=category?category[2].split(' '):direct;return [...new Set(list)]}
 const refreshSuggestions=()=>{const before=input.value.slice(0,input.selectionStart??input.value.length),m=before.match(/([\p{L}]{2,})$/u);if(!m){suggest.classList.add('hidden');suggest.replaceChildren();return}const word=m[1].toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g,'');const found=Object.entries(names).find(([k])=>k.startsWith(word)||word.startsWith(k));if(!found){suggest.classList.add('hidden');suggest.replaceChildren();return}suggest.replaceChildren();const label=document.createElement('span');label.textContent='Sugestões para “'+m[1]+'”';suggest.appendChild(label);found[1].split(' ').forEach(emoji=>{const b=document.createElement('button');b.type='button';b.textContent=emoji;b.setAttribute('aria-label','Inserir '+emoji);b.addEventListener('pointerdown',e=>e.preventDefault());b.addEventListener('click',()=>insert(emoji,true));suggest.appendChild(b)});suggest.classList.remove('hidden')};
 search.addEventListener('input',()=>renderGrid(searchEmoji(search.value)));
 toggle.addEventListener('click',()=>{const open=panel.classList.contains('hidden');panel.classList.toggle('hidden');suggest.classList.add('hidden');toggle.setAttribute('aria-expanded',String(open));if(open){search.value='';activeCategory=0;renderTabs();renderGrid(categories[0][2].split(' '));search.focus()}});
 renderTabs();renderGrid(categories[0][2].split(' '));
 panel.append(search,tabs,grid);tools.append(toggle,panel,suggest);input.insertAdjacentElement('afterend',tools);
 input.setAttribute('enterkeyhint',input.tagName==='TEXTAREA'?'enter':'send');
 input.addEventListener('input',refreshSuggestions);input.addEventListener('keyup',refreshSuggestions);input.addEventListener('click',refreshSuggestions);
 input.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='ArrowDown'&&!suggest.classList.contains('hidden')){const first=suggest.querySelector('button');if(first){e.preventDefault();first.focus()}}});
 document.addEventListener('pointerdown',e=>{if(!tools.contains(e.target))close()});
}
function attachPhotonAutocomplete(input,opts={}){
 if(!input||input.dataset.locationAutocomplete)return;input.dataset.locationAutocomplete='1';input.removeAttribute('list');
 const wrap=document.createElement('div');wrap.className='photon-wrap';input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
 const panel=document.createElement('div');panel.className='photon-suggestions hidden';panel.setAttribute('role','listbox');wrap.appendChild(panel);
 let timer,controller,seq=0;
 const close=()=>{panel.classList.add('hidden');panel.replaceChildren()};
 const norm=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const show=(msg)=>{panel.replaceChildren();const x=document.createElement('div');x.className='photon-status';x.textContent=msg;panel.append(x);panel.classList.remove('hidden')};
 const render=items=>{panel.replaceChildren();if(!items.length){show('Nenhuma opção encontrada. Refine a busca.');return}items.forEach(x=>{const btn=document.createElement('button');btn.type='button';btn.className='photon-option';btn.setAttribute('role','option');const t=document.createElement('strong'),d=document.createElement('small');t.textContent=x.value;d.textContent=x.detail||'';btn.append(t,d);btn.addEventListener('pointerdown',e=>e.preventDefault());btn.addEventListener('click',()=>{input.value=x.value;input.dispatchEvent(new Event('change',{bubbles:true}));x.select?.();close()});panel.append(btn)});panel.classList.remove('hidden')};
 input.addEventListener('input',()=>{clearTimeout(timer);controller?.abort();const q=input.value.trim();if(q.length<2){close();return}timer=setTimeout(async()=>{const id=++seq;controller=new AbortController();show('Buscando opções…');try{let items=[];
  if(opts.kind==='state'&&(!opts.countryInput?.value||norm(opts.countryInput.value).includes('brasil')||norm(opts.countryInput.value).includes('brazil')))items=brStates.filter(x=>norm(x[0]).includes(norm(q))||norm(x[1]).includes(norm(q))).slice(0,12).map(x=>({value:x[0],detail:x[1]}));
  else if(opts.kind==='country'){const dn=new Intl.DisplayNames([appLanguage==='en'?'en':appLanguage==='es'?'es':'pt-BR'],{type:'region'});items=isoCountries.map(c=>dn.of(c)).filter(x=>norm(x).includes(norm(q))).slice(0,12).map(value=>({value}))}
  else if(opts.kind==='city'&&(!opts.countryInput?.value||norm(opts.countryInput.value).includes('brasil')||norm(opts.countryInput.value).includes('brazil'))){const rawState=(opts.stateInput?.value||'').trim();const stateMatch=brStates.find(x=>norm(x[0])===norm(rawState)||norm(x[1])===norm(rawState));const uf=stateMatch?.[0]||(rawState.length===2?rawState.toUpperCase():'');let rows;if(uf){const res=await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/'+encodeURIComponent(uf)+'/municipios',{signal:controller.signal});if(!res.ok)throw Error('IBGE');rows=await res.json()}else{if(!window.__swapstayMunicipalitiesPromise)window.__swapstayMunicipalitiesPromise=fetch('https://servicodados.ibge.gov.br/api/v1/localidades/municipios?orderBy=nome').then(r=>{if(!r.ok)throw Error('IBGE');return r.json()}).catch(e=>{window.__swapstayMunicipalitiesPromise=null;throw e});rows=await window.__swapstayMunicipalitiesPromise;}items=rows.filter(x=>norm(x.nome).includes(norm(q))).slice(0,12).map(x=>({value:x.nome,detail:uf||'Brasil',select:()=>{if(opts.countryInput)opts.countryInput.value='Brasil';if(opts.stateInput&&!uf){const ufName=x.microrregiao?.mesorregiao?.UF;if(ufName)opts.stateInput.value=ufName.sigla}}}))}
  else {const url='https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&limit=25&lang=pt';const res=await fetch(url,{signal:controller.signal});if(!res.ok)throw Error('Photon');const data=await res.json(),seen=new Set();for(const f of data.features||[]){const p=f.properties||{};let value='',detail='';if(opts.kind==='city'){if(!['city','town','village','municipality','locality'].includes(String(p.type||'').toLowerCase()))continue;value=p.city||p.name||'';detail=[p.state,p.country].filter(Boolean).join(' · ')}else if(opts.kind==='state'){value=p.state||'';detail=p.country||''}else{value=p.country||''}const k=norm(value);if(!k||seen.has(k))continue;seen.add(k);items.push({value,detail});if(items.length===12)break}}
  if(id===seq)render(items)
 }catch(e){if(e.name!=='AbortError'&&id===seq)show('Não foi possível consultar agora. Tente novamente.')}},250)});
 input.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='ArrowDown'){const x=panel.querySelector('button');if(x){e.preventDefault();x.focus()}}});
 input.addEventListener('blur',()=>setTimeout(()=>{if(!wrap.contains(document.activeElement))close()},160));
 document.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))close()});
}
async function lookupCep(cep){
 const digits=String(cep||'').replace(/\D/g,'');if(digits.length!==8)throw Error('Digite os 8 números do CEP.');
 const lookups=[
  async()=>{const r=await fetch('https://viacep.com.br/ws/'+digits+'/json/');if(!r.ok)throw Error('ViaCEP indisponível');const d=await r.json();if(d.erro)throw Error('CEP não encontrado');return {street:d.logradouro||'',city:d.localidade||'',state:d.uf||'',country:'Brasil'}},
  async()=>{const r=await fetch('https://brasilapi.com.br/api/cep/v2/'+digits);if(!r.ok)throw Error('BrasilAPI indisponível');const d=await r.json();return {street:d.street||'',city:d.city||'',state:d.state||'',country:'Brasil'}}
 ];let err;for(const fn of lookups){try{const d=await fn();if(d.city&&d.state)return d}catch(e){err=e}}throw err||Error('CEP não encontrado.');
}
function wireCepField(form,city,state,country,address){
 if(!form)return;let cep=form.querySelector('[name="cep"],[name="postal_code"],[name="zip"],#onboardCep');
 if(!cep&&(address||city)){const anchor=address||city;const label=document.createElement('label');label.className='label';label.textContent='CEP';cep=document.createElement('input');cep.className='input';cep.id='swapAutoCep';cep.inputMode='numeric';cep.autocomplete='postal-code';cep.maxLength=9;cep.placeholder='00000-000';anchor.parentNode.insertBefore(label,anchor);label.after(cep)}
 if(!cep||cep.dataset.cepReady)return;cep.dataset.cepReady='1';cep.inputMode='numeric';cep.autocomplete='postal-code';cep.maxLength=9;let busy=false;
 cep.addEventListener('input',()=>{const d=cep.value.replace(/\D/g,'').slice(0,8);cep.value=d.length>5?d.slice(0,5)+'-'+d.slice(5):d;if(d.length!==8||busy)return;busy=true;cep.setAttribute('aria-busy','true');lookupCep(d).then(x=>{if(address&&x.street)address.value=x.street;if(city)city.value=x.city;if(state)state.value=x.state;if(country)country.value=x.country;[address,city,state,country].filter(Boolean).forEach(el=>el.dispatchEvent(new Event('change',{bubbles:true}))) }).catch(e=>toast(e.message||'Não foi possível consultar o CEP.')).finally(()=>{busy=false;cep.removeAttribute('aria-busy')})});
}
function wireLocationFields(form){
 if(!form)return;const city=form.querySelector('[name="city"],#onboardCity'),state=form.querySelector('[name="state"],#onboardState'),country=form.querySelector('[name="country"],#onboardCountry'),address=form.querySelector('[name="address"],#onboardAddress');
 if(city){city.removeAttribute('list');attachPhotonAutocomplete(city,{kind:'city',stateInput:state,countryInput:country})}
 if(state){state.removeAttribute('list');attachPhotonAutocomplete(state,{kind:'state'})}
 if(country){country.removeAttribute('list');attachPhotonAutocomplete(country,{kind:'country'})}
 wireCepField(form,city,state,country,address);
}

async function loadBase(options={}){
 const catalogCacheKey='swapstay:public-resort-catalog:v2';let hasCatalogCache=false;
 try{const cached=JSON.parse(localStorage.getItem(catalogCacheKey)||'null');if(Array.isArray(cached?.rows)&&cached.rows.length&&Date.now()-Number(cached.savedAt||0)<7*86400000){resorts=cached.rows;hasCatalogCache=true}}catch(cacheError){}
 const refreshPublicCatalog=async()=>{const result=await sb.from('resorts').select('id,name,city,state,country,description,cover_url,created_at,model,operational_status,website_url,source_url,is_catalog,address,amenities,differentiators,gallery_urls,rating,review_count,rating_source,details_verified_at,latitude,longitude').order('name');if(result.error)throw new Error('Falha ao carregar resorts: '+result.error.message);resorts=result.data||[];const cacheRows=resorts;const saveCatalogCache=()=>{if(cacheRows!==resorts)return;try{localStorage.setItem(catalogCacheKey,JSON.stringify({savedAt:Date.now(),rows:cacheRows}))}catch(storageError){}};const scheduleAfterLoad=()=>setTimeout(()=>{if('requestIdleCallback'in window)requestIdleCallback(saveCatalogCache,{timeout:15000});else setTimeout(saveCatalogCache,5000)},5000);if(document.readyState==='complete')scheduleAfterLoad();else window.addEventListener('load',scheduleAfterLoad,{once:true});return resorts};
 if(hasCatalogCache){refreshPublicCatalog().then(()=>{if(page==='home')home().catch(error=>console.warn('Atualização da página inicial adiada:',error));else if(page==='explore')explore().catch(error=>console.warn('Atualização da exploração adiada:',error));else if(page==='resort')resortDetails().catch(error=>console.warn('Atualização do empreendimento adiada:',error))}).catch(error=>console.warn('Catálogo público em cache mantido temporariamente:',error))}else if(options.deferCatalog&&!new URLSearchParams(location.search).get('openResort')){refreshPublicCatalog().then(()=>{if(page==='home')home().catch(error=>console.warn('Atualização da página inicial adiada:',error));else if(page==='explore')explore().catch(error=>console.warn('Atualização da exploração adiada:',error));else if(page==='resort')resortDetails().catch(error=>console.warn('Atualização do empreendimento adiada:',error))}).catch(error=>{console.warn('Catálogo indisponível; o restante do SwapStay continuará acessível:',error);resorts=[]})}else{try{await refreshPublicCatalog()}catch(error){console.warn('Catálogo indisponível; o restante do SwapStay continuará acessível:',error);resorts=[]}}
 weeks=[];market=[];notifications=[];savedListingIds=[];if(user){const settled=await Promise.allSettled([sb.from('weeks').select('id,ownership_id,start_date,end_date,status,ownerships(id,resort_id,resorts(id,name,city,state,cover_url))').order('start_date'),sb.rpc('marketplace_listings'),sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(100),sb.from('saved_listings').select('listing_id').eq('user_id',user.id)]);const [w,m,n,s]=settled.map((x,i)=>x.status==='fulfilled'?x.value:(console.warn('Módulo inicial indisponível:', ['semanas','marketplace','notificações','favoritos'][i],x.reason),{data:[],error:x.reason}));for(const [label,result] of [['semanas',w],['marketplace',m],['notificações',n],['favoritos',s]])if(result.error)console.warn('Carregamento parcial:',label,result.error);weeks=w.data||[];market=(m.data||[]).filter(l=>l.owner_id!==user.id);notifications=n.data||[];savedListingIds=(s.data||[]).map(x=>x.listing_id)}}async function refreshMarket(){const r=await sb.rpc('marketplace_listings');if(r.error)throw r.error;market=(r.data||[]).filter(l=>!user||l.owner_id!==user.id)}async function toggleSavedListing(id){const exists=savedListingIds.includes(id);const r=exists?await sb.from('saved_listings').delete().eq('user_id',user.id).eq('listing_id',id):await sb.from('saved_listings').insert({user_id:user.id,listing_id:id});if(r.error)throw r.error;savedListingIds=exists?savedListingIds.filter(x=>x!==id):[...savedListingIds,id];toast(exists?'Oferta removida dos salvos.':'Oferta salva.');if(page==='saved')await savedPage();else if(page==='explore')await explore();else if(page==='home')await home();else if(page==='details')await details()}async function savedPage(){await refreshMarket();const list=market.filter(l=>savedListingIds.includes(l.listing_id));$('main').innerHTML=head('Ofertas salvas','Suas estadias favoritas ficam guardadas na sua conta.')+'<div class="grid">'+(list.map(listingCard).join('')||'<div class="card empty">Você ainda não salvou ofertas. Explore o catálogo e toque em ♡ Salvar.</div>')+'</div>'}
async function track(type,destination,resortId,metadata={}){if(!user)return;try{await sb.from('user_events').insert({user_id:user.id,event_type:type,destination:destination||null,resort_id:resortId||null,metadata:{source:'mobile_web',...metadata}})}catch(e){console.warn('Falha ao registrar atividade:',e)}}
async function saveFeedPreferences(){if(!user)return;const split=id=>($(id)?.value||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,30);const preferences={destinations:split('feedprefdest'),interests:split('feedprefinterest'),resorts:split('feedprefresort')};const r=await sb.from('user_preferences').upsert({user_id:user.id,preferences,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(r.error)throw r.error;await track('feed_preferences_updated');toast('Preferências salvas. Seu feed será recalculado.');await go('community')}






async function go(p){if(!user&&!['home','explore','community','clubs','resort','stays','help','socialsearch'].includes(p)){openAuth('Entre ou crie uma conta para acessar esta área.');return}if(p==='executive'&&!isLumaAdmin){toast('Acesso restrito à administração.');return}if(p!=='home')await ensureSecondaryStyles();if(p!=='chat'&&requestChannel){sb.removeChannel(requestChannel);requestChannel=null}if(p!=='chatroom'&&chatChannel){sb.removeChannel(chatChannel);chatChannel=null}page=p;try{sessionStorage.setItem('swapstay-current-page',p);if(p!=='publicprofile')sessionStorage.removeItem('swapstay-public-profile');if(p==='details'&&selectedListing)sessionStorage.setItem('swapstay-selected-listing',selectedListing);if(p==='resort'&&selectedResortId)sessionStorage.setItem('swapstay-selected-resort',selectedResortId);if(p==='chatroom'&&activeChat)sessionStorage.setItem('swapstay-active-chat',activeChat);if(searchText)sessionStorage.setItem('swapstay-search-text',searchText)}catch(e){}/* Navegação sem bloqueio visual: mantém a tela atual até a próxima estar pronta. */page=p;drawNav();try{if(p==='home')await home();else if(p==='clubs'){await clubsDirectoryPage();}else if(p==='dashboard')await customerDashboard();else if(p==='explore')await explore();else if(p==='stays')await staysPage();else if(p==='traveler')await travelerCenterPage();else if(p==='socialsearch')await socialSearch();else if(p==='saved')await savedPage();else if(p==='weeks')await renderWeeks();else if(p==='community')await community();else if(p==='trips')await trips();else if(p==='chat')await chats();else if(p==='chatroom')await chatroom();else if(p==='profile')await profilePage();else if(p==='notifications')await renderNotifications();else if(p==='details')await details();else if(p==='resort')await resortDetails();else if(p==='help')helpCenterPage();else if(p==='executive')await executivePage();}catch(e){$('main').innerHTML='<div class="card"><b>Não foi possível carregar esta tela.</b><p class="muted">'+esc(e.message||'Erro inesperado')+'</p><button class="btn blue" data-reload>Recarregar</button></div>';console.error(e)}window.scrollTo({top:0,behavior:'smooth'})}




function listingCard(l){
 const img=l.cover_url||'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=640&q=75';
 const saved=savedListingIds.includes(l.listing_id);
 const kind=l.listing_type==='exchange'?'Troca':'Aluguel';
 return '<article class="card listing market-card"><button class="market-card-photo" data-listing="'+l.listing_id+'" aria-label="Ver oferta de '+esc(l.title||l.resort_name)+'"><img loading="lazy" src="'+esc(img)+'" alt="Foto de '+esc(l.resort_name||l.title)+'"><span class="market-kind '+(l.listing_type==='exchange'?'exchange':'')+'">'+kind+'</span></button><div class="content"><h3>'+esc(l.title||l.resort_name)+'</h3>'+(l.resort_id?'<button class="market-resort-link" data-resort="'+l.resort_id+'">⌖ '+esc(l.resort_name||'Conhecer resort')+' · Ver informações →</button>':'<div class="market-location">⌖ '+esc([l.city,l.state].filter(Boolean).join(', ')||'Localização a confirmar')+'</div>')+'<div class="market-date">▦ '+date(l.start_date)+' – '+date(l.end_date)+'</div><p class="muted small">'+esc(l.description||'Consulte os detalhes desta oportunidade.')+'</p><div class="market-card-bottom"><div><small>'+(l.listing_type==='rental'?'Valor anunciado':'Modalidade')+'</small><strong>'+(l.listing_type==='rental'?money(l.price):'Proposta de troca')+'</strong></div><button class="btn light sm" data-save-listing="'+l.listing_id+'" aria-label="'+(saved?'Remover dos salvos':'Salvar oferta')+'">'+(saved?'♥ Salvo':'♡ Salvar')+'</button></div>'+(l.listing_type==='exchange'?'<p class="muted small">Confirme as regras e a elegibilidade de troca do empreendimento antes de enviar sua proposta.</p><button class="btn blue block market-exchange-cta" data-interest-exchange="'+l.listing_id+'">⇄ Quero trocar</button>':'<button class="btn green block" data-rent="'+l.listing_id+'">⌂ Quero locar</button><button class="btn light block" data-listing="'+l.listing_id+'">Ver oportunidade <span>→</span></button>')+'</div></article>'
}

function resortResponsiveImageUrl(url){const original=String(url||'');try{const parsed=new URL(original,location.href);if(parsed.hostname==='cf.bstatic.com'&&/\/max1024x768\//.test(parsed.pathname))return original.replace('/max1024x768/','/max500x375/');if(parsed.hostname==='dynamic-media-cdn.tripadvisor.com'&&parsed.searchParams.get('w')==='900'){const proxy=new URL('https://wsrv.nl/');proxy.searchParams.set('url',parsed.hostname+parsed.pathname);proxy.searchParams.set('w','480');proxy.searchParams.set('h','320');proxy.searchParams.set('output','webp');proxy.searchParams.set('q','75');return proxy.href}}catch(e){}return original}
function resortResponsiveImageAttrs(url){const original=String(url||'');try{const parsed=new URL(original,location.href);if(parsed.hostname==='cf.bstatic.com'&&/\/max1024x768\//.test(parsed.pathname)){const small=original.replace('/max1024x768/','/max500x375/'),tiny=original.replace('/max1024x768/','/max300x225/');return 'srcset="'+esc(tiny)+' 300w, '+esc(small)+' 500w" sizes="(max-width:760px) 46vw, 341px" data-fallback-src="'+esc(original)+'" onerror="if(this.dataset.fallbackSrc){this.onerror=null;this.src=this.dataset.fallbackSrc}"'}if(parsed.hostname==='dynamic-media-cdn.tripadvisor.com'&&parsed.searchParams.get('w')==='900'){return 'sizes="(max-width:760px) 46vw, 341px" data-fallback-src="'+esc(original)+'" onerror="if(this.dataset.fallbackSrc){this.onerror=null;this.src=this.dataset.fallbackSrc}"'}}catch(e){}return ''}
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
async function home(){
 if(user){try{await refreshMarket()}catch(error){console.warn('Marketplace indisponível ao montar a página inicial; mantendo dados já carregados:',error)}}

 let needsPushOptIn=false,showClubsWelcome=!user,personalizedResorts=[],personalizedClubs=[];
 if(user){
  const [pushResult,joinedResult]=await Promise.allSettled([
   sb.from('push_subscriptions').select('id',{count:'exact',head:true}).eq('user_id',user.id),
   sb.from('swapstay_club_members').select('club_id').eq('user_id',user.id).limit(1)
  ]);
  if(pushResult.status==='fulfilled'&&!pushResult.value.error)needsPushOptIn=!(pushResult.value.count||0);else console.warn('Status de push indisponível:',pushResult.status==='rejected'?pushResult.reason:pushResult.value.error);
  if(joinedResult.status==='fulfilled'&&!joinedResult.value.error)showClubsWelcome=!(joinedResult.value.data||[]).length;else{showClubsWelcome=true;console.warn('Visibilidade de boas-vindas dos Clubs em modo seguro:',joinedResult.status==='rejected'?joinedResult.reason:joinedResult.value.error)}
  try{
   const consent=await sb.from('luma_personalization_consents').select('consented,revoked_at').eq('user_id',user.id).maybeSingle();
   if(consent.data?.consented===true&&!consent.data?.revoked_at){
    const pref=await sb.from('luma_travel_profiles').select('travel_preferences').eq('user_id',user.id).maybeSingle();
    if(pref.error)throw pref.error;
    const raw=pref.data?.travel_preferences||{},travel=raw.travel||raw;
    const signals=[travel.climate_preference,travel.dream_destination,travel.stay_style,travel.preferred_season,...(Array.isArray(travel.interests)?travel.interests:[])].filter(Boolean).map(normalizeTravelSearch);
    if(signals.length){
     personalizedResorts=resorts.slice().map(r=>{const blob=normalizeTravelSearch([r.name,r.city,r.state,r.description,r.model,(r.amenities||[]).join(' '),(r.differentiators||[]).join(' ')].join(' '));const score=signals.reduce((n,s)=>n+(s&&blob.includes(s)?2:0),0)+(/praia|mar/.test(signals.join(' '))&&/praia|mar|litoral/.test(blob)?2:0)+(/frio|montanha|serra/.test(signals.join(' '))&&/frio|montanha|serra|gramado/.test(blob)?2:0);return {resort:r,score}}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.resort);
     const [clubResult,memberResult]=await Promise.allSettled([
      sb.from('swapstay_clubs').select('id,name,description,slug,emoji').eq('is_active',true).order('sort_order'),
      sb.from('swapstay_club_members').select('club_id').eq('user_id',user.id)
     ]);
     const clubRes=clubResult.status==='fulfilled'?clubResult.value:null,joined=memberResult.status==='fulfilled'?memberResult.value:null,joinedIds=new Set((joined?.data||[]).map(x=>x.club_id));
     if(clubRes&&!clubRes.error&&joined&&!joined.error)personalizedClubs=(clubRes.data||[]).filter(c=>!joinedIds.has(c.id)).map(c=>{const blob=normalizeTravelSearch([c.name,c.description,c.slug].join(' '));const score=signals.reduce((n,signal)=>n+(signal&&blob.includes(signal)?2:0),0)+(/praia|mar/.test(signals.join(' '))&&/praia|mar|litoral/.test(blob)?2:0)+(/frio|montanha|serra/.test(signals.join(' '))&&/frio|montanha|serra/.test(blob)?2:0);return {...c,score}}).filter(c=>c.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
    }
   }
  }catch(e){console.warn('Recomendações personalizadas indisponíveis:',e)}
 }
 const main=$('main');
 const homeParts=[
  ()=>'<section class="home-hero"><div class="home-hero-content"><span class="home-overline">COMPARTILHE A LIBERDADE · SINTA-SE EM CASA</span><h1>Viajar melhor.<br><em>Compartilhar possibilidades.</em></h1><p>Descubra resorts, encontre semanas para alugar ou trocar e conecte-se com uma comunidade que também ama viajar.</p><form id="homeSearchForm" class="home-search"><span>⌕</span><input id="homeSearchInput" aria-label="Buscar destino, cidade ou resort" placeholder="Descreva a viagem que você sonha: praia, serra, família, julho..."><button type="submit">Buscar destinos <b>→</b></button></form><div class="home-hero-links"><button data-page="explore">Explorar resorts e ofertas</button><button data-page="community">Conhecer a comunidade</button></div></div></section>',
  ()=>needsPushOptIn?'<section class="home-clubs-welcome" role="region" aria-label="Ative notificações do SwapStay"><div class="home-clubs-welcome-icon" aria-hidden="true">🔔</div><div class="home-clubs-welcome-copy"><span class="home-overline">FIQUE POR DENTRO</span><h2>Receba avisos importantes sobre suas viagens.</h2><p>Ative as notificações neste dispositivo para acompanhar mensagens, pedidos e novidades mesmo quando não estiver com o SwapStay aberto.</p></div><button class="btn blue" data-page="notifications">Ativar notificações <b>→</b></button></section>':'',
  ()=>showClubsWelcome?'<section class="home-clubs-welcome" role="region" aria-labelledby="homeClubsTitle"><div class="home-clubs-welcome-icon" aria-hidden="true">✦</div><div class="home-clubs-welcome-copy"><span class="home-overline">SWAPSTAY CLUBS · SUA COMUNIDADE DE VIAGEM</span><h2 id="homeClubsTitle">Sua próxima viagem começa com boas conexões.</h2><p>Encontre pessoas que amam praia, montanha, viagens em família e novas experiências. Descubra conversas, dicas e encontros — mesmo quando não estiver viajando.</p></div><button class="btn blue" data-page="clubs">Conhecer os Clubs <b>→</b></button></section>':'',
  ()=>'<section class="home-trust-row"><div><b>✦ Descubra</b><span>Novos destinos e empreendimentos</span></div><div><b>⇄ Conecte</b><span>Aluguel e troca entre viajantes</span></div><div><b>♡ Compartilhe</b><span>Experiências e dicas de viagem</span></div></section>',
  ()=>{const featured=pickBrazilRegionalResorts(Array.isArray(resorts)?resorts:[]);const resortTiles=featured.map(r=>'<button class="home-destination" data-resort="'+r.id+'"><img loading="lazy" src="'+esc(resortResponsiveImageUrl(r.cover_url)||'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=640&q=75')+'" '+resortResponsiveImageAttrs(r.cover_url)+' alt="'+esc(r.name)+'"><span class="home-destination-shade"></span><span class="home-destination-copy"><small>'+esc(r.featured_region||'Brasil')+' · '+esc([r.city,r.state].filter(Boolean).join(' · '))+'</small><b>'+esc(r.name)+'</b><em>Conhecer empreendimento →</em></span></button>').join('');return '<section class="home-section"><div class="home-section-heading"><div><span class="home-overline">INSPIRAÇÃO PARA VIAJAR</span><h2>Destinos em destaque</h2><p>Explore empreendimentos e conheça sua estrutura.</p></div><button class="home-text-link" data-page="explore">Ver todos os resorts <b>→</b></button></div><div class="home-destinations">'+(resortTiles||'<div class="card empty">O catálogo de destinos está sendo atualizado.</div>')+'</div></section>'},
  ()=>personalizedResorts.length?'<section class="home-section"><div class="home-section-heading"><div><span class="home-overline">SELEÇÃO DA LUMA · COM SUA AUTORIZAÇÃO</span><h2>Destinos que combinam com seu jeito de viajar</h2><p>Recomendações baseadas nas preferências que você autorizou salvar.</p></div></div><div class="home-destinations">'+personalizedResorts.map(r=>'<button class="home-destination" data-resort="'+r.id+'"><img loading="lazy" src="'+esc(resortResponsiveImageUrl(r.cover_url)||'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=640&q=75')+'" '+resortResponsiveImageAttrs(r.cover_url)+' alt="'+esc(r.name)+'"><span class="home-destination-shade"></span><span class="home-destination-copy"><small>'+esc([r.city,r.state].filter(Boolean).join(' · '))+'</small><b>'+esc(r.name)+'</b><em>Ver por que combina →</em></span></button>').join('')+'</div></section>':'',
  ()=>personalizedClubs.length?'<section class="home-section"><div class="home-section-heading"><div><span class="home-overline">LUMA · CLUBS QUE PODEM COMBINAR</span><h2>Encontre viajantes com afinidades parecidas</h2><p>Sugestões baseadas nos interesses que você autorizou. Participar é sempre opcional.</p></div><button class="home-text-link" data-page="community">Explorar Clubs →</button></div><div class="grid">'+personalizedClubs.map(c=>'<article class="card" style="padding:16px"><div style="font-size:25px">'+esc(c.emoji||'✈️')+'</div><b>'+esc(c.name)+'</b><p class="muted small">'+esc(c.description||'Conheça viajantes com interesses em comum.')+'</p><button class="btn light sm" data-page="community">Conhecer comunidade →</button></article>').join('')+'</div></section>':'',
  ()=>'<section class="home-market-section"><div class="home-section-heading"><div><span class="home-overline">OPORTUNIDADES DA COMUNIDADE</span><h2>Semanas anunciadas</h2><p>Encontre oportunidades reais publicadas por proprietários.</p></div><button class="home-text-link" data-page="explore">Ver ofertas <b>→</b></button></div>'+(user?'<div class="home-market-meta">'+market.length+' oferta(s) disponível(is) no momento</div><div class="grid home-offers">'+(market.map(listingCard).join('')||'<div class="card empty">Ainda não há ofertas ativas. Volte em breve para conferir novidades.</div>')+'</div>':'<div class="home-join-card"><div><span class="home-overline">FAÇA PARTE DO SWAPSTAY</span><h3>As melhores oportunidades começam com uma conexão.</h3><p>Entre para consultar semanas anunciadas, salvar ofertas e conversar com proprietários.</p></div><button class="btn blue" data-authopen>Entrar ou criar conta <b>→</b></button></div>')+'</section>',
  ()=>'<section class="home-community-banner"><div><span class="home-overline">MAIS QUE UMA PLATAFORMA DE VIAGENS</span><h2>Uma comunidade para quem vive novas experiências.</h2><p>Compartilhe momentos, acompanhe viajantes e descubra ideias para sua próxima viagem.</p><button class="btn light" data-page="community">Acessar o feed <b>→</b></button></div><div class="home-community-symbol">◎</div></section>',
  ()=>'<footer class="home-footer"><b>SwapStay</b><span>Multipropriedade. Trocas. Aluguéis. Experiências.</span><button data-page="explore">Começar a explorar ↑</button></footer>'
 ];
 const homeRenderToken={};main.__homeRenderToken=homeRenderToken;
 main.innerHTML=homeParts.shift()(); const form=main.querySelector('#homeSearchForm'),input=main.querySelector('#homeSearchInput');
 if(form)form.addEventListener('submit',e=>{e.preventDefault();searchText=(input?.value||'').trim();go('explore')});
 main.setAttribute('aria-busy','true');
 let homePartIndex=0;
 const scheduleFrame=window.requestAnimationFrame?window.requestAnimationFrame.bind(window):callback=>setTimeout(callback,16);
 const appendHomePart=()=>{if(main.__homeRenderToken!==homeRenderToken)return;if(!form?.isConnected){main.removeAttribute('aria-busy');return}if(homePartIndex>=homeParts.length){main.removeAttribute('aria-busy');return}const part=homeParts[homePartIndex++]?.();if(part)main.insertAdjacentHTML('beforeend',part);scheduleFrame(appendHomePart)};
 scheduleFrame(()=>scheduleFrame(appendHomePart));
}
function resortCard(r){const photo=r.cover_url&&/^https:\/\//i.test(r.cover_url)?'<img loading="lazy" src="'+esc(r.cover_url)+'" alt="Foto real de '+esc(r.name)+'" style="width:100%;height:175px;object-fit:cover;border-radius:12px">':'<div class="resort-no-photo" aria-hidden="true"></div>';return '<article class="card listing resort-card"><button class="resort-open" data-resort="'+r.id+'" style="border:0;background:transparent;padding:0;text-align:left;width:100%;color:inherit">'+photo+'<div class="content"><span class="pill">'+esc(r.model||'Hotel / resort')+'</span><h3>'+esc(r.name)+'</h3><div class="muted small">📍 '+esc([r.city,r.state,r.country].filter(Boolean).join(', '))+'</div><div class="muted small">'+esc(r.operational_status||'Situação não verificada')+'</div><div class="muted small">'+(Array.isArray(r.gallery_urls)&&r.gallery_urls.length?'📷 '+r.gallery_urls.length+' fotos na galeria':'')+'</div><span class="btn blue block" style="margin-top:12px">Ver estrutura, fotos e semanas →</span></div></button></article>'}














function normalizeTravelSearch(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\s-]/g,' ').replace(/\s+/g,' ').trim()}























function movePostMedia(id,direction){const post=posts.find(p=>p.id===id);if(!post||!post.media?.length)return;const wrap=document.querySelector('[data-post-carousel="'+id+'"]');if(!wrap)return;let index=Number(wrap.dataset.index||0);index=(index+(direction==='next'?1:-1)+post.media.length)%post.media.length;wrap.dataset.index=String(index);const m=post.media[index];const visual=m.media_type==='video'?'<video class="post-media" src="'+esc(m.media_url)+'" controls playsinline preload="metadata"></video>':'<img class="post-media" loading="lazy" decoding="async" src="'+esc(m.media_url)+'" alt="Mídia da publicação">';const old=wrap.querySelector('.post-media');if(old)old.outerHTML=visual;const count=wrap.querySelector('.carousel-count');if(count)count.textContent=(index+1)+' / '+post.media.length;wrap.querySelectorAll('.carousel-dots i').forEach((dot,i)=>dot.classList.toggle('active',i===index))}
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
 if(notificationChannel){await sb.removeChannel(notificationChannel);notificationChannel=null}if(messageChannel){await sb.removeChannel(messageChannel);messageChannel=null}if(socialChannel){await sb.removeChannel(socialChannel);socialChannel=null}
 if(!user){unreadNotificationCount=0;unreadMessageCount=0;drawNav();return}
 try{
  const count=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);
  if(count.error)throw count.error;
  unreadNotificationCount=count.count||0;await refreshUnreadMessageCount();messageChannel=sb.channel('swapstay-messages-'+user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},async payload=>{const m=payload.new||{};if(m.sender_id===user.id)return;if(page==='chatroom'&&activeChat===m.conversation_id){const marked=await sb.rpc('mark_conversation_read',{p_conversation_id:activeChat});if(marked.error)console.warn(marked.error);await refreshUnreadMessageCount().catch(err)}else{await refreshUnreadMessageCount().catch(err);toast('Você recebeu uma nova mensagem.')}if(page==='chat')await chats().catch(err)}).subscribe();
  notificationChannel=sb.channel('swapstay-notifications-'+user.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'user_id=eq.'+user.id},async payload=>{
    unreadNotificationCount++;
    drawNav();
    const n=payload.new||{};
    toast(n.message||'Você recebeu uma nova notificação.');
    if(page==='notifications')await renderNotifications().catch(err);else if(n.type==='exchange_request'&&page==='chat')await chats().catch(err);else if((n.type==='exchange_status'||n.type==='exchange_request')&&page==='trips')await trips().catch(err);
   })
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'notifications',filter:'user_id=eq.'+user.id},async()=>{
    const c=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);
    if(!c.error){unreadNotificationCount=c.count||0;drawNav()}
    if(page==='notifications')await renderNotifications().catch(err);
   }).subscribe();
  const queueSocialRefresh=()=>{if(page!=='community'&&page!=='socialsearch')return;clearTimeout(socialRefreshTimer);socialRefreshTimer=setTimeout(()=>{if(page==='community')community().catch(err);else if(page==='socialsearch')socialSearch().catch(err)},900)};
  socialChannel=sb.channel('swapstay-social-'+user.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'posts'},payload=>{if(payload.new?.author_id!==user.id)queueSocialRefresh()})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'stories'},payload=>{if(payload.new?.author_id!==user.id)queueSocialRefresh()})
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'post_likes'},queueSocialRefresh)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'comments'},queueSocialRefresh)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'follows'},queueSocialRefresh)
   .subscribe();
 }catch(e){console.warn('notifications realtime',e)}
}




async function editProfile(){await ensureSecondaryStyles();
 const currentAvatar=profile.avatar_url||'';
 const initials=(profile.full_name||profile.username||'S').trim().slice(0,1).toUpperCase();
 modal('Editar perfil',`
 <form id="profileform" class="profile-edit-form">
  <div class="profile-edit-hero">
   <div class="profile-edit-avatar-wrap">
    <img id="profileEditPreview" class="profile-edit-avatar" src="${esc(currentAvatar)}" alt="Prévia da foto de perfil" ${currentAvatar?'':'hidden'}>
    <div id="profileEditInitial" class="profile-edit-avatar profile-edit-initial" ${currentAvatar?'hidden':''}>${esc(initials)}</div>
   </div>
   <div class="profile-edit-identity"><span class="profile-edit-kicker">SUA CONTA SWAPSTAY</span><strong>${esc(profile.full_name||'Seu nome')}</strong><small>@${esc(profile.username||'usuario')}</small><p>Atualize suas informações e deixe seu perfil com a sua identidade.</p></div>
  </div>
  <section class="profile-edit-section"><div class="profile-edit-section-title"><span>01</span><div><b>Informações pessoais</b><small>Como as pessoas encontram você.</small></div></div>
   <div class="formgrid">
    <div><label class="label" for="profileFullName">Nome completo</label><input class="input" id="profileFullName" name="full_name" maxlength="100" autocomplete="name" required value="${esc(profile.full_name||'')}"></div>
    <div><label class="label" for="profileUsername">Nome de usuário</label><input class="input" id="profileUsername" name="username" maxlength="30" autocomplete="username" required pattern="[a-zA-Z0-9._]{3,30}" value="${esc(profile.username||'')}" placeholder="seu.usuario"><small class="profile-field-hint">Seu @ deve ser único, de 3 a 30 caracteres.</small></div>
   </div>
   <label class="label" for="profileBio">Sobre você</label><textarea class="input" id="profileBio" name="bio" maxlength="500" rows="4" placeholder="Conte um pouco sobre você e suas experiências de viagem...">${esc(profile.bio||'')}</textarea><div class="profile-char-count"><span>Uma breve apresentação para a comunidade.</span><b id="profileBioCount">${(profile.bio||'').length}/500</b></div>
  </section>
  <section class="profile-edit-section"><div class="profile-edit-section-title"><span>02</span><div><b>Foto de perfil</b><small>Uma imagem ajuda as pessoas a reconhecerem você.</small></div></div>
   <div class="profile-photo-controls"><label class="btn light profile-upload-label" for="profileAvatarFile">Escolher foto</label><input class="profile-file-input" id="profileAvatarFile" type="file" name="avatar_file" accept="image/jpeg,image/png,image/webp"><span class="profile-field-hint">JPG, PNG ou WEBP · até 8 MB.</span></div><div id="profilePhotoStatus" class="profile-photo-status" role="status" aria-live="polite">${currentAvatar?'Foto atual carregada.':'Nenhuma foto selecionada.'}</div>
   <label class="label" for="profileAvatarUrl">Ou informe uma URL de imagem</label><input class="input" id="profileAvatarUrl" type="url" name="avatar_url" maxlength="1000" value="${esc(currentAvatar)}" placeholder="https://...">
   <label class="profile-remove-photo"><input type="checkbox" name="remove_avatar" value="yes"> Remover minha foto atual</label>
  </section>
  <section class="profile-edit-section"><div class="profile-edit-section-title"><span>03</span><div><b>Localização</b><small>Ajude a comunidade a descobrir de onde você é.</small></div></div>
   <div class="formgrid">
    <div><label class="label" for="profileCity">Cidade</label><input class="input" id="profileCity" name="city" maxlength="80" autocomplete="address-level2" value="${esc(profile.city||'')}" placeholder="Digite para buscar cidades"></div>
    <div><label class="label" for="profileState">Estado / Região</label><input class="input" id="profileState" name="state" maxlength="80" autocomplete="address-level1" value="${esc(profile.state||'')}" placeholder="Estado ou região"></div>
   </div>
   <label class="label" for="profileCountry">País</label><input class="input" id="profileCountry" name="country" maxlength="80" autocomplete="country-name" value="${esc(profile.country||'Brasil')}" placeholder="Digite para sugerir países">
  </section>
  <div class="profile-edit-actions"><button type="button" class="btn light" data-close>Cancelar</button><button type="submit" class="btn blue">Salvar alterações</button></div>
 </form>`);
 const form=$('profileform'),preview=$('profileEditPreview'),initial=$('profileEditInitial'),fileInput=$('profileAvatarFile'),urlInput=$('profileAvatarUrl'),bio=$('profileBio'),count=$('profileBioCount'),photoStatus=$('profilePhotoStatus'),saveButton=form.querySelector('button[type="submit"]');let previewObjectUrl=null;const setPhotoStatus=(message,state='')=>{photoStatus.textContent=message;photoStatus.dataset.state=state};
 wireLocationFields(form);
 const setPreview=(url,keepObjectUrl=false)=>{if(!keepObjectUrl&&previewObjectUrl){URL.revokeObjectURL(previewObjectUrl);previewObjectUrl=null}if(url){preview.src=url;preview.hidden=false;initial.hidden=true;preview.onerror=()=>{preview.hidden=true;initial.hidden=false}}else{preview.removeAttribute('src');preview.hidden=true;initial.hidden=false}};
 fileInput.addEventListener('change',()=>{const file=fileInput.files&&fileInput.files[0];if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){toast('Escolha uma imagem JPG, PNG ou WEBP de até 8 MB.');fileInput.value='';setPhotoStatus('Arquivo inválido. Escolha JPG, PNG ou WEBP de até 8 MB.','error');return}if(previewObjectUrl)URL.revokeObjectURL(previewObjectUrl);previewObjectUrl=URL.createObjectURL(file);urlInput.value='';setPreview(previewObjectUrl,true);form.elements.remove_avatar.checked=false;setPhotoStatus('Prévia pronta. A foto ainda não foi enviada — clique em Salvar alterações.','selected')});
 urlInput.addEventListener('input',()=>{if(urlInput.value.trim()){fileInput.value='';setPreview(urlInput.value.trim());setPhotoStatus('URL informada. A imagem será validada ao salvar.','selected')}else setPhotoStatus(currentAvatar?'Foto atual carregada.':'Nenhuma foto selecionada.')});
 form.elements.remove_avatar.addEventListener('change',()=>{if(form.elements.remove_avatar.checked){fileInput.value='';urlInput.value='';setPreview('');setPhotoStatus('A foto será removida ao salvar.','selected')}else{setPreview(currentAvatar);setPhotoStatus(currentAvatar?'Foto atual carregada.':'Nenhuma foto selecionada.')}});
 bio.addEventListener('input',()=>{count.textContent=bio.value.length+'/500'});
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(form.dataset.saving==='true')return;form.dataset.saving='true';saveButton.disabled=true;saveButton.textContent='Salvando…';
  const data=new FormData(form),file=data.get('avatar_file'),username=String(data.get('username')||'').trim().replace(/^@/,'').replace(/\s+/g,'').toLowerCase();
  if(!/^[a-zA-Z0-9._]{3,30}$/.test(username)){toast('Use de 3 a 30 caracteres no nome de usuário: letras, números, ponto ou underline.');form.dataset.saving='false';saveButton.disabled=false;saveButton.textContent='Salvar alterações';return}
  let avatarUrl=form.elements.remove_avatar.checked?null:(String(data.get('avatar_url')||'').trim()||currentAvatar||null),uploadedPath=null;
  if(avatarUrl&&!/^https?:\/\//i.test(avatarUrl)){toast('A URL da foto precisa começar com http:// ou https://.');form.dataset.saving='false';saveButton.disabled=false;saveButton.textContent='Salvar alterações';return}
  try{
   if(file&&file.size){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Use uma foto JPG, PNG ou WEBP.');
    if(file.size>8*1024*1024)throw new Error('A foto de perfil precisa ter até 8 MB.');
    uploadedPath=user.id+'/avatars/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]+/g,'_');
    setPhotoStatus('Enviando sua foto… não feche esta janela.','uploading');
    const upload=await uploadFileWithProgress('listing-images',uploadedPath,file);
    if(upload.error)throw new Error('Não foi possível enviar sua foto: '+upload.error.message);
    avatarUrl=sb.storage.from('listing-images').getPublicUrl(uploadedPath).data.publicUrl;
    setPhotoStatus('Upload concluído. Salvando a foto no seu perfil…','uploading');
   }
   const values={full_name:String(data.get('full_name')||'').trim(),username,avatar_url:avatarUrl,city:String(data.get('city')||'').trim(),state:String(data.get('state')||'').trim(),country:String(data.get('country')||'').trim()||'BR',bio:String(data.get('bio')||'').trim(),updated_at:new Date().toISOString()};
   const saved=await sb.from('profiles').update(values).eq('id',user.id).select('id,full_name,username,avatar_url,bio,city,state,country,is_verified,created_at,updated_at').single();
   if(saved.error){if(saved.error.code==='23505')throw new Error('Esse @ já está sendo usado. Escolha outro nome de usuário.');if(saved.error.code==='23514')throw new Error('Use de 3 a 30 caracteres: letras, números, ponto ou underline.');throw saved.error}
   profile={...profile,...saved.data};if(avatarUrl){setPhotoStatus('Foto salva e publicada no seu perfil!','success')}else setPhotoStatus('Foto removida do perfil.','success');closeModal();toast(avatarUrl?'Perfil atualizado. Foto confirmada!':'Perfil atualizado com sucesso.');await go('profile');
  }catch(error){if(uploadedPath)await sb.storage.from('listing-images').remove([uploadedPath]).catch(()=>{});setPhotoStatus('Não foi possível salvar. '+(error.message||'Tente novamente.'),'error');err(error)}finally{form.dataset.saving='false';saveButton.disabled=false;saveButton.textContent='Salvar alterações'}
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
  get head(){return head},
  get loadBase(){return loadBase},
  get listingCard(){return listingCard},
  get modal(){return modal},
  get money(){return money},
  get navIcon(){return navIcon},
  get openAuth(){return openAuth},
  get openInstallGuide(){return openInstallGuide},
  get openMobileNavigationMenu(){return openMobileNavigationMenu},
  get pickBrazilRegionalResorts(){return pickBrazilRegionalResorts},
  get refreshMarket(){return refreshMarket},
  get resortCard(){return resortCard},
  get revealApp(){return revealApp},
  get runInstallPrompt(){return runInstallPrompt},
  get saveFeedPreferences(){return saveFeedPreferences},
  get savePassword(){return savePassword},
  get sendOtp(){return sendOtp},
  get setAuthMode(){return setAuthMode},
  get signOut(){return signOut},
  get startLoading(){return startLoading},
  get toast(){return toast},
  get toggleSavedListing(){return toggleSavedListing},
  get track(){return track},
  get uploadFileWithProgress(){return uploadFileWithProgress},
  get verifyOtp(){return verifyOtp},
  get wireLocationFields(){return wireLocationFields},
  get translateSwapStay(){return translateSwapStay},
  get openPushSettingsPanel(){return openPushSettingsPanel},
  get normalizeTravelSearch(){return normalizeTravelSearch},
  get movePostMedia(){return movePostMedia},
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

let secondaryScreensPromise=null,secondaryStylesPromise=null;
function ensureSecondaryStyles(){
 if(!secondaryStylesPromise)secondaryStylesPromise=new Promise((resolve,reject)=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='/secondary.20261227-v3.css';link.dataset.swapstaySecondaryStyles='true';
  link.onload=()=>resolve();link.onerror=()=>{secondaryStylesPromise=null;link.remove();console.warn('Estilos adicionais indisponíveis; mantendo a navegação.');resolve()};
  document.head.appendChild(link);
 });
 return secondaryStylesPromise;
}
async function ensureSecondaryScreens(){await ensureSecondaryStyles();if(!secondaryScreensPromise)secondaryScreensPromise=import('/secondary-screens.js').then(m=>m.initSecondaryScreens()).catch(e=>{secondaryScreensPromise=null;throw e});return secondaryScreensPromise}
window.__swapstayEnsureSecondaryScreens=ensureSecondaryScreens;
const secondaryFunctionNames=["travelerCenterPage","staysPage","helpCenterPage","executivePage","customerDashboard","socialSearch","loadCustomGroupSearch","createCustomGroupModal","joinCustomGroup","openCustomGroupRoom","hostPropertyDetails","interpretTravelIntent","matchesTravelIntent","explore","resortDetails","publicProfileModal","editExchangePreferences","findExchangeMatches","details","sendListingInterest","rentListing","exchangeModal","sendExchange","renderWeeks","resortModal","ownershipModal","weekModal","publishModal","renderPostPreview","postMediaMarkup","ensureClubsLeaflet","renderClubsWorldMap","closeClubRoom","openClubRoom","joinClubFromButton","clubsDirectoryPage","community","closeStoryViewer","storyAdvance","renderStoryViewer","openStory","newStoryModal","createStory","publishPost","likePost","commentModal","postOptionsModal","editPostModal","deletePostModal","storyOptionsModal","editStoryModal","confirmDeleteStory","deleteOwnPostModal","deleteOwnStory","sharePost","followUser","confirmExchangeCompletion","confirmRentalCompletion","reviewModal","trips","respondRental","cancelRental","respondExchange","cancelExchange","chats","openChat","chatroom","pushKeyBytes","withPushTimeout","requestNotificationPermissionSafely","pushDeviceId","enablePushNotifications","disablePushNotifications","refreshUnreadMessageCount","notificationTypeLabel","notificationTypeIcon","renderNotifications","markRead","profilePage","verification","openSwapstayNoticePopover"];
for(const name of secondaryFunctionNames){if(name==='closeStoryViewer'||name==='closeClubRoom'){Object.defineProperty(window,name,{configurable:true,enumerable:false,writable:true,value:(...args)=>window.__swapstayScreens?.[name]?.(...args)})}else{Object.defineProperty(window,name,{configurable:true,enumerable:false,writable:true,value:(...args)=>ensureSecondaryScreens().then(api=>api[name](...args))})}}
function openAuth(message){$('auth').classList.remove('hidden');if(message)authMsg(message)}function closeAuth(){$('auth').classList.add('hidden')}async function signOut(){try{for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key&&key.startsWith('swapstay:bookings:v1:'))localStorage.removeItem(key)}}catch(cacheError){}if(chatChannel){sb.removeChannel(chatChannel);chatChannel=null}if(requestChannel){sb.removeChannel(requestChannel);requestChannel=null}if(messageChannel){sb.removeChannel(messageChannel);messageChannel=null}if(notificationChannel){sb.removeChannel(notificationChannel);notificationChannel=null}if(socialChannel){sb.removeChannel(socialChannel);socialChannel=null}await sb.auth.signOut();user=null;profile=null;revealApp();$('auth').classList.add('hidden');$('accountbtn').classList.remove('hidden');$('signout').classList.add('hidden');await loadBase();await go('home');toast('Você saiu da conta.')}
async function openPushSettingsPanel(){
 if(!user){toast('Entre na sua conta para ativar as notificações.');return}
 if(!('Notification' in window)){toast('Este navegador não oferece suporte a notificações push.');return}
 let permission=Notification.permission;
 if(permission==='denied'){
  toast('As notificações estão bloqueadas no navegador. Altere a permissão deste site nas configurações do Chrome e tente novamente.');
  return
 }
 if(permission==='default'){
  permission=await requestNotificationPermissionSafely();
 }
 if(permission==='granted'){
  try{await enablePushNotifications();toast('Notificações ativadas neste dispositivo.')}
  catch(error){toast(error.message||'Não foi possível ativar as notificações neste dispositivo.')}
  return
 }
 if(permission==='denied'){
  toast('O navegador bloqueou as notificações. Libere a permissão deste site nas configurações do Chrome.');
 }
}

document.addEventListener('click',e=>{
 const trigger=e.target?.closest?.('[data-open-push-settings]');
 if(!trigger)return;
 e.preventDefault();e.stopImmediatePropagation();
 try{openPushSettingsPanel()}catch(error){console.error('push settings panel failed',error);toast('Não foi possível abrir o painel. Recarregue a página e tente novamente.')}
},true);

/* Instagram-style notification popover: header bell never navigates away. */
let swapstayNoticePopoverOpen=false;
function closeSwapstayNoticePopover(){
 const panel=$('swapstayNoticePopover');if(panel)panel.remove();
 swapstayNoticePopoverOpen=false;
}

document.addEventListener('click',e=>{
 const bell=e.target?.closest?.('header [data-page="notifications"]');
 if(bell){e.preventDefault();e.stopImmediatePropagation();openSwapstayNoticePopover();return}
 if(swapstayNoticePopoverOpen&&!e.target?.closest?.('#swapstayNoticePopover'))closeSwapstayNoticePopover();
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSwapstayNoticePopover()});

document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const busy=!!(b.dataset.notificationOpenchat||b.dataset.notificationExchanges||b.dataset.notificationRentals||b.dataset.follow||b.dataset.msgrequestaccept||b.dataset.msgrequestdecline||b.dataset.chatmain||b.dataset.chatrequesttab||b.dataset.postdelete||b.dataset.postmenu||b.dataset.profilepostmenu||b.dataset.profiledelete||b.dataset.profilestorydelete||b.dataset.storymenu||b.dataset.storyedit||b.dataset.storydeleteconfirm||b.dataset.storydelete||b.id==='forgot'||b.id==='savepassword'||b.id==='sendotp'||b.id==='verifyotp'||b.id==='signout'||b.dataset.listing||b.dataset.resort||b.dataset.saveListing||b.dataset.interestRent||b.dataset.interestExchange||b.dataset.rent||b.dataset.confirmexchange||b.dataset.weekstatus||b.dataset.contact||b.dataset.createstory||b.dataset.story||b.dataset.publishquick||b.dataset.like||b.dataset.follow||b.dataset.messageuser||b.dataset.respond||b.dataset.rentalrespond||b.dataset.cancelexchange||b.dataset.openchat||b.dataset.readnotice||b.dataset.readall||b.dataset.enablepush||b.dataset.disablepush||b.dataset.verification||b.dataset.reload||b.dataset.findmatches);const oldButtonText=b.textContent;if(busy){b.disabled=true;b.setAttribute('aria-busy','true')}try{
if(b.hasAttribute('data-mobile-more-page')){const targetPage=b.dataset.page;closeModal();if(targetPage)await go(targetPage);return}if(b.hasAttribute('data-mobile-more')){openMobileNavigationMenu();return}if(b.id==='accountbtn'){openAuth();return}if(b.id==='closeauth'){closeAuth();return}if(b.dataset.authopen){openAuth('Entre ou crie sua conta para participar da comunidade.');return}if(b.dataset.newpost){const composer=$('quickpost');if(composer){composer.scrollIntoView({behavior:'smooth',block:'center'});composer.focus()}else toast('Abra a Comunidade para fazer uma publicação.');return}if(b.dataset.page){await go(b.dataset.page);return}
if(b.dataset.authmode){setAuthMode(b.dataset.authmode);return}
if(b.dataset.oauth){await oauth(b.dataset.oauth);return}
if(b.id==='forgot'){await forgot();return}

if(b.id==='savepassword'){await savePassword();return}
if(b.id==='sendotp'){await sendOtp();return}
if(b.id==='verifyotp'){await verifyOtp();return}
if(b.id==='signout'){await signOut();return}
if(b.dataset.homesearch){searchText=$('homesearch').value.trim();filterType='Todos';await track('search',searchText);await go('explore');return}
if(b.dataset.filter){filterType=b.dataset.filter;await go('explore');return}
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
if(b.dataset.weekstatus){const w=weeks.find(x=>x.id===b.dataset.weekstatus);if(!w)return;const next=w.status==='available'?'reserved':'available';await callApi('set_week_status',{week_id:w.id,status:next});toast('Status da semana atualizado.');await go('weeks');return}
if(b.dataset.contact){await openChat(b.dataset.contact);return}
if(b.dataset.newpost){if(!user){openAuth('Entre ou crie uma conta para publicar.');return}$('quickpost')?.focus();return}
if(b.dataset.communityPrompt){const input=$('quickpost');if(!user){openAuth('Entre ou crie uma conta para compartilhar sua experiência.');return}if(input){input.value=b.dataset.communityPrompt+' ';input.focus();input.setSelectionRange(input.value.length,input.value.length)}return}
if(b.dataset.authopen){openAuth('Crie sua conta para participar da comunidade.');return}
if(b.dataset.feedfilter){document.querySelectorAll('[data-feedfilter]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('#socialposts .post-card').forEach(el=>el.style.display=(b.dataset.feedfilter==='following'&&el.dataset.postfollowing!=='true')?'none':'');return}
if(b.dataset.authrequired){openAuth('Entre ou crie uma conta para interagir com a comunidade.');return}
if(b.dataset.newstory){newStoryModal();return}
if(b.dataset.createstory){await createStory();return}
if(b.dataset.story){await openStory(b.dataset.story);return}
if(b.dataset.storynext){storyAdvance(1);return}if(b.dataset.storyprev){storyAdvance(-1);return}if(b.dataset.storyclose){closeStoryViewer();return}if(b.dataset.storymenu){storyOptionsModal(b.dataset.storymenu);return}if(b.dataset.storyedit){await editStoryModal(b.dataset.storyedit);return}if(b.dataset.storydeleteconfirm){const st=storyQueue.find(x=>x.id===b.dataset.storydeleteconfirm);if(st){storyIndex=storyQueue.findIndex(x=>x.id===st.id);confirmDeleteStory()}return}if(b.dataset.storydelete){confirmDeleteStory();return}if(b.dataset.profiledelete){await deleteOwnPostModal(b.dataset.profiledelete);return}if(b.dataset.profilepostmenu){await postOptionsModal(b.dataset.profilepostmenu);return}if(b.dataset.postmenu){await postOptionsModal(b.dataset.postmenu);return}if(b.dataset.profilestorydelete){await deleteOwnStory(b.dataset.profilestorydelete);return}
if(b.dataset.mediaNav){movePostMedia(b.dataset.post,b.dataset.mediaNav);return}
if(b.dataset.publishquick){await publishPost($('quickpost').value,selectedPostFiles);return}
if(b.dataset.saveinterests!==undefined){await saveFeedPreferences();return}if(b.dataset.like){await likePost(b.dataset.like,b.dataset.liked==='true');return}
if(b.dataset.comment){commentModal(b.dataset.comment);return}if(b.dataset.postedit){await editPostModal(b.dataset.postedit);return}if(b.dataset.postdelete){deletePostModal(b.dataset.postdelete);return}if(b.dataset.sharepost){await sharePost(b.dataset.sharepost);return}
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
if(b.dataset.notificationOpenchat){activeChat=b.dataset.notificationOpenchat;await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).eq('conversation_id',activeChat).eq('type','message').is('read_at',null);await refreshUnreadMessageCount();await go('chatroom');return}if(b.dataset.notificationExchanges){await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).eq('type','exchange_request').is('read_at',null);const c=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);if(!c.error)unreadNotificationCount=c.count||0;chatTab='requests';requestTab='received';drawNav();await go('chat');return}if(b.dataset.notificationRentals){await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).eq('type','rental_request').is('read_at',null);const c=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);if(!c.error)unreadNotificationCount=c.count||0;drawNav();await go('trips');return}if(b.dataset.readnotice){await markRead(b.dataset.readnotice);return}
if(b.hasAttribute("data-install-app")){openInstallGuide();return}if(b.hasAttribute("data-run-install")){await runInstallPrompt();return}if(b.dataset.enablepush){await enablePushNotifications();return}if(b.dataset.disablepush){await disablePushNotifications();return}if(b.dataset.readall){const r=await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).is('read_at',null);if(r.error)throw r.error;unreadNotificationCount=0;drawNav();await renderNotifications();return}
if(b.dataset.profilepost){const postId=b.dataset.profilepost;await go('community');requestAnimationFrame(()=>{const el=document.getElementById('post-'+postId);if(el)el.scrollIntoView({behavior:'smooth',block:'center'})});return}
if(b.hasAttribute('data-editprofile')){editProfile();return}
if(b.dataset.verification){await verification();return}
if(b.dataset.reload){await go(page);return}
if(b.hasAttribute('data-close')){closeModal();return}
}catch(ex){err(ex)}finally{if(busy){b.disabled=false;b.removeAttribute('aria-busy');b.textContent=oldButtonText;finishLoading()}}});
document.addEventListener('click',e=>{const x=e.target.closest('[data-backdrop]');if(x&&e.target===x)closeModal()});
$('authform').addEventListener('submit',authSubmit);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeStoryViewer();closeModal();closeAuth()}if(e.target.id==='homesearch'&&e.key==='Enter'){searchText=e.target.value.trim();go('explore')}});
window.addEventListener('online',()=>toast('Conexão restabelecida. Seus dados serão atualizados.'));
window.addEventListener('offline',()=>toast('Você está offline. Clubs e histórico salvo continuam disponíveis para consulta.'));
sb.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_OUT'){aiLoadedUser=null;aiConversation=null;if(notificationChannel){sb.removeChannel(notificationChannel);notificationChannel=null}if(messageChannel){sb.removeChannel(messageChannel);messageChannel=null}unreadNotificationCount=0;unreadMessageCount=0;user=null;profile=null;revealApp();$('auth').classList.add('hidden');$('accountbtn').classList.remove('hidden');$('signout').classList.add('hidden');loadBase().then(()=>go('home')).catch(err)}else if(event==='PASSWORD_RECOVERY'){$('auth').classList.remove('hidden');$('app').classList.add('hidden');$('recoverywrap').classList.remove('hidden');$('newpassword').focus();authMsg('Link validado. Defina sua nova senha abaixo.')}else if(event==='SIGNED_IN'&&session){boot().catch(err)}});
wireLocationFields($('authform'));setAuthMode('login');
const callbackParams=new URLSearchParams(location.hash.slice(1));
const callbackQuery=new URLSearchParams(location.search);
const callbackError=callbackParams.get('error_description')||callbackQuery.get('error_description');
const callbackCode=callbackParams.get('error_code')||callbackQuery.get('error_code')||'';
if(callbackError){const decoded=(()=>{try{return decodeURIComponent(callbackError.replace(/\\+/g,' '))}catch{return callbackError}})();authCallbackMessage=(/otp_expired|invalid|expired|token/i.test(callbackCode+' '+decoded))?'Este link de confirmação já foi utilizado ou expirou. Se você acabou de confirmar, entre com sua senha. Se ainda não confirmou, entre em contato com o suporte.':'Não foi possível concluir a confirmação: '+decoded;authMsg(authCallbackMessage);$('auth').classList.remove('hidden');history.replaceState({},document.title,location.pathname)}
else if(callbackParams.get('access_token')||callbackParams.get('type')==='signup'){authCallbackMessage='';toast('E-mail confirmado! Carregando sua conta...')}

sb.auth.getSession().then(r=>{const start=()=>boot().then(async()=>{const sharedPost=new URLSearchParams(location.search).get('post');if(sharedPost){await go('community');setTimeout(()=>document.getElementById('post-'+sharedPost)?.scrollIntoView({behavior:'smooth',block:'center'}),180)}}).catch(err);if(r.error){authMsg(r.error.message);start();return}start()}).catch(err);


const aiLaunch=document.createElement('button');aiLaunch.id='swapAiLauncher';aiLaunch.type='button';aiLaunch.innerHTML='<img src="assets/luma/luma-curious.webp?v=20261227" width="152" height="258" loading="eager" decoding="async" fetchpriority="low" alt="Luma"><span></span>';document.body.appendChild(aiLaunch);
aiLaunch.setAttribute('aria-label','Abrir conversa com a Luma');
aiLaunch.setAttribute('title','Conversar com a Luma');

/* LUMA COMPACT LAUNCHER — rosto circular com mensagem contextual no hover */
const lumaCompactLauncherCss=document.createElement('style');
lumaCompactLauncherCss.id='swapstay-luma-compact-launcher-v1';
lumaCompactLauncherCss.textContent=`
#swapAiLauncher{position:fixed!important;right:22px!important;bottom:24px!important;z-index:190!important;width:58px!important;height:58px!important;min-width:58px!important;min-height:58px!important;padding:3px!important;display:grid!important;place-items:center!important;gap:0!important;border:2px solid #ffffff!important;border-radius:50%!important;background:#10264a!important;box-shadow:0 8px 26px #07173545,0 0 0 1px #ffffff70!important;overflow:visible!important;cursor:pointer!important;touch-action:manipulation!important;transition:transform .18s ease,box-shadow .18s ease!important}
#swapAiLauncher>img{display:block!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:50%!important;object-fit:cover!important;object-position:center 20%!important;padding:0!important;background:#17345f!important}
#swapAiLauncher>span{display:none!important}
#swapAiLauncher:after{content:attr(data-tooltip);position:absolute;right:calc(100% + 12px);top:50%;transform:translate(5px,-50%);width:max-content;max-width:min(280px,calc(100vw - 112px));white-space:normal;text-align:left;line-height:1.4;font-size:12px;font-weight:700;color:#fff;background:#10264a;padding:11px 14px;border:1px solid #ffffff25;border-radius:13px;box-shadow:0 10px 28px #07173535;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .18s ease,transform .18s ease,visibility .18s ease}
#swapAiLauncher:before{content:"";position:absolute;right:calc(100% + 6px);top:50%;width:9px;height:9px;background:#10264a;border-right:1px solid #ffffff25;border-top:1px solid #ffffff25;transform:translateY(-50%) rotate(45deg);opacity:0;visibility:hidden;transition:opacity .18s ease}
#swapAiLauncher:hover,#swapAiLauncher:focus-visible{transform:scale(1.045)!important;box-shadow:0 10px 30px #07173555,0 0 0 4px #7189df45!important}
#swapAiLauncher:hover:after,#swapAiLauncher:focus-visible:after{opacity:1;visibility:visible;transform:translate(0,-50%)}
#swapAiLauncher:hover:before,#swapAiLauncher:focus-visible:before{opacity:1;visibility:visible}
@media(max-width:760px){#swapAiLauncher{width:52px!important;height:52px!important;min-width:52px!important;min-height:52px!important;padding:2px!important}#swapAiLauncher:after,#swapAiLauncher:before{display:none!important}}
@media(prefers-reduced-motion:reduce){#swapAiLauncher,#swapAiLauncher:after,#swapAiLauncher:before{transition:none!important}}
`;
document.head.appendChild(lumaCompactLauncherCss);


let lumaModulePromise=null,lumaStylesPromise=null,lumaOpening=false;
function ensureLumaStyles(){
 if(!lumaStylesPromise)lumaStylesPromise=new Promise((resolve,reject)=>{
  const link=document.createElement('link');link.rel='stylesheet';link.href='/luma.20261227.css';link.dataset.swapstayLumaStyles='true';
  link.onload=()=>resolve();link.onerror=()=>{lumaStylesPromise=null;link.remove();console.warn('Estilos da Luma indisponíveis; usando estilos internos.');resolve()};
  document.head.appendChild(link);
 });
 return lumaStylesPromise;
}
async function ensureLuma(){
 if(!lumaModulePromise)lumaModulePromise=(async()=>{
  await ensureLumaStyles();
  const module=await import('/luma.js');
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
  const luma=await ensureLuma();
  await luma.launch();
 }catch(error){
  console.error('Falha ao carregar o módulo da Luma:',error);
  toast('Não foi possível carregar a Luma. Tente novamente.');
 }finally{lumaOpening=false}
});
})();
