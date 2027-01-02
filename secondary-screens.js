// Secondary SwapStay screens and interactions. Loaded on first navigation to a secondary area.
export function initSecondaryScreens(){
function resortCard(r){
 const src=safeStayUrl(r.cover_url)||(r.gallery_urls||[]).map(safeStayUrl).find(Boolean);
 const photo=src?stayPhoto(resortResponsiveImageUrl(src),r.name,resortResponsiveImageAttrs(src)+' width="420" height="250" style="width:100%;height:175px;object-fit:cover;border-radius:12px"'):stayVisual();
 return '<article class="card listing resort-card"><button class="resort-open" data-resort="'+r.id+'" style="border:0;background:transparent;padding:0;text-align:left;width:100%;color:inherit">'+photo+'<div class="content"><span class="pill">'+esc(r.model||'Hotel / resort')+'</span><h3>'+esc(r.name)+'</h3><div class="muted small">📍 '+esc([r.city,r.state,r.country].filter(Boolean).join(', '))+'</div><div class="muted small">'+esc(r.operational_status||'Situação não verificada')+'</div><div class="muted small">'+(Array.isArray(r.gallery_urls)&&r.gallery_urls.length?'📷 '+r.gallery_urls.length+' fotos na galeria':'')+'</div><span class="btn blue block" style="margin-top:12px">'+(r.guideOnly?'Ver fotos e localização →':'Ver estrutura, fotos e semanas →')+'</span></div></button></article>'}
function movePostMedia(id,direction){const post=posts.find(p=>p.id===id);if(!post||!post.media?.length)return;const wrap=document.querySelector('#modalroot [data-post-carousel="'+id+'"]')||document.querySelector('[data-post-carousel="'+id+'"]');if(!wrap)return;let index=Number(wrap.dataset.index||0);index=(index+(direction==='next'?1:-1)+post.media.length)%post.media.length;wrap.dataset.index=String(index);const m=post.media[index];const visual=m.media_type==='video'?'<video class="post-media" src="'+esc(m.media_url)+'" controls playsinline preload="metadata"></video>':'<img class="post-media" loading="lazy" decoding="async" src="'+esc(m.media_url)+'" alt="Mídia da publicação">';const old=wrap.querySelector('.post-media');if(old)old.outerHTML=visual;const count=wrap.querySelector('.carousel-count');if(count)count.textContent=(index+1)+' / '+post.media.length;wrap.querySelectorAll('.carousel-dots i').forEach((dot,i)=>dot.classList.toggle('active',i===index))}
 if(window.__swapstayScreens)return window.__swapstayScreens;

 // Estado único das mídias selecionadas, compartilhado pelo composer do feed e pelo modal.
 // Usa a variável compartilhada exposta pelo app.js; não criar estado paralelo.

 let clubsLeafletPromise=null,clubsMapInstance=null,clubRoomChannel=null,clubRoomBodyOverflow='';
let tripsRealtimeChannel=null,tripsRefreshTimer=null,tripsVisibilityHandler=null;
const criticalActionLocks=new Set();
function decisionContext(){
 const owner=user?.id,route=window.navigationVersion,source=window.page,session=socialSession;
 return ()=>!!owner&&owner===user?.id&&!window.__ssSignedOut&&route===window.navigationVersion&&
  session===socialSession&&source===window.page;
}
async function runCriticalActionOnce(key,task){
 key=JSON.stringify([user?.id,key]);
 if(criticalActionLocks.has(key))return;
 criticalActionLocks.add(key);
 try{return await task()}finally{criticalActionLocks.delete(key)}
}
function stopTripsRealtime(){
 clearTimeout(tripsRefreshTimer);tripsRefreshTimer=null;
 if(tripsVisibilityHandler)document.removeEventListener('visibilitychange',tripsVisibilityHandler);
 tripsVisibilityHandler=null;
 if(tripsRealtimeChannel)sb.removeChannel(tripsRealtimeChannel);
 tripsRealtimeChannel=null;
}
window.__swapstayCleanupTripsRealtime=stopTripsRealtime;
function watchTripsRealtime(){
 if(!user?.id)return;
 if(tripsRealtimeChannel&&tripsRealtimeChannel.__userId===user.id)return;
 if(tripsRealtimeChannel)sb.removeChannel(tripsRealtimeChannel);
 const uid=user.id;
 const schedule=()=>{clearTimeout(tripsRefreshTimer);tripsRefreshTimer=setTimeout(()=>{if(user?.id===uid&&page==='trips')trips().catch(error=>console.warn('My SwapStay realtime refresh:',error))},350)};
 tripsRealtimeChannel=sb.channel('my-swapstay-'+uid)
  .on('postgres_changes',{event:'*',schema:'public',table:'exchange_requests'},schedule)
  .on('postgres_changes',{event:'*',schema:'public',table:'rental_bookings'},schedule)
  .subscribe((status)=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')console.warn('My SwapStay realtime indisponível; atualização ao retornar à tela será mantida.')});
 tripsRealtimeChannel.__userId=uid;
 if(tripsVisibilityHandler)document.removeEventListener('visibilitychange',tripsVisibilityHandler);
 tripsVisibilityHandler=()=>{if(document.visibilityState==='visible'&&user?.id===uid&&page==='trips')schedule()};
 document.addEventListener('visibilitychange',tripsVisibilityHandler);
}
// Keep localized UI distinct from names, destinations, comments and drafts.
function panelLabels(root,rows,refresh){
 const labels=new Map(rows.map(row=>[row[0],row])),bindings=[];
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode,source=node.nodeValue;
  if(node.parentElement.closest('[data-original]'))continue;
  const row=labels.get(source.trim());
  if(row)bindings.push(()=>{node.nodeValue=source.replace(row[0],()=>resetText(...row))});
 }
 const apply=()=>{for(const bind of bindings)bind();refresh()};
 root.addEventListener('ss-panel-language',apply);
 apply();
}
function travelerLabels(root,refresh){
 panelLabels(root,[
  ['Central do Viajante','Traveler Center','Centro del viajero'],
  ['SWAPSTAY · SUA JORNADA COMEÇA AQUI','SWAPSTAY · YOUR JOURNEY STARTS HERE','SWAPSTAY · TU VIAJE EMPIEZA AQUÍ'],
  ['＋ Planejar viagem','＋ Plan a trip','＋ Planear un viaje'],
  ['Acompanhar solicitações →','Track requests →','Ver solicitudes →'],
  ['UM LUGAR PARA SUA PRÓXIMA AVENTURA','YOUR NEXT ADVENTURE','TU PRÓXIMA AVENTURA'],
  ['Viaje com tudo em ordem.','Get ready to travel.','Viaja con todo en orden.'],
  ['Seus roteiros e checklist ficam disponíveis neste dispositivo. As solicitações de troca e aluguel são consultadas na área Minhas viagens.','Your itineraries and checklist stay on this device. See My trips for exchange and rental requests.','Tus itinerarios y tu lista se guardan en este dispositivo. Consulta las solicitudes de intercambio y alquiler en Mis viajes.'],
  ['Roteiros planejados','Planned trips','Viajes planeados'],
  ['Itens preparados','Items ready','Preparativos listos'],
  ['Perfil de viajante','Traveler profile','Perfil de viajero'],
  ['A completar','Incomplete','Por completar'],
  ['Comunidade','Community','Comunidad'],
  ['Atalhos da sua jornada','Trip shortcuts','Accesos rápidos'],
  ['As ferramentas mais importantes reunidas em um só lugar.','All your travel tools in one place.','Tus herramientas de viaje en un solo lugar.'],
  ['Minhas viagens','My trips','Mis viajes'],
  ['Acompanhe pedidos de aluguel e propostas de troca.','Track rental requests and exchange proposals.','Consulta solicitudes de alquiler y propuestas de intercambio.'],
  ['Serviços de Viagem','Travel services','Servicios de viaje'],
  ['Encontre serviços de voos, traslados, eSIM e experiências.','Find flights, transfers, eSIMs and experiences.','Busca vuelos, traslados, eSIM y experiencias.'],
  ['Minhas semanas','My weeks','Mis semanas'],
  ['Gerencie períodos de multipropriedade disponíveis.','Manage your available timeshare weeks.','Gestiona tus semanas de multipropiedad disponibles.'],
  ['Meu perfil','My profile','Mi perfil'],
  ['Atualize suas informações e preferências de viagem.','Update your details and travel preferences.','Actualiza tus datos y preferencias de viaje.'],
  ['Planejar uma viagem','Plan a trip','Planear un viaje'],
  ['Crie um roteiro pessoal para organizar sua próxima saída.','Create an itinerary for your next trip.','Crea un itinerario para tu próximo viaje.'],
  ['Destino','Destination','Destino'],
  ['Data de ida','Departure date','Fecha de salida'],
  ['Data de volta','Return date','Fecha de vuelta'],
  ['Viajantes','Travelers','Viajeros'],
  ['1 pessoa','1 person','1 persona'],
  ...['2','3','4','5','6+'].map(n=>[n+' pessoas',n+' people',n+' personas']),
  ['Salvar roteiro','Save itinerary','Guardar itinerario'],
  ['Roteiros são anotações pessoais salvas localmente neste navegador, vinculadas à sua conta neste dispositivo. Não são reservas confirmadas.','Itineraries are personal notes for your account in this browser. They do not confirm a booking.','Los itinerarios son notas personales de tu cuenta en este navegador. No confirman una reserva.'],
  ['Meus roteiros','My itineraries','Mis itinerarios'],
  ['Seus planos guardados para consultar depois.','Your plans saved for later.','Tus planes guardados para más adelante.'],
  ['Checklist pré-viagem','Pre-trip checklist','Lista antes de viajar'],
  ['Marque o que já está preparado.','Check off what is ready.','Marca lo que ya tienes listo.'],
  ['Documentos','Documents','Documentos'],
  ['Passaporte, RG e vistos necessários','Passport, ID and required visas','Pasaporte, documento de identidad y visados necesarios'],
  ['Reservas','Bookings','Reservas'],
  ['Hospedagem, passagens e comprovantes','Accommodation, tickets and receipts','Alojamiento, billetes y comprobantes'],
  ['Proteção','Protection','Protección'],
  ['Seguro viagem e contatos de emergência','Travel insurance and emergency contacts','Seguro de viaje y contactos de emergencia'],
  ['Dinheiro','Money','Dinero'],
  ['Cartões, moeda e avisos ao banco','Cards, currency and bank travel notices','Tarjetas, moneda y avisos al banco'],
  ['Conectividade','Connectivity','Conectividad'],
  ['eSIM, roaming e mapas offline','eSIM, roaming and offline maps','eSIM, roaming y mapas sin conexión'],
  ['Cuidados','Health','Salud'],
  ['Medicamentos pessoais e itens essenciais','Personal medication and essentials','Medicamentos personales y artículos esenciales'],
  ['Confira os requisitos oficiais de documentos, vistos e saúde de cada destino.','Check official document, visa and health requirements for each destination.','Consulta los requisitos oficiales de documentación, visados y salud de cada destino.'],
  ['Inspiração e comunidade','Inspiration and community','Inspiración y comunidad'],
  ['Descubra destinos com quem também ama viajar.','Discover places with fellow travelers.','Descubre destinos con otros viajeros.'],
  ['Explorar destinos','Explore destinations','Explorar destinos'],
  ['Encontre lugares e oportunidades para sua próxima viagem.','Find places and offers for your next trip.','Encuentra lugares y ofertas para tu próximo viaje.'],
  ['Participar dos Clubs','Join Clubs','Unirse a los Clubs'],
  ['Troque dicas, experiências e recomendações com a comunidade.','Exchange tips and experiences with the community.','Intercambia consejos y experiencias con la comunidad.'],
  ['Conversar no feed','Chat in the feed','Conversar en el feed'],
  ['Compartilhe ideias e conheça outros viajantes.','Share ideas and meet other travelers.','Comparte ideas y conoce a otros viajeros.']
 ],refresh);
}
async function travelerCenterPage(){
 if(!user){openAuth('Entre na sua conta para acessar sua Central do Viajante.');return}
 const current=decisionContext(),key='swapstay:traveler-center:v1:'+user.id;
 if(!current())return;
 let snapshot,data={plans:[],checks:[]};
 try{
  snapshot=localStorage.getItem(key);
  const saved=JSON.parse(snapshot??'{}');
  if(!saved||typeof saved!=='object'||Array.isArray(saved))throw new Error();
  if(Array.isArray(saved.plans))data.plans=saved.plans.filter(p=>p&&typeof p.destination==='string').map(p=>({
   destination:p.destination.slice(0,100),start:typeof p.start==='string'?p.start:'',end:typeof p.end==='string'?p.end:'',
   people:/^[1-6]$/.test(p.people)?String(p.people):'1',createdAt:typeof p.createdAt==='string'?p.createdAt:undefined
  }));
  if(Array.isArray(saved.checks))data.checks=[...new Set(saved.checks.filter(id=>['docs','booking','insurance','money','connectivity','health'].includes(id)))];
 }catch{snapshot=undefined}
 function save(next){
  if(!current())return false;
  try{
   if(snapshot===undefined)throw new Error();
   if(snapshot!==localStorage.getItem(key)){
    toast(resetText('Os planos mudaram em outra janela. Reabra a Central antes de salvar.','Plans changed in another window. Reopen the Traveler Center before saving.','Los planes cambiaron en otra ventana. Vuelve a abrir el Centro antes de guardar.'));
    return false;
   }
   const value=JSON.stringify(next);
   localStorage.setItem(key,value);
   snapshot=value;data=next;return true;
  }catch{
   toast(resetText('Não foi possível salvar neste dispositivo. Verifique o armazenamento.','Could not save on this device. Check your storage.','No se pudo guardar en este dispositivo. Revisa el almacenamiento.'));
   return false;
  }
 }
 const first=(profile?.full_name||user.email||'').trim().split(/\s+/)[0];
 const checklist=[['docs','Documentos','Passaporte, RG e vistos necessários'],['booking','Reservas','Hospedagem, passagens e comprovantes'],['insurance','Proteção','Seguro viagem e contatos de emergência'],['money','Dinheiro','Cartões, moeda e avisos ao banco'],['connectivity','Conectividade','eSIM, roaming e mapas offline'],['health','Cuidados','Medicamentos pessoais e itens essenciais']];
 const checked=new Set(data.checks);
 $('main').innerHTML=`
 <style>
 .traveler-center *{min-width:0;overflow-wrap:anywhere}.traveler-center .btn{white-space:normal;max-width:100%}.tc-plan button,.tc-check input{flex-shrink:0}.traveler-center{--tc-ink:#172b4d;--tc-muted:#64748b;--tc-line:#e6edf5;color:var(--tc-ink)}
 .tc-hero{position:relative;overflow:hidden;border-radius:24px;padding:30px;background:linear-gradient(120deg,#102c4c,#245a83 62%,#6b8da9);color:#fff;display:grid;grid-template-columns:1.4fr .8fr;gap:20px;align-items:center}
 .tc-hero:after{pointer-events:none;content:"✈";position:absolute;right:7%;top:3%;font-size:150px;opacity:.12;transform:rotate(-12deg)}
 .tc-hero h1{font-size:clamp(30px,4vw,44px);line-height:1.05;margin:9px 0}
 .tc-hero p{color:#e2edf7;max-width:560px;line-height:1.6;margin:0}
 .tc-eyebrow{font-size:11px;letter-spacing:1.8px;font-weight:800;color:#b9d9ef}
 .tc-hero-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:20px}
 .tc-hero .btn{border-radius:12px;padding:11px 15px}
 .tc-hero .tc-primary{background:#fff;color:#173c60}
 .tc-hero .tc-secondary{background:#ffffff18;color:#fff;border:1px solid #ffffff55}
 .tc-side-note{position:relative;z-index:1;border:1px solid #ffffff35;background:#ffffff14;border-radius:18px;padding:18px;backdrop-filter:blur(8px)}
 .tc-side-note b{font-size:19px;display:block;margin:5px 0}
 .tc-side-note small{color:#d9e8f4;line-height:1.5}
 .tc-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:16px 0 24px}
 .tc-stat,.tc-card{background:#fff;border:1px solid var(--tc-line);border-radius:17px;padding:17px;box-shadow:0 5px 20px #16324f08}
 .tc-stat small{display:block;color:var(--tc-muted);font-size:12px}
 .tc-stat b{display:block;font-size:25px;margin-top:5px}
 .tc-section{margin:23px 0}
 .tc-heading{display:flex;justify-content:space-between;align-items:end;gap:12px;margin-bottom:12px}
 .tc-heading h2{font-size:21px;margin:0}
 .tc-heading p{margin:4px 0 0;color:var(--tc-muted);font-size:13px}
 .tc-actions{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
 .tc-action{display:block;text-align:left;text-decoration:none;color:inherit;background:#fff;border:1px solid var(--tc-line);border-radius:16px;padding:17px;cursor:pointer;transition:.18s}
 .tc-action:hover{transform:translateY(-2px);border-color:#a9c2d8;box-shadow:0 8px 24px #173c6012}
 .tc-action i{font-style:normal;font-size:24px;display:block;margin-bottom:10px}
 .tc-action b{display:block;font-size:14px}
 .tc-action small{display:block;color:var(--tc-muted);line-height:1.45;margin-top:5px}
 .tc-two{display:grid;grid-template-columns:1.05fr .95fr;gap:15px}
 .tc-form{display:grid;grid-template-columns:1fr 1fr;gap:10px}
 .tc-field{display:flex;flex-direction:column;gap:6px;font-size:12px;color:var(--tc-muted)}
 .tc-field input,.tc-field select{width:100%;border:1px solid #dbe5ef;border-radius:10px;padding:11px;background:#fff;color:#1e293b;font:inherit;font-size:14px}
 .tc-field.full{grid-column:1/-1}
 .tc-plan{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px 0;border-bottom:1px solid var(--tc-line)}
 .tc-plan:last-child{border:0}
 .tc-plan h3{font-size:15px;margin:4px 0}
 .tc-plan p{font-size:12px;color:var(--tc-muted);margin:0}
 .tc-kicker{font-size:10px;letter-spacing:1px;color:#6685a2;font-weight:800}
 .tc-checks{display:grid;gap:10px}
 .tc-check{display:flex;gap:10px;align-items:flex-start;padding:11px;border:1px solid var(--tc-line);border-radius:12px}
 .tc-check input{width:17px;height:17px;margin-top:2px;accent-color:#285b83}
 .tc-check b{font-size:13px;display:block}
 .tc-check small{font-size:11px;color:var(--tc-muted);display:block;margin-top:3px}
 .tc-progress{height:7px;background:#edf2f7;border-radius:10px;overflow:hidden;margin:10px 0 14px}
 .tc-progress span{display:block;height:100%;background:#3c8c82;border-radius:10px;transition:width .2s}
 .tc-empty{padding:18px;border:1px dashed #cbd8e5;border-radius:13px;color:var(--tc-muted);font-size:13px}
 .tc-disclaimer{font-size:11px;color:var(--tc-muted);line-height:1.5;margin-top:12px}
 @media(max-width:760px){.tc-hero{grid-template-columns:1fr;padding:23px}.tc-side-note{max-width:100%}.tc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.tc-actions{grid-template-columns:repeat(2,minmax(0,1fr))}.tc-two{grid-template-columns:1fr}}
 @media(max-width:430px){.tc-grid{gap:8px}.tc-stat{padding:13px}.tc-stat b{font-size:21px}.tc-action{padding:13px}.tc-form{grid-template-columns:1fr}.tc-field.full{grid-column:auto}.tc-heading{align-items:flex-start;flex-direction:column}}
 </style>
 <div class="traveler-center" data-no-translate>
  <section class="tc-hero">
   <div><span class="tc-eyebrow">SWAPSTAY · SUA JORNADA COMEÇA AQUI</span><h1>Central do Viajante</h1><p id="tc-hello"></p><div class="tc-hero-actions"><button class="btn tc-primary" data-tc-focus="plan">＋ Planejar viagem</button><button class="btn tc-secondary" data-page="trips">Acompanhar solicitações →</button></div></div>
   <div class="tc-side-note"><span class="tc-eyebrow">UM LUGAR PARA SUA PRÓXIMA AVENTURA</span><b>Viaje com tudo em ordem.</b><small>Seus roteiros e checklist ficam disponíveis neste dispositivo. As solicitações de troca e aluguel são consultadas na área Minhas viagens.</small></div>
  </section>
  <section class="tc-grid">
   <article class="tc-stat"><small>Roteiros planejados</small><b id="tc-plan-count">${data.plans.length}</b></article>
   <article class="tc-stat"><small>Itens preparados</small><b id="tc-check-count">${checked.size}/${checklist.length}</b></article>
   <article class="tc-stat"><small>Perfil de viajante</small><b style="font-size:17px" ${profile?.city?"data-original":""}>${profile?.city?esc(profile.city):'A completar'}</b></article>
   <article class="tc-stat"><small>Comunidade</small><b style="font-size:17px">SwapStay Clubs</b></article>
  </section>
  <section class="tc-section"><div class="tc-heading"><div><h2>Atalhos da sua jornada</h2><p>As ferramentas mais importantes reunidas em um só lugar.</p></div></div>
   <div class="tc-actions">
    <button class="tc-action" data-page="trips"><i>🧳</i><b>Minhas viagens</b><small>Acompanhe pedidos de aluguel e propostas de troca.</small></button>
    <button class="tc-action" data-page="stays"><i>🌍</i><b>Serviços de Viagem</b><small>Encontre serviços de voos, traslados, eSIM e experiências.</small></button>
    <button class="tc-action" data-page="weeks"><i>🏝️</i><b>Minhas semanas</b><small>Gerencie períodos de multipropriedade disponíveis.</small></button>
    <button class="tc-action" data-page="profile"><i>👤</i><b>Meu perfil</b><small>Atualize suas informações e preferências de viagem.</small></button>
   </div>
  </section>
  <section class="tc-section tc-two">
   <article class="tc-card" id="tc-plan">
    <div class="tc-heading"><div><h2>Planejar uma viagem</h2><p>Crie um roteiro pessoal para organizar sua próxima saída.</p></div></div>
    <form class="tc-form" id="tc-plan-form">
     <label class="tc-field full">Destino<input name="destination" required maxlength="100" placeholder="Ex.: Gramado, Portugal, Orlando"></label>
     <label class="tc-field">Data de ida<input type="date" name="start"></label>
     <label class="tc-field">Data de volta<input type="date" name="end"></label>
     <label class="tc-field">Viajantes<select name="people"><option value="1">1 pessoa</option><option value="2">2 pessoas</option><option value="3">3 pessoas</option><option value="4">4 pessoas</option><option value="5">5 pessoas</option><option value="6">6+ pessoas</option></select></label>
     <div class="tc-field" style="justify-content:end"><button class="btn blue" type="submit">Salvar roteiro</button></div>
    </form>
    <p class="tc-disclaimer">Roteiros são anotações pessoais salvas localmente neste navegador, vinculadas à sua conta neste dispositivo. Não são reservas confirmadas.</p>
   </article>
   <article class="tc-card"><div class="tc-heading"><div><h2>Meus roteiros</h2><p>Seus planos guardados para consultar depois.</p></div></div><div id="tc-plans" aria-live="polite"></div></article>
  </section>
  <section class="tc-section tc-two">
   <article class="tc-card"><div class="tc-heading"><div><h2 id="tc-checklist-title">Checklist pré-viagem</h2><p>Marque o que já está preparado.</p></div><span id="tc-percent" class="tc-kicker">${Math.round(checked.size/checklist.length*100)}% concluído</span></div><div class="tc-progress" role="progressbar" aria-labelledby="tc-checklist-title" aria-valuemin="0" aria-valuemax="${checklist.length}"><span id="tc-progress-fill" style="width:${checked.size/checklist.length*100}%"></span></div><div class="tc-checks">${checklist.map(([id,title,desc])=>'<label class="tc-check"><input type="checkbox" data-tc-check="'+id+'" '+(checked.has(id)?'checked':'')+'><span><b>'+title+'</b><small>'+desc+'</small></span></label>').join('')}</div><p class="tc-disclaimer">Confira os requisitos oficiais de documentos, vistos e saúde de cada destino.</p></article>
   <article class="tc-card"><div class="tc-heading"><div><h2>Inspiração e comunidade</h2><p>Descubra destinos com quem também ama viajar.</p></div></div>
    <button class="tc-action" style="width:100%;margin-bottom:9px" data-page="explore"><i>🗺️</i><b>Explorar destinos</b><small>Encontre lugares e oportunidades para sua próxima viagem.</small></button>
    <button class="tc-action" style="width:100%;margin-bottom:9px" data-page="clubs"><i>✦</i><b>Participar dos Clubs</b><small>Troque dicas, experiências e recomendações com a comunidade.</small></button>
    <button class="tc-action" style="width:100%" data-page="community"><i>💬</i><b>Conversar no feed</b><small>Compartilhe ideias e conheça outros viajantes.</small></button>
   </article>
  </section>
 </div>`;
 const root=document.querySelector('.traveler-center'),form=$('tc-plan-form'),plans=$('tc-plans');
 const active=()=>root.isConnected&&current();
 function renderPlans(){
  $('tc-plan-count').textContent=data.plans.length;
  plans.innerHTML=data.plans.map((p,index)=>{
   const count=p.people==='6'?'6+':p.people;
   const unit=count==='1'?resetText('viajante','traveler','viajero'):resetText('viajantes','travelers','viajeros');
   const when=p.start||resetText('Data a definir','Date to be decided','Fecha por definir');
   return '<article class="tc-plan"><div><span class="tc-kicker">'+resetText('ROTEIRO SALVO','SAVED ITINERARY','ITINERARIO GUARDADO')+'</span><h3>'+esc(p.destination)+'</h3><p>'+esc(when)+(p.end?' — '+esc(p.end):'')+' · '+esc(count)+' '+unit+'</p></div><button type="button" class="btn light sm" data-tc-delete="'+index+'" aria-label="'+resetText('Excluir roteiro','Delete itinerary','Eliminar itinerario')+' '+esc(p.destination)+'">'+resetText('Excluir','Delete','Eliminar')+'</button></article>';
  }).join('')||'<div class="tc-empty">'+resetText('Você ainda não salvou um roteiro. Comece escolhendo seu próximo destino.','No itineraries yet. Choose your next destination to get started.','Todavía no hay itinerarios. Elige tu próximo destino para empezar.')+'</div>';
 }
 function updateProgress(){
  const n=data.checks.length,p=Math.round(n/checklist.length*100);
  $('tc-check-count').textContent=n+'/'+checklist.length;
  $('tc-percent').textContent=p+resetText('% concluído','% complete','% completado');
  $('tc-progress-fill').style.width=p+'%';
  root.querySelector('.tc-progress').setAttribute('aria-valuenow',String(n));
 }
 travelerLabels(root,()=>{
  if(!active())return;
  const name=first||resetText('viajante','traveler','viajero');
  $('tc-hello').textContent=resetText('Olá, '+name+'. Organize seus planos, acompanhe suas viagens e encontre tudo o que precisa antes de embarcar.',
   'Hi, '+name+'. Plan and track your trips and find what you need before departure.',
   'Hola, '+name+'. Organiza tus planes, sigue tus viajes y encuentra lo que necesitas antes de partir.');
  form.elements.destination.placeholder=resetText('Ex.: Gramado, Portugal, Orlando','E.g. Gramado, Portugal, Orlando','Ej. Gramado, Portugal, Orlando');
  renderPlans();updateProgress();
 });
 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!active())return;
  const {destination,start,end,people}=form.elements;
  if(!destination.value.trim()){destination.focus();return}
  if(start.value&&end.value&&end.valueAsNumber<start.valueAsNumber){
   toast(resetText('A data de volta precisa ser igual ou posterior à ida.','Return cannot be before departure.','La vuelta no puede ser anterior a la salida.'));
   end.focus();return;
  }
  const plan={destination:destination.value.trim(),start:start.value,end:end.value,people:people.value,createdAt:new Date().toISOString()};
  if(!save({...data,plans:[plan,...data.plans]}))return;
  form.reset();renderPlans();
  toast(resetText('Roteiro salvo neste dispositivo.','Itinerary saved on this device.','Itinerario guardado en este dispositivo.'));
 });
 root.querySelectorAll('[data-tc-check]').forEach(el=>el.addEventListener('change',()=>{
  if(!active())return;
  const id=el.dataset.tcCheck;
  const checks=el.checked?[...new Set([...data.checks,id])]:data.checks.filter(x=>x!==id);
  if(save({...data,checks}))updateProgress();
  else el.checked=data.checks.includes(id);
 }));
 plans.addEventListener('click',event=>{
  if(!active())return;
  const index=Number(event.target.closest('[data-tc-delete]')?.dataset.tcDelete);
  if(!Number.isInteger(index)||index<0||index>=data.plans.length)return;
  if(!save({...data,plans:data.plans.filter((_,i)=>i!==index)}))return;
  renderPlans();
  const buttons=plans.querySelectorAll('button');
  (buttons[index]||buttons[index-1]||form.elements.destination).focus();
 });
 root.querySelector('[data-tc-focus]').addEventListener('click',()=>{
  if(!active())return;
  form.elements.destination.focus({preventScroll:true});
  $('tc-plan').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
 });
}

async function staysPage(){
 const services=[
  {id:'flights',icon:'✈️',tag:'TRANSPORTE AÉREO',name:'Passagens aéreas',desc:'Compare opções de voos e planeje sua chegada ao destino.',brand:'Trip.com',url:'https://www.trip.com/'},
  {id:'airhelp',icon:'⚖️',tag:'DIREITOS DO PASSAGEIRO',name:'Assistência com problemas de voo',desc:'Conheça opções de apoio em casos de atrasos, cancelamentos e outros transtornos aéreos.',brand:'AirHelp',url:'https://airhelp.tpm.lv/ZVTGzbYO'},
  {id:'activities',icon:'🎟️',tag:'EXPERIÊNCIAS',name:'Passeios e ingressos',desc:'Encontre atrações, passeios guiados, experiências e ingressos.',brand:'Viator',url:'https://www.viator.com/'},
  {id:'activities2',icon:'🧭',tag:'EXPERIÊNCIAS LOCAIS',name:'Atividades e atrações',desc:'Descubra atividades e experiências em diferentes cidades.',brand:'Klook',url:'https://klook.tpm.lv/I3zTV7nf'},
  {id:'kkday',icon:'🎫',tag:'PASSEIOS E EXPERIÊNCIAS',name:'Experiências pelo mundo',desc:'Descubra passeios, atrações e atividades para incluir no seu roteiro.',brand:'KKday',url:'https://kkday.tpm.lv/IkcaMwsZ'},
  {id:'tickets-tiqets',icon:'🏛️',tag:'CULTURA E ATRAÇÕES',name:'Museus e ingressos',desc:'Garanta ingressos para museus, exposições, monumentos e atrações turísticas.',brand:'Tiqets',url:'https://tiqets.tpm.lv/CYmJZWQy'},
  {id:'transfers',icon:'🚘',tag:'CHEGADA AO DESTINO',name:'Transfers e transporte',desc:'Organize o deslocamento entre aeroporto, hotel e destino.',brand:'Kiwitaxi',url:'https://kiwitaxi.tpm.lv/ZdPU5lLP'},
  {id:'welcome-pickups',icon:'🚖',tag:'TRANSFER PRIVATIVO',name:'Traslados privativos',desc:'Reserve transfers de aeroporto com recepção e deslocamento até sua hospedagem.',brand:'Welcome Pickups',url:'https://tpm.lv/IDCaErBx'},
  {id:'gettransfer',icon:'🚐',tag:'TRANSFER E MOTORISTA',name:'Transfers e motoristas',desc:'Compare opções de transporte privado e traslados para sua viagem.',brand:'GetTransfer',url:'https://gettransfer.tpm.lv/aD5pCkw5'},
  {id:'cars',icon:'🚗',tag:'LIBERDADE NA VIAGEM',name:'Aluguel de carros',desc:'Pesquise veículos para explorar a região no seu próprio ritmo.',brand:'Localrent',url:'https://localrent.tpm.lv/AQn3SjAk'},
  {id:'qeeq',icon:'🚙',tag:'ALUGUEL DE VEÍCULOS',name:'Compare locadoras de veículos',desc:'Pesquise opções de aluguel de carros para sua próxima viagem.',brand:'QEEQ',url:'https://qeeq.tpm.lv/o5rPiMUV'},
  {id:'auto-europe',icon:'🚘',tag:'ALUGUEL INTERNACIONAL',name:'Aluguel de carros no exterior',desc:'Encontre opções de locação de veículos para explorar destinos internacionais.',brand:'Auto Europe',url:'https://autoeurope.tpm.lv/JqNGEu0y'},
  {id:'esim',icon:'📱',tag:'CONECTIVIDADE',name:'Internet e eSIM',desc:'Consulte planos de internet móvel para se manter conectado durante a viagem.',brand:'Yesim',url:'https://yesim.tpm.lv/U3utlrVn'},
  {id:'esim-gigsky',icon:'🌐',tag:'CONECTIVIDADE',name:'eSIM internacional',desc:'Conheça planos de dados móveis para manter sua conexão em destinos internacionais.',brand:'GigSky',url:'https://gigsky.tpm.lv/KTBIxSUk'},
  {id:'esim-airalo',icon:'📶',tag:'CONECTIVIDADE',name:'eSIM para viajar',desc:'Explore opções de internet móvel e pacotes de dados para diferentes destinos.',brand:'Airalo',url:'https://airalo.tpm.lv/sSmOheET'},
  {id:'esim-saily',icon:'📲',tag:'CONECTIVIDADE',name:'Internet móvel com Saily',desc:'Confira planos eSIM para acessar dados móveis durante suas viagens.',brand:'Saily',url:'https://saily.tpm.lv/HcVib48O'},
  {id:'insurance',icon:'🛡️',tag:'VIAGEM TRANQUILA',name:'Seguro viagem',desc:'Compare opções de proteção e confira as condições de cobertura.',brand:'VisitorsCoverage',url:'https://www.visitorscoverage.com/'},
  {id:'ground',icon:'🚆',tag:'VIAGEM TERRESTRE',name:'Ônibus, trens e ferries',desc:'Pesquise trajetos terrestres e conexões em diferentes países.',brand:'12Go',url:'https://12go.asia/'},
  {id:'guide',icon:'🌍',tag:'INSPIRAÇÃO',name:'Tours e experiências',desc:'Encontre atividades para transformar o roteiro em boas memórias.',brand:'GetYourGuide',url:'https://www.getyourguide.com/'}
 ];
 const brazilServices=[
  {id:'br-decolar',icon:'🇧🇷',tag:'BRASIL · VOOS E HOSPEDAGEM',name:'Passagens, hotéis e pacotes',desc:'Pesquise voos nacionais, hospedagens e pacotes para viajar pelo Brasil.',brand:'Decolar',url:'https://www.decolar.com/'},
  {id:'br-booking',icon:'🏨',tag:'BRASIL · HOSPEDAGEM',name:'Hotéis, pousadas e resorts',desc:'Pesquise acomodações em destinos brasileiros e consulte disponibilidade diretamente com o parceiro.',brand:'Booking.com',url:'https://www.booking.com/'},
  {id:'br-hoteiscom',icon:'🛎️',tag:'BRASIL · HOTÉIS E RESORTS',name:'Hospedagens e resorts',desc:'Encontre hotéis e acomodações para sua próxima viagem pelo Brasil.',brand:'Hoteis.com',url:'https://www.hoteis.com/'},
  {id:'br-clickbus',icon:'🚌',tag:'BRASIL · ÔNIBUS',name:'Passagens rodoviárias',desc:'Consulte rotas de ônibus entre cidades brasileiras e compare horários e viações.',brand:'ClickBus',url:'https://www.clickbus.com.br/'},
  {id:'br-buser',icon:'🚍',tag:'BRASIL · VIAGENS RODOVIÁRIAS',name:'Ônibus e viagens compartilhadas',desc:'Encontre opções de viagens rodoviárias e fretamento colaborativo em rotas atendidas.',brand:'Buser',url:'https://www.buser.com.br/'},
  {id:'br-flixbus',icon:'🚎',tag:'BRASIL · ÔNIBUS',name:'Rotas nacionais de ônibus',desc:'Pesquise viagens rodoviárias da FlixBus no Brasil e consulte destinos atendidos.',brand:'FlixBus',url:'https://www.flixbus.com.br/'},
  {id:'br-rentcars',icon:'🚗',tag:'BRASIL · ALUGUEL DE CARROS',name:'Compare locadoras no Brasil',desc:'Compare veículos e locadoras para retirar o carro no destino da sua viagem.',brand:'Rentcars',url:'https://www.rentcars.com/pt-br/'},
  {id:'br-seguros-promo',icon:'🛡️',tag:'BRASIL · SEGURO VIAGEM',name:'Seguro viagem nacional',desc:'Compare coberturas para viagens dentro do Brasil e confira as condições de cada plano.',brand:'Seguros Promo',url:'https://www.segurospromo.com.br/'},
  {id:'br-civitatis',icon:'🎟️',tag:'BRASIL · PASSEIOS E TOURS',name:'Passeios e experiências no Brasil',desc:'Descubra tours, visitas guiadas, ingressos e atividades em destinos brasileiros.',brand:'Civitatis',url:'https://www.civitatis.com/br/'}
 ];
 const renderServiceCards=list=>list.map(x=>'<article class="ss-service-card"><div class="ss-service-top"><span class="ss-service-icon" aria-hidden="true">'+x.icon+'</span><span class="ss-service-tag">'+x.tag+'</span></div><h3>'+x.name+'</h3><p>'+x.desc+'</p><div class="ss-service-footer"><span>Acessar <b>'+x.brand+'</b></span><a href="'+x.url+'" target="_blank" rel="noopener noreferrer" data-affiliate-service="'+x.id+'" data-affiliate-brand="'+x.brand+'">Explorar <span aria-hidden="true">↗</span></a></div></article>').join('');
 const brazilCards=renderServiceCards(brazilServices);
 const cards=renderServiceCards(services);
 $('main').innerHTML=
 '<style id="swapstay-travel-services-v1">.ss-travel-intro{padding:30px 32px;border-radius:24px;background:radial-gradient(circle at 85% 10%,#a4adff44,transparent 27%),linear-gradient(120deg,#111d3d,#39488f 75%,#5965e8);color:#fff;margin-bottom:18px}.ss-travel-intro .home-overline{color:#c4caff}.ss-travel-intro h1{font-size:clamp(28px,4vw,42px);letter-spacing:-1.3px;line-height:1.08;margin:10px 0}.ss-travel-intro p{max-width:650px;color:#e4e7ff;line-height:1.65;margin:0}.ss-travel-search-note{display:flex;align-items:center;gap:10px;margin-top:18px;padding:12px 14px;border:1px solid #ffffff35;border-radius:13px;background:#ffffff12;color:#f4f5ff;font-size:12px}.ss-travel-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin:16px 0 24px}.ss-service-card{display:flex;flex-direction:column;min-width:0;padding:17px;border:1px solid #e8eaf2;border-radius:18px;background:#fff;box-shadow:0 8px 25px #18234a08}.ss-service-top{display:flex;align-items:center;justify-content:space-between;gap:8px}.ss-service-icon{width:43px;height:43px;border-radius:13px;display:grid;place-items:center;background:#f0f1ff;font-size:22px}.ss-service-tag{font-size:9px;letter-spacing:.8px;font-weight:900;color:#737b96;text-align:right}.ss-service-card h3{font-size:17px;margin:15px 0 6px;color:#1d2944}.ss-service-card p{font-size:12px;line-height:1.55;color:#788198;margin:0 0 16px;flex:1}.ss-service-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:12px;border-top:1px solid #eff0f6;font-size:10px;color:#81889b}.ss-service-footer b{color:#414d70}.ss-service-footer a{display:inline-flex;align-items:center;gap:5px;padding:8px 10px;border-radius:10px;background:#eef0ff;color:#4e59d5;text-decoration:none;font-size:11px;font-weight:850;white-space:nowrap}.ss-service-footer a:hover{background:#e2e5ff}.ss-lodging-wait{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:19px 20px;border:1px dashed #cbd2e5;border-radius:17px;background:#fafbff;margin:16px 0 24px}.ss-lodging-wait h3{margin:0 0 5px;font-size:16px}.ss-lodging-wait p{margin:0;color:#7b8298;font-size:12px;line-height:1.5}.ss-lodging-wait span{flex:none;border-radius:30px;padding:7px 10px;background:#fff2d8;color:#87611b;font-size:10px;font-weight:900}.ss-travel-disclosure{padding:14px 16px;border-radius:14px;background:#f0f3fa;color:#68748d;font-size:11px;line-height:1.6;margin:18px 0}.ss-travel-disclosure b{color:#34415e}@media(max-width:900px){.ss-travel-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){.ss-travel-intro{padding:23px 20px}.ss-travel-grid{grid-template-columns:1fr;gap:10px}.ss-service-card{padding:15px}.ss-lodging-wait{align-items:flex-start;flex-direction:column}}</style>'+
 '<div id="travelServices" data-no-translate><section class="ss-travel-intro"><span class="home-overline">SWAPSTAY · SERVIÇOS DE VIAGEM</span><h1>Planeje cada etapa da sua viagem.</h1><p>Além de encontrar estadias e trocar experiências com a comunidade, descubra serviços para organizar o caminho, aproveitar o destino e viajar com mais tranquilidade.</p><div class="ss-travel-search-note"><span aria-hidden="true">✦</span><span>Voos, passeios, traslados, carros, internet e proteção.</span></div></section>'+
 '<div class="section"><div><h2>Viaje pelo Brasil</h2><p class="muted small">Serviços úteis para explorar destinos nacionais, de avião, ônibus ou carro.</p></div></div><section class="ss-travel-grid" aria-label="Serviços para viajar pelo Brasil">'+brazilCards+'</section>'+
 '<div class="section"><div><h2>Explore o mundo</h2><p class="muted small">Parceiros e ferramentas para viagens internacionais.</p></div></div><section class="ss-travel-grid" aria-label="Serviços internacionais">'+cards+'</section>'+
 '<section class="ss-br-hotel-search"><div class="ss-br-hotel-copy"><span class="home-overline">HOSPEDAGEM NO BRASIL</span><h2>Onde você quer acordar na sua próxima viagem?</h2><p>Informe o destino e as datas. A pesquisa será aberta no parceiro para consultar preços e disponibilidade.</p></div><form id="ss-br-hotel-search" class="ss-br-hotel-form"><label>Destino<input name="destination" required maxlength="100" placeholder="Ex.: Porto Seguro, BA" autocomplete="off"></label><div class="ss-br-hotel-dates"><label>Check-in<input name="checkin" type="date" required></label><label>Check-out<input name="checkout" type="date" required></label></div><label>Hóspedes<select name="guests"><option value="1">1 hóspede</option><option value="2" selected>2 hóspedes</option><option value="3">3 hóspedes</option><option value="4">4 hóspedes</option><option value="5">5 hóspedes</option><option value="6">6 hóspedes</option><option value="7">7 hóspedes</option><option value="8">8 hóspedes</option></select></label><button class="btn blue block" type="submit">Pesquisar hospedagens no Brasil ↗</button><small>A busca e a reserva são concluídas no site do parceiro. O SwapStay ainda não exibe inventário nem tarifas próprias.</small></form></section>'+
 '<section class="stays-community-bridge"><div><span class="home-overline">A EXPERIÊNCIA SWAPSTAY</span><h2>Talvez alguém da comunidade já tenha a semana que você procura.</h2><p>Além dos serviços externos, explore semanas de cotistas para aluguel ou troca. As oportunidades da comunidade continuam gratuitas.</p></div><button class="btn light" data-page="explore">Explorar semanas e trocas →</button></section>'+
 '<section class="ss-travel-disclosure"><b>Sobre os links de parceiros</b> O SwapStay pode receber comissão por compras elegíveis, sem custo adicional ao viajante. Alguns links usam o Travelpayouts Drive. Cada fornecedor define preços, disponibilidade e condições da contratação.</section></div>';
 // Localize only the service copy. Provider names and destinations are left intact.
 const partnerCopy={
  'flights':['AIR TRAVEL','VIAJES EN AVIÓN','Flights','Vuelos','Compare flights to your destination.','Compara vuelos a tu destino.'],
  'airhelp':['PASSENGER RIGHTS','DERECHOS DEL PASAJERO','Flight disruption assistance','Ayuda con problemas de vuelo','Find support for flight delays, cancellations and other disruptions.','Consulta las opciones de ayuda por retrasos, cancelaciones y otros problemas de vuelo.'],
  'activities':['EXPERIENCES','EXPERIENCIAS','Tours and tickets','Excursiones y entradas','Find attractions, guided tours and tickets.','Busca atracciones, visitas guiadas y entradas.'],
  'activities2':['LOCAL EXPERIENCES','EXPERIENCIAS LOCALES','Activities and attractions','Actividades y atracciones','Discover activities in different cities.','Descubre actividades en distintas ciudades.'],
  'kkday':['TOURS AND EXPERIENCES','EXCURSIONES Y EXPERIENCIAS','Experiences around the world','Experiencias por el mundo','Add activities and attractions to your itinerary.','Añade actividades y atracciones a tu itinerario.'],
  'tickets-tiqets':['ART AND CULTURE','CULTURA Y ATRACCIONES','Museums and tickets','Museos y entradas','Find tickets to museums, exhibitions and landmarks.','Encuentra entradas para museos, exposiciones y monumentos.'],
  'transfers':['ON ARRIVAL','AL LLEGAR','Transfers and transport','Traslados y transporte','Plan transport between the airport and your accommodation.','Organiza el transporte entre el aeropuerto y tu alojamiento.'],
  'welcome-pickups':['PRIVATE TRANSFER','TRASLADO PRIVADO','Private transfers','Traslados privados','Book an airport pickup to your accommodation.','Reserva un traslado del aeropuerto a tu alojamiento.'],
  'gettransfer':['DRIVERS AND TRANSFERS','TRASLADOS Y CONDUCTORES','Transfers and drivers','Traslados y conductores','Compare private transport options for your trip.','Compara opciones de transporte privado para tu viaje.'],
  'cars':['ON THE ROAD','EN CARRETERA','Car rentals','Alquiler de coches','Find a car to explore the area at your own pace.','Busca un coche para explorar la zona a tu ritmo.'],
  'qeeq':['CAR RENTAL','ALQUILER DE VEHÍCULOS','Compare car rental companies','Compara empresas de alquiler','Check rental options for your next trip.','Consulta opciones de alquiler para tu próximo viaje.'],
  'auto-europe':['INTERNATIONAL RENTALS','ALQUILER INTERNACIONAL','Rent a car abroad','Alquila un coche en el extranjero','Compare car rentals at international destinations.','Compara alquileres de coches en destinos internacionales.'],
  'esim':['CONNECTIVITY','CONECTIVIDAD','Internet and eSIM','Internet y eSIM','Compare mobile data plans for your trip.','Consulta planes de datos móviles para tu viaje.'],
  'esim-gigsky':['CONNECTIVITY','CONECTIVIDAD','International eSIM','eSIM internacional','Explore mobile data plans for use abroad.','Descubre planes de datos para el extranjero.'],
  'esim-airalo':['CONNECTIVITY','CONECTIVIDAD','Travel eSIM','eSIM para viajar','Compare mobile internet packages by destination.','Compara paquetes de datos móviles por destino.'],
  'esim-saily':['CONNECTIVITY','CONECTIVIDAD','Mobile internet with Saily','Internet móvil con Saily','Find eSIM plans to use while traveling.','Busca planes eSIM para tener datos durante el viaje.'],
  'insurance':['TRAVEL COVER','PROTECCIÓN EN VIAJE','Travel insurance','Seguro de viaje','Compare plans and read the terms of coverage.','Compara las opciones y revisa las condiciones de cobertura.'],
  'ground':['OVERLAND TRAVEL','VIAJES TERRESTRES','Buses, trains and ferries','Autobuses, trenes y ferris','Find routes and connections across countries.','Busca rutas y conexiones en distintos países.'],
  'guide':['INSPIRATION','INSPIRACIÓN','Tours and experiences','Visitas y experiencias','Discover local activities for your itinerary.','Descubre actividades locales para tu itinerario.'],
  'br-decolar':['BRAZIL · FLIGHTS AND STAYS','BRASIL · VUELOS Y ALOJAMIENTO','Flights, hotels and packages','Vuelos, hoteles y paquetes','Find domestic flights, stays and travel packages in Brazil.','Busca vuelos nacionales, alojamientos y paquetes en Brasil.'],
  'br-booking':['BRAZIL · ACCOMMODATION','BRASIL · ALOJAMIENTO','Hotels, inns and resorts','Hoteles, posadas y resorts','Check availability at properties in Brazil with the provider.','Consulta la disponibilidad de alojamientos en Brasil con el proveedor.'],
  'br-hoteiscom':['BRAZIL · HOTELS AND RESORTS','BRASIL · HOTELES Y RESORTS','Stays and resorts','Alojamientos y resorts','Find accommodation for your next trip in Brazil.','Busca alojamiento para tu próximo viaje por Brasil.'],
  'br-clickbus':['BRAZIL · BUS TRAVEL','BRASIL · AUTOBUSES','Bus tickets','Billetes de autobús','Compare routes, timetables and operators between Brazilian cities.','Compara rutas, horarios y empresas entre ciudades de Brasil.'],
  'br-buser':['BRAZIL · ROAD TRIPS','BRASIL · VIAJES POR CARRETERA','Buses and shared trips','Autobuses y viajes compartidos','Find bus routes and shared charter options.','Busca rutas en autobús y opciones de transporte compartido.'],
  'br-flixbus':['BRAZIL · BUS TRAVEL','BRASIL · AUTOBUSES','Domestic bus routes','Rutas nacionales de autobús','See destinations served by FlixBus in Brazil.','Consulta los destinos de FlixBus en Brasil.'],
  'br-rentcars':['BRAZIL · CAR RENTAL','BRASIL · ALQUILER DE COCHES','Compare rentals in Brazil','Compara alquileres en Brasil','Compare cars and agencies at your pickup location.','Compara coches y agencias en el punto de recogida.'],
  'br-seguros-promo':['BRAZIL · TRAVEL COVER','BRASIL · SEGURO DE VIAJE','Domestic travel insurance','Seguro de viaje nacional','Compare coverage and conditions for trips within Brazil.','Compara coberturas y condiciones para viajes dentro de Brasil.'],
  'br-civitatis':['BRAZIL · GUIDED TOURS','BRASIL · VISITAS GUIADAS','Tours and experiences in Brazil','Visitas y experiencias en Brasil','Explore guided tours, tickets and local activities.','Explora visitas guiadas, entradas y actividades locales.']
 };
 const root=$('travelServices'),hotelForm=$('ss-br-hotel-search');
 const labels=[
  ['SWAPSTAY · SERVIÇOS DE VIAGEM','SWAPSTAY · TRAVEL SERVICES','SWAPSTAY · SERVICIOS DE VIAJE'],
  ['Planeje cada etapa da sua viagem.','Plan every part of your trip.','Planifica cada etapa de tu viaje.'],
  ['Além de encontrar estadias e trocar experiências com a comunidade, descubra serviços para organizar o caminho, aproveitar o destino e viajar com mais tranquilidade.','Explore services for getting there and making the most of your stay.','Descubre servicios para llegar a tu destino y aprovechar la estancia.'],
  ['Voos, passeios, traslados, carros, internet e proteção.','Flights, tours, transfers, cars, internet and insurance.','Vuelos, excursiones, traslados, coches, internet y seguros.'],
  ['Viaje pelo Brasil','Travel in Brazil','Viaja por Brasil'],
  ['Serviços úteis para explorar destinos nacionais, de avião, ônibus ou carro.','Explore Brazil by plane, bus or car.','Explora Brasil en avión, autobús o coche.'],
  ['Explore o mundo','Explore the world','Explora el mundo'],
  ['Parceiros e ferramentas para viagens internacionais.','Partners and tools for international trips.','Socios y herramientas para viajes internacionales.'],
  ['Acessar','Visit','Visitar'],['Explorar','Explore','Explorar'],
  ['HOSPEDAGEM NO BRASIL','STAYS IN BRAZIL','ALOJAMIENTO EN BRASIL'],
  ['Onde você quer acordar na sua próxima viagem?','Where would you like to wake up on your next trip?','¿Dónde quieres despertar en tu próximo viaje?'],
  ['Informe o destino e as datas. A pesquisa será aberta no parceiro para consultar preços e disponibilidade.','Enter your destination and dates. Search results, prices and availability open on Booking.com.','Indica el destino y las fechas. Los resultados, precios y disponibilidad se consultan en Booking.com.'],
  ['Destino','Destination','Destino'],['Check-in','Check-in','Entrada'],['Check-out','Check-out','Salida'],
  ['Hóspedes','Guests','Huéspedes'],['1 hóspede','1 guest','1 huésped'],
  ...Array.from({length:7},(_,i)=>[i+2+' hóspedes',i+2+' guests',i+2+' huéspedes']),
  ['Pesquisar hospedagens no Brasil ↗','Search stays in Brazil ↗','Buscar alojamiento en Brasil ↗'],
  ['A busca e a reserva são concluídas no site do parceiro. O SwapStay ainda não exibe inventário nem tarifas próprias.','Complete the search and booking on the partner site. SwapStay does not display its own inventory or rates here.','La búsqueda y la reserva se completan en el sitio del socio. SwapStay no muestra inventario ni tarifas propias aquí.'],
  ['A EXPERIÊNCIA SWAPSTAY','THE SWAPSTAY EXPERIENCE','LA EXPERIENCIA SWAPSTAY'],
  ['Talvez alguém da comunidade já tenha a semana que você procura.','A member may already have the week you need.','Quizá alguien de la comunidad tenga la semana que buscas.'],
  ['Além dos serviços externos, explore semanas de cotistas para aluguel ou troca. As oportunidades da comunidade continuam gratuitas.','Explore rental and exchange weeks offered by members. Browsing community offers is free.','Explora semanas de alquiler e intercambio de los miembros. Consultar las ofertas de la comunidad es gratis.'],
  ['Explorar semanas e trocas →','Explore weeks and exchanges →','Explorar semanas e intercambios →'],
  ['Sobre os links de parceiros','About partner links','Sobre los enlaces de socios'],
  ['O SwapStay pode receber comissão por compras elegíveis, sem custo adicional ao viajante. Alguns links usam o Travelpayouts Drive. Cada fornecedor define preços, disponibilidade e condições da contratação.',
   'SwapStay may earn a commission on eligible purchases at no extra cost to you. Some links use Travelpayouts Drive. Each provider sets its prices, availability and terms.',
   'SwapStay puede recibir una comisión por compras válidas sin coste adicional para ti. Algunos enlaces utilizan Travelpayouts Drive. Cada proveedor establece sus precios, disponibilidad y condiciones.']
 ];
 for(const service of [...services,...brazilServices]){
  const copy=partnerCopy[service.id];
  if(!copy)continue;
  labels.push([service.tag,copy[0],copy[1]],[service.name,copy[2],copy[3]],[service.desc,copy[4],copy[5]]);
 }
 panelLabels(root,labels,()=>{
  root.querySelectorAll('[data-affiliate-service]').forEach(link=>{
   link.setAttribute('aria-label',resetText('Explorar ','Explore ','Explorar ')+link.dataset.affiliateBrand+resetText(' em nova aba',' in a new tab',' en una pestaña nueva'));
  });
  root.querySelectorAll('.ss-travel-grid').forEach((grid,i)=>grid.setAttribute('aria-label',i?
   resetText('Serviços internacionais','International services','Servicios internacionales'):
   resetText('Serviços para viajar pelo Brasil','Travel services in Brazil','Servicios para viajar por Brasil')));
  hotelForm.elements.destination.placeholder=resetText('Ex.: Porto Seguro, BA','E.g. Porto Seguro, BA','Ej. Porto Seguro, BA');
  hotelForm.querySelector('button').textContent=resetText('Pesquisar hospedagens no Brasil ↗','Search stays in Brazil ↗','Buscar alojamiento en Brasil ↗');
 });
 hotelForm?.addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.currentTarget,destination=f.elements.destination.value.trim(),checkin=f.elements.checkin.value,checkout=f.elements.checkout.value,guests=Number(f.elements.guests.value||2);
  if(!destination){toast(resetText('Informe a cidade ou destino.','Enter a city or destination.','Indica una ciudad o un destino.'));f.elements.destination.focus();return}
  if(!checkin||!checkout||f.elements.checkout.valueAsNumber<=f.elements.checkin.valueAsNumber){
   toast(resetText('O check-out precisa ser depois do check-in.','Check-out must be after check-in.','La salida debe ser posterior a la entrada.'));
   (checkin?f.elements.checkout:f.elements.checkin).focus();
   return;
  }
  const params=new URLSearchParams({ss:destination,checkin,checkout,group_adults:String(guests),no_rooms:'1',group_children:'0',lang:resetText('pt-br','en','es')});
  window.ssTravelMetric?.('br-booking-search','Booking.com');
  window.location.assign('https://www.booking.com/searchresults.html?'+params.toString());
 });
 $('main').querySelectorAll('[data-affiliate-service]').forEach(link=>link.addEventListener('click',()=>{
  window.ssTravelMetric?.(link.dataset.affiliateService,link.dataset.affiliateBrand);
 }));
}

function helpCenterPage(){
 // Keep topic identifiers and the user's search independent of the interface language.
 const topics=[
  [['Primeiros passos','Getting started','Primeros pasos'],
   ['Crie uma conta com e-mail e nome de usuário único. Complete o perfil aos poucos. Alguns recursos podem pedir dados adicionais.',
    'Create an account with an email address and a unique username. Complete your profile gradually. Some features may ask for more details.',
    'Crea una cuenta con tu correo y un nombre de usuario único. Completa tu perfil poco a poco. Algunas funciones pueden pedir más datos.'],
   'cadastro conta perfil email username signup sign up registro cuenta perfil'],
  [['Encontrar resorts e destinos','Find resorts and destinations','Buscar resorts y destinos'],
   ['Pesquise por hospedagem, cidade, estado ou país. A ficha do catálogo ajuda a conhecer o local. Confira as ofertas dos membros para ver datas, condições e preços.',
    'Search for a property, city, state or country. The catalog describes the property. Check member offers for dates, conditions and prices.',
    'Busca un alojamiento, una ciudad, un estado o un país. El catálogo describe el lugar. Consulta las ofertas de los miembros para ver fechas, condiciones y precios.'],
   'explorar busca search availability disponibilidad'],
  [['Publicar uma semana ou hospedagem','List a week or a stay','Publicar una semana o estancia'],
   ['Abra Minhas semanas e registre o período que administra. Para anunciar um aluguel ou uma troca, informe datas, capacidade, regras, fotos e condições.',
    'Open My weeks and add the period you manage. Include dates, capacity, rules, photos and conditions in your rental or exchange offer.',
    'Abre Mis semanas y registra el período que gestionas. Indica las fechas, capacidad, normas, fotos y condiciones de tu oferta de alquiler o intercambio.'],
   'anuncio anúncios listing publicar anfitrião host alojamiento'],
  [['Alugar uma estadia','Request a rental','Solicitar un alquiler'],
   ['Abra a oferta e confira datas, preço, regras e perfil do anfitrião. Envie o pedido no SwapStay e acompanhe a resposta em Minhas viagens. Aguarde a confirmação antes de viajar.',
    'Open the offer and check the dates, price, rules and host profile. Send your request in SwapStay and check My trips for a reply. Wait for confirmation before traveling.',
    'Abre la oferta y revisa las fechas, el precio, las normas y el perfil del anfitrión. Envía la solicitud en SwapStay y consulta la respuesta en Mis viajes. Espera la confirmación antes de viajar.'],
   'alugar reserva pagamento booking payment rent pago'],
  [['Solicitar uma troca','Request an exchange','Solicitar un intercambio'],
   ['Escolha uma oferta de troca e indique o período que deseja oferecer. A outra pessoa precisa analisar a proposta e aceitá-la. Redes externas como RCI e Interval podem ter regras, taxas e critérios próprios.',
    'Choose an exchange offer and propose your dates. The other person must review your proposal and accept it. External networks such as RCI and Interval may have their own rules, fees and eligibility requirements.',
    'Elige una oferta de intercambio y propón tus fechas. La otra persona debe revisar tu propuesta y aceptarla. Las redes externas como RCI e Interval pueden tener sus propias normas, tarifas y requisitos.'],
   'troca intercambio proposta proposal swap'],
  [['Participar dos Clubs','Join a Club','Unirse a un Club'],
   ['Abra Clubs, escolha uma comunidade e toque em Entrar. Você pode publicar dicas no mural, comentar e participar dos desafios. Acesse Meus Grupos para voltar.',
    'Open Clubs, choose a community and select Join. You can share tips on the board, comment and take part in challenges. Find your communities in My groups.',
    'Abre Clubs, elige una comunidad y pulsa Unirse. Puedes compartir consejos en el muro, comentar y participar en retos. Vuelve desde Mis grupos.'],
   'club comunidade grupos members groups miembros'],
  [['Comunidade e publicações','Community and posts','Comunidad y publicaciones'],
   ['No Feed, publique fotos e histórias, siga outros viajantes, curta e comente. Evite expor documentos, dados bancários ou informações privadas nas publicações.',
    'In the feed, share photos and stories, follow travelers, like posts and comment. Keep documents, bank details and personal information out of public posts.',
    'En el feed, comparte fotos e historias, sigue a otros viajeros, indica que te gusta una publicación y comenta. Evita publicar documentos, datos bancarios e información privada.'],
   'stories postar seguir follow compartilhar fotos'],
  [['Inbox e notificações','Messages and notifications','Mensajes y notificaciones'],
   ['Abra o Chat para ver suas mensagens. Toque no sino para ver notificações sem sair da tela. Escolha uma conversa para responder e ver o status de leitura quando disponível.',
    'Open Chat to see your messages. Tap the bell to check notifications without leaving the page. Choose a conversation to reply and see read receipts when available.',
    'Abre el chat para leer tus mensajes. Toca la campana para ver las notificaciones sin salir de la pantalla. Elige una conversación para responder y ver el estado de lectura cuando esté disponible.'],
   'inbox chat mensagens dm'],
  [['Serviços de viagem','Travel services','Servicios de viaje'],
   ['Abra Serviços de Viagem na Central do Viajante. Ao seguir um link de parceiro, confira os preços e as condições no site do fornecedor. A contratação é feita diretamente com ele.',
    'Open Travel services in the Traveler Center. When you follow a partner link, check prices and conditions on the provider’s site. You book directly with the provider.',
    'Abre Servicios de viaje en el Centro del viajero. Si sigues un enlace de un socio, revisa los precios y las condiciones en su sitio. Contratas directamente con el proveedor.'],
   'parceiros partners voos traslado transporte flights vuelos esim'],
  [['Conversar com a Luma','Talk to Luma','Hablar con Luma'],
   ['Toque no ícone da Luma e escreva sua pergunta. Se o aparelho permitir, use o microfone ou a leitura em voz alta. Conte o destino, a época e o estilo de viagem para receber sugestões.',
    'Tap the Luma icon and type your question. If supported, you can use the microphone or read replies aloud. Share your destination, dates and travel style for suggestions.',
    'Toca el icono de Luma y escribe tu pregunta. Si el dispositivo lo permite, usa el micrófono o la lectura en voz alta. Indica el destino, las fechas y el estilo de viaje para recibir sugerencias.'],
   'ai ia voz voice microfone'],
  [['Privacidade e preferências','Privacy and preferences','Privacidad y preferencias'],
   ['Guardar preferências para a Luma é opcional. Você pode rever ou retirar sua autorização. Para receber convites, abra a Central de preferências no perfil, ative Alertas no SwapStay e marque Convites da Luma dentro do app. Desative quando quiser. Há limite de frequência e horário silencioso.',
    'Saving preferences for Luma is optional. You can review or withdraw permission. To receive invitations, open preferences in your profile and enable SwapStay alerts and in-app Luma invitations. You can turn them off at any time. Frequency limits and quiet hours apply.',
    'Guardar preferencias para Luma es opcional. Puedes revisar o retirar el permiso. Para recibir invitaciones, abre las preferencias en tu perfil y activa las alertas de SwapStay y las invitaciones de Luma en la app. Puedes desactivarlas cuando quieras. Se aplican límites de frecuencia y horas de silencio.'],
   'dados consentimento consent privacy privacidad alertas'],
  [['Suporte com a Luma','Get help from Luma','Pedir ayuda a Luma'],
   ['Abra a conversa com a Luma e explique o que aconteceu. Informe a tela em que surgiu a dúvida. Não envie senhas nem documentos.',
    'Open the chat with Luma. Describe what happened and on which screen. Do not send passwords or documents.',
    'Abre el chat con Luma. Describe lo que ocurrió e indica en qué pantalla. No envíes contraseñas ni documentos.'],
   'sac suporte atendimento help support ayuda'],
  [['Recuperar a senha','Reset your password','Recuperar la contraseña'],
   ['Na tela de entrada, digite o e-mail da conta e toque em Esqueci minha senha. Abra o link recebido para criar uma nova senha. Se o link expirou, solicite outro. Não compartilhe o link ou o código.',
    'On the sign-in screen, enter your account email and choose Forgot password. Open the link in the email to create a new password. Request a new link if it expired. Keep the link and code private.',
    'En la pantalla de inicio de sesión, escribe tu correo y elige Olvidé mi contraseña. Abre el enlace recibido para restablecer la contraseña. Si ha caducado, pide otro. No compartas el enlace ni el código.'],
   'login recuperar acesso restablecer reset forgot'],
  [['Roteiros e checklist','Itineraries and checklist','Itinerarios y lista de viaje'],
   ['Na Central do Viajante, informe o destino e salve o roteiro. Marque os itens do checklist antes da viagem. As anotações ficam neste navegador para a sua conta. Salvar um roteiro não confirma uma reserva.',
    'In the Traveler Center, enter your destination and save your itinerary. Check off items before you leave. These notes stay in this browser for your account. Saving a plan does not confirm a booking.',
    'En el Centro del viajero, indica el destino y guarda el itinerario. Marca los preparativos antes de viajar. Las notas quedan en este navegador para tu cuenta. Guardar un itinerario no confirma una reserva.'],
   'planejar preparar plano checklist itinerary local'],
  [['Instalar no celular e receber avisos','Install on your phone and get alerts','Instalar en el móvil y recibir avisos'],
   ['No iPhone, abra o site no Safari, toque em Compartilhar e escolha Adicionar à Tela de Início. No Android, procure Instalar no menu do navegador. Abra pelo ícone, entre na sua conta e ative as notificações neste aparelho, se disponíveis.',
    'On iPhone, open the site in Safari, tap Share and choose Add to Home Screen. On Android, look for Install in the browser menu. Open from the icon, sign in and enable notifications on this device if available.',
    'En iPhone, abre el sitio en Safari, toca Compartir y elige Añadir a pantalla de inicio. En Android, busca Instalar en el menú del navegador. Abre desde el icono, inicia sesión y activa las notificaciones en este dispositivo si están disponibles.'],
   'pwa push celular iphone android aplicativo app']
 ];
 $('main').innerHTML=`
  <section class="help-hero" data-no-translate>
   <span id="helpEyebrow" class="help-eyebrow"></span><h1 id="helpTitle"></h1><p id="helpIntro"></p>
   <div class="help-actions"><button class="btn blue" id="helpTalkLuma" type="button"></button></div>
  </section>
  <section class="help-manual" data-no-translate>
   <div class="help-manual-head"><div><span id="helpGuide" class="help-eyebrow"></span><h2 id="helpHeading"></h2><p class="muted" id="helpHint"></p></div>
    <div class="help-filter"><input class="input" id="helpSearch" type="search" aria-controls="helpTopicGrid" aria-describedby="helpMatchStatus">
     <button type="button" class="btn light sm" id="helpClear" hidden></button></div>
   </div>
   <p id="helpMatchStatus" role="status" class="muted small" aria-atomic="true"></p>
   <div class="help-topic-grid" id="helpTopicGrid">${topics.map((_,i)=>`
    <details class="help-topic" data-help-topic>
     <summary><span class="help-topic-number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span><b></b></span><span class="help-topic-chevron" aria-hidden="true">⌄</span></summary>
     <p></p>
    </details>`).join('')}</div>
  </section>
  <section class="help-bottom" data-no-translate><b id="helpQuestion"></b><span id="helpSupport"></span>
   <button class="btn blue" id="helpTalkLumaBottom" type="button"></button>
  </section>`;
 const search=$('helpSearch'),cards=[...$('helpTopicGrid').querySelectorAll('[data-help-topic]')];
 const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const index=topics.map(([titles,text,keys])=>normalize([...titles,...text,keys].join(' ')));
 let expanded=null;
 function filter(){
  const words=normalize(search.value).split(' ').filter(Boolean);
  if(words.length&&!expanded)expanded=cards.map(card=>card.open);
  let count=0;
  cards.forEach((card,i)=>{
   const match=words.every(word=>index[i].includes(word));
   card.hidden=!match;
   if(match)count++;
   if(words.length)card.open=match;
   else if(expanded)card.open=expanded[i];
  });
  if(!words.length)expanded=null;
  $('helpClear').hidden=!search.value;
  $('helpMatchStatus').textContent=!words.length?'':count
   ?resetText('Assuntos encontrados','Matching topics','Temas encontrados')+' · '+count
   :resetText('Nenhum resultado. Tente outra palavra ou fale com a Luma.','No results. Try another word or ask Luma.','Sin resultados. Prueba otra palabra o habla con Luma.');
 }
 const label=(id,...copy)=>{$(id).textContent=resetText(...copy)};
 function translate(){
  label('helpEyebrow','SWAPSTAY · CENTRAL DE AJUDA','SWAPSTAY · HELP CENTER','SWAPSTAY · CENTRO DE AYUDA');
  label('helpTitle','Viajar fica mais simples quando você sabe por onde começar.','Travel is easier when you know where to start.','Viajar es más fácil cuando sabes por dónde empezar.');
  label('helpIntro','Encontre respostas rápidas ou peça ajuda à Luma.','Find quick answers or ask Luma for help.','Encuentra respuestas rápidas o pide ayuda a Luma.');
  label('helpTalkLuma','Conversar com a Luma','Talk to Luma','Hablar con Luma');
  label('helpGuide','MANUAL DE USO','USER GUIDE','GUÍA DE USO');
  label('helpHeading','Como usar o SwapStay','How to use SwapStay','Cómo usar SwapStay');
  label('helpHint','Pesquise sua dúvida ou abra um assunto.','Search for a question or open a topic.','Busca tu pregunta o abre un tema.');
  label('helpQuestion','Ainda ficou alguma dúvida?','Still have questions?','¿Te quedan dudas?');
  label('helpSupport','A Luma pode orientar você e ajudar a abrir um chamado.','Luma can guide you and help you open a support ticket.','Luma puede orientarte y ayudarte a abrir una solicitud de soporte.');
  label('helpTalkLumaBottom','Abrir conversa com a Luma','Open chat with Luma','Abrir chat con Luma');
  label('helpClear','Limpar busca','Clear search','Borrar búsqueda');
  const prompt=resetText('Buscar no manual','Search the guide','Buscar en la guía');
  search.placeholder=prompt+'…';search.setAttribute('aria-label',prompt);
  cards.forEach((card,i)=>{
   card.querySelector('b').textContent=resetText(...topics[i][0]);
   card.querySelector('p').textContent=resetText(...topics[i][1]);
  });
  filter();
 }
 search.addEventListener('ss-panel-language',translate);
 search.addEventListener('input',filter);
 $('helpClear').addEventListener('click',()=>{search.value='';filter();search.focus()});
 const talk=async()=>{
  const launcher=$('swapAiLauncher');
  if(launcher){launcher.click();return}
  const owner=user?.id;
  try{
   const luma=await window.__swapstayEnsureLuma();
   if(search.isConnected&&owner===user?.id&&!window.__ssSignedOut)await luma.launch();
  }catch{
   if(search.isConnected)toast(resetText('Não foi possível abrir a Luma. Tente novamente.','Could not open Luma. Please try again.','No se pudo abrir Luma. Inténtalo de nuevo.'));
  }
 };
 $('helpTalkLuma').addEventListener('click',talk);
 $('helpTalkLumaBottom').addEventListener('click',talk);
 translate();
}

let panelVersion=0;
function beginPanel(){
 const active=decisionContext(),version=++panelVersion;
 return ()=>active()&&version===panelVersion;
}
window.addEventListener('ss-account-change',()=>{
 panelVersion++;
 const main=$('main');
 if(main?.querySelector('[data-session-panel]'))main.replaceChildren();
});

async function executivePage(){
 const active=beginPanel(),current=()=>active()&&isLumaAdmin;
 if(!user||!isLumaAdmin){$('main').innerHTML='<section class="card"><h2>Acesso restrito</h2><p>Este painel é exclusivo para administradores autorizados.</p></section>';return}
 if(!current())return;
 $('main').innerHTML='<section data-session-panel class="executive-hero"><div><span class="help-eyebrow">SWAPSTAY · OPERAÇÃO</span><h1>Painel Executivo</h1><p>Acompanhamento da plataforma, evolução da Luma, qualificação automática e atendimento.</p></div><button class="btn light" id="execRefresh" type="button">Atualizar dados</button></section><div class="executive-loading">Carregando indicadores operacionais…</div>';
 const call=async(name,body)=>{if(!current())return;const {data,error}=await sb.functions.invoke(name,{body});if(error)throw error;if(data?.error)throw new Error(data.error);return data};
 const results=await Promise.allSettled([call('luma-crm-dashboard',{action:'dashboard'}),call('luma-intelligence',{action:'dashboard'}),call('luma-crm-dashboard',{action:'support_cases'}),call('luma-crm-dashboard',{action:'classification_summary'}),call('luma-crm-dashboard',{action:'catalog_summary'}),call('luma-crm-dashboard',{action:'classification_records',page:0,page_size:50}),call('luma-crm-dashboard',{action:'outreach_summary'})]);
 if(!current())return;
 const ops=results[0].status==='fulfilled'?results[0].value:null,luma=results[1].status==='fulfilled'?results[1].value:null,cases=results[2].status==='fulfilled'?(results[2].value?.cases||[]):[],classification=results[3].status==='fulfilled'?results[3].value:null,catalog=results[4].status==='fulfilled'?results[4].value:null,crmRecords=results[5].status==='fulfilled'?results[5].value:null,outreach=results[6].status==='fulfilled'?results[6].value:null;
 const failures=results.map((r,i)=>r.status==='rejected'?['Indicadores','Luma','SAC','CRM','Catálogo','Carteira CRM','Convites Luma'][i]:null).filter(Boolean);
 const m=ops?.metrics||{},lm=luma?.metrics||{};
 const metric=(label,value,note='')=>'<article class="executive-metric"><span>'+label+'</span><strong>'+((value===null||value===undefined)?'—':esc(String(value)))+'</strong><small>'+note+'</small></article>';
 const fmt=n=>n==null||!Number.isFinite(Number(n))?'—':Number(n).toLocaleString('pt-BR');
 const statusLabel=s=>({open:'Aberto',in_progress:'Em atendimento',waiting_user:'Aguardando usuário',resolved:'Resolvido',closed:'Encerrado'}[s]||s);
 const caseRows=results[2].status==='rejected'?'<div class="executive-empty">Atendimentos indisponíveis. Tente atualizar os dados.</div>':cases.length?cases.map(c=>'<article class="sac-case"><div class="sac-case-top"><div><b>'+esc(c.subject||'Atendimento SwapStay')+'</b><small>'+esc(c.profile?.full_name||c.profile?.username||'Viajante')+' · '+esc(c.case_type||'outro')+' · '+new Date(c.created_at).toLocaleString('pt-BR')+'</small></div><span class="sac-priority '+esc(c.priority)+'">'+esc(c.priority||'normal')+'</span></div><p>'+esc(c.summary||'Sem resumo registrado.')+'</p><form class="sac-case-form" data-case-id="'+esc(c.id)+'"><select name="status" aria-label="Status do chamado"><option value="open" '+(c.status==='open'?'selected':'')+'>Aberto</option><option value="in_progress" '+(c.status==='in_progress'?'selected':'')+'>Em atendimento</option><option value="waiting_user" '+(c.status==='waiting_user'?'selected':'')+'>Aguardando usuário</option><option value="resolved" '+(c.status==='resolved'?'selected':'')+'>Resolvido</option><option value="closed" '+(c.status==='closed'?'selected':'')+'>Encerrado</option></select><input class="input" name="resolution_note" aria-label="Nota de resolução" maxlength="2000" placeholder="Nota de resolução (opcional)" value="'+esc(c.resolution_note||'')+'"><button class="btn blue sm" type="submit">Salvar atendimento</button></form></article>').join(''):'<div class="executive-empty">Nenhum chamado registrado no momento. Os novos casos criados pela Luma aparecerão aqui.</div>';
 const segs=classification?.segments||[];
 const segmentRows=segs.length?segs.map(s=>'<div class="classification-row"><span>'+esc(s.segment)+'</span><b>'+fmt(s.total)+'</b></div>').join(''):'<p class="muted">A classificação automática está processando a base em lotes. Os primeiros registros já foram classificados.</p>';
 const quality=lm.quality_pass_rate===null||lm.quality_pass_rate===undefined?'Sem teste recente':fmt(lm.quality_pass_rate)+'%';
 if(!current())return;
 $('main').innerHTML='<section data-session-panel class="executive-hero"><div><span class="help-eyebrow">SWAPSTAY · OPERAÇÃO</span><h1>Painel Executivo</h1><p>Visão consolidada de crescimento, atendimento e inteligência da Luma.</p></div><button class="btn light" id="execRefresh" type="button">Atualizar dados</button></section>'+(failures.length?'<div class="notice">Algumas fontes não responderam: '+esc(failures.join(' · '))+'</div>':'')+'<section class="executive-section"><div class="executive-section-head"><div><span class="help-eyebrow">VISÃO GERAL · 30 DIAS</span><h2>Saúde da operação</h2></div></div><div class="executive-metrics">'+metric('Usuários',fmt(m.total_users),'Total cadastrado')+metric('Novos usuários',fmt(m.new_users_30d),'Últimos 30 dias')+metric('Visitas',fmt(m.visits_30d),'Eventos de página')+metric('Anúncios ativos',fmt(m.active_listings),'Marketplace')+metric('Conversas com Luma',fmt(m.ai_conversations),'Conversas registradas')+metric('Mensagens da Luma',fmt(m.ai_messages),'Mensagens registradas')+metric('Chamados abertos',fmt(m.open_support_cases),'SAC')+metric('Follow-ups pendentes',fmt(m.open_followups),'Aguardando decisão humana')+'</div></section><section class="executive-two-col"><article class="executive-panel"><span class="help-eyebrow">LUMA · EVOLUÇÃO</span><h2>Inteligência e qualidade</h2><div class="executive-metrics compact">'+metric('Aprovação nos testes',quality,'Última bateria registrada')+metric('Testes recentes',fmt(lm.quality_tests),'Qualidade')+metric('Fontes ativas',fmt(lm.active_sources),'Base de conhecimento')+metric('Propostas pendentes',fmt(lm.pending_proposals),'Revisão humana')+metric('Convites enviados',fmt(outreach?.sent_30d),'Últimos 30 dias')+metric('Opt-ins no app',fmt(outreach?.eligible_in_app),'Autorizados e com alertas ativos')+'</div><p class="muted small">A Luma usa conhecimento como contexto para conversar. Melhorias de produto e ações externas continuam sujeitas a revisão.</p><button class="btn blue" id="execRunAnalysis" type="button">Executar análise de relacionamento</button><span class="muted small" id="execAnalysisStatus" role="status"></span></article><article class="executive-panel"><span class="help-eyebrow">CRM · CLASSIFICAÇÃO AUTOMÁTICA</span><h2>Perfil comportamental</h2><div class="classification-summary"><strong>'+fmt(classification?.classified)+'</strong><span>clientes classificados</span><small>'+fmt(classification?.total)+' registros na carteira · '+fmt(classification?.pending)+' aguardando processamento</small></div><div class="classification-list">'+segmentRows+'</div><p class="muted small">A Luma atualiza segmento, intenção, confiança e sinais observados. Não dispara mensagens nem altera decisões comerciais.</p><div class="crm-records-head"><b>Clientes classificados</b><input class="input" id="crmRecordSearch" type="search" placeholder="Buscar por nome, @usuário, e-mail, segmento ou intenção…" aria-label="Buscar clientes classificados"></div><div class="crm-record-list" id="crmRecordList" data-no-translate aria-live="polite"></div><div class="crm-record-pagination"><button class="btn light sm" id="crmPrevPage" type="button" disabled>Anterior</button><small id="crmPageInfo">Página 1</small><button class="btn light sm" id="crmNextPage" type="button">Próxima</button></div></article></section><section class="executive-section"><div class="executive-section-head"><div><span class="help-eyebrow">DIRETÓRIO · COBERTURA</span><h2>Resorts e redes de intercâmbio</h2></div></div><div class="executive-metrics">'+metric('Resorts no catálogo',fmt(catalog?.brazil_catalog_resorts),'Brasil')+metric('Vínculos RCI',fmt(catalog?.rci?.rows),fmt(catalog?.rci?.codes)+' códigos · '+fmt(catalog?.rci?.resorts)+' resorts')+metric('Vínculos Interval',fmt(catalog?.interval?.rows),fmt(catalog?.interval?.codes)+' códigos · '+fmt(catalog?.interval?.resorts)+' resorts')+'</div><p class="muted small">Catálogo e afiliação não representam disponibilidade, inventário de semanas ou elegibilidade confirmada.</p></section><section class="executive-section"><div class="executive-section-head"><div><span class="help-eyebrow">SAC · CENTRAL DE ATENDIMENTO</span><h2>Fila de atendimento</h2><p class="muted">Acompanhe prioridade, resumo e andamento dos chamados.</p></div><span class="executive-count">'+(results[2].status==='fulfilled'?cases.length:'—')+' chamados</span></div><div class="sac-case-list">'+caseRows+'</div></section>';
 let crmPage=0,crmTotal=Number(crmRecords?.total||0),crmPageSize=50,crmRows=crmRecords?.records||[],crmSearchQuery='',crmSearchTimer=null,crmSearchRequestId=0;
 const list=$('crmRecordList');
 const mounted=()=>current()&&list.isConnected;
 let crmReady=!!crmRecords;
 const renderCrmRows=()=>{
  if(!mounted())return;
  if(!crmReady){
   list.textContent='Não foi possível carregar os clientes. Tente atualizar os dados.';
   $('crmPageInfo').textContent='—';
   $('crmPrevPage').disabled=$('crmNextPage').disabled=true;
   return;
  }
  $('crmRecordList').innerHTML=crmRows.length?crmRows.map(r=>'<div class="crm-record-row" data-crm-record><div><b>'+esc(r.full_name||r.username||'Viajante')+'</b><small>@'+esc(r.username||'perfil')+' · '+esc(r.email||'e-mail não informado')+'</small></div><span>'+esc(r.auto_segment||'não classificado')+' · '+esc(r.auto_intent||'intenção não identificada')+'</span><strong>'+Math.round(Number(r.auto_confidence||0)*100)+'%</strong></div>').join(''):'<div class="executive-empty">Nenhum cliente corresponde a essa busca.</div>';const pages=Math.max(1,Math.ceil(crmTotal/crmPageSize));$('crmPageInfo').textContent='Página '+(crmPage+1)+' de '+pages+' · '+fmt(crmTotal)+' clientes';$('crmPrevPage').disabled=crmPage<=0;$('crmNextPage').disabled=crmPage+1>=pages};
 const loadCrmPage=async page=>{
  if(!mounted())return;
  const requestId=++crmSearchRequestId;
  $('crmPrevPage').disabled=$('crmNextPage').disabled=true;
  try{
   const data=await call('luma-crm-dashboard',{action:'classification_records',page,page_size:crmPageSize,search:crmSearchQuery});
   if(!mounted()||requestId!==crmSearchRequestId)return;
   crmReady=true;crmPage=page;crmRows=data.records||[];crmTotal=Number(data.total||0);
  }catch{
   if(!mounted()||requestId!==crmSearchRequestId)return;
   crmReady=false;crmRows=[];
  }
  renderCrmRows();
 };
 renderCrmRows();
 $('crmRecordSearch').addEventListener('input',event=>{
  if(!mounted())return;
  crmSearchRequestId++;
  crmSearchQuery=event.currentTarget.value.trim();
  clearTimeout(crmSearchTimer);
  $('crmPrevPage').disabled=$('crmNextPage').disabled=true;
  $('crmPageInfo').textContent='—';
  list.textContent='Buscando clientes…';
  crmSearchTimer=setTimeout(()=>loadCrmPage(0),320);
 });
 $('crmPrevPage').addEventListener('click',()=>loadCrmPage(Math.max(0,crmPage-1)));
 $('crmNextPage').addEventListener('click',()=>loadCrmPage(crmPage+1));
 $('execRefresh')?.addEventListener('click',()=>{if(mounted())void executivePage()});
 $('execRunAnalysis')?.addEventListener('click',async()=>{if(!mounted())return;const b=$('execRunAnalysis'),st=$('execAnalysisStatus');if(b.disabled)return;b.disabled=true;st.textContent='A Luma está analisando os sinais consentidos…';try{const result=await call('luma-crm-assistant',{action:'run_analysis'});if(!mounted())return;st.textContent='Análise concluída: '+fmt(result.analyzed)+' perfis, '+fmt(result.tasks_created)+' tarefas internas/rascunhos e '+fmt(result.insights_created)+' insights. Mensagens externas continuam pendentes de aprovação.'; }catch{if(mounted())st.textContent='Não foi possível executar a análise. Tente novamente.'}finally{if(mounted())b.disabled=false}});
 $('main').querySelectorAll('.sac-case-form').forEach(form=>form.addEventListener('submit',async e=>{e.preventDefault();if(!mounted()||!form.isConnected)return;const b=form.querySelector('button');if(b.disabled)return;b.disabled=true;try{const status=form.elements.status.value,note=form.elements.resolution_note.value;await call('luma-crm-dashboard',{action:'update_support_case',case_id:form.dataset.caseId,status,resolution_note:note});if(!mounted())return;toast('Chamado atualizado.');await executivePage()}catch{if(mounted()){toast('Não foi possível atualizar o chamado. Tente novamente.');b.disabled=false}}}));
}

async function customerDashboard(){
 if(!user){openAuth('Entre na sua conta para acessar seu painel.');return}
 const current=beginPanel();
 if(!current())return;
 const offlineBookingKey='swapstay:bookings:v1:'+user.id;
 if(!navigator.onLine){
  try{const cached=JSON.parse(localStorage.getItem(offlineBookingKey)||'null');if(Array.isArray(cached?.items)&&cached.items.length){$('main').innerHTML='<section class="account-page-hero" data-session-panel><div><span class="home-overline">SWAPSTAY · MODO OFFLINE</span><h1>Seu histórico de reservas</h1><p>Última sincronização: '+new Date(cached.savedAt).toLocaleString('pt-BR')+'</p></div></section><section class="account-list-section">'+(cached.items.length?cached.items.map(b=>'<article class="week-period-card"><div class="week-period-icon">⌂</div><div class="week-period-info"><h3>'+esc(b.title||'Hospedagem')+'</h3><p>'+(b.start_date&&b.end_date?date(b.start_date)+' – '+date(b.end_date):new Date(b.created_at).toLocaleDateString('pt-BR'))+'</p><small>'+esc(b.status_label||b.status)+'</small></div></article>').join(''):'<div class="account-empty">Nenhuma reserva salva neste dispositivo.</div>')+'</section><div class="notice">Visualização somente leitura. Novas reservas, alterações e confirmações precisam de conexão.</div>';return}}catch(offlineError){console.warn('Histórico offline indisponível:',offlineError)}
  $('main').innerHTML='<section class="account-page-hero" data-session-panel data-no-translate><h1>'+resetText('Seu histórico de reservas','Your booking history','Tu historial de reservas')+'</h1><p>'+resetText('Nenhuma reserva salva neste dispositivo para esta conta. Conecte-se para atualizar.','No bookings saved on this device for this account. Connect to refresh.','No hay reservas guardadas para esta cuenta en este dispositivo. Conéctate para actualizar.')+'</p></section>';
  return;
 }
 const [lr,rr,br,followers,following,postCount,savedCount]=await Promise.all([
  sb.from('listings').select('id,status,listing_type',{count:'exact'}).eq('owner_id',user.id).eq('status','active'),
  sb.from('exchange_requests').select('id,listing_id,requester_id,status,created_at,message').order('created_at',{ascending:false}).limit(100),
  sb.from('rental_bookings').select('id,status,renter_id,created_at,start_date,end_date,listing_id',{count:'exact'}).eq('renter_id',user.id).order('created_at',{ascending:false}).limit(5),
  sb.from('follows').select('follower_id',{count:'exact',head:true}).eq('following_id',user.id),
  sb.from('follows').select('following_id',{count:'exact',head:true}).eq('follower_id',user.id),
  sb.from('posts').select('id',{count:'exact',head:true}).eq('author_id',user.id),
  sb.from('saved_listings').select('listing_id',{count:'exact',head:true}).eq('user_id',user.id)
 ]).catch(error=>{if(current())throw error;return []});
 if(!current())return;
 if(lr.error)throw lr.error;if(rr.error)throw rr.error;if(br.error)throw br.error;if(followers.error)throw followers.error;if(following.error)throw following.error;if(postCount.error)throw postCount.error;if(savedCount.error)throw savedCount.error;
 const requests=rr.data||[],recentBookings=br.data||[],activeOffers=lr.count||0;
 const ids=[...new Set([...requests.map(x=>x.listing_id),...recentBookings.map(x=>x.listing_id)].filter(Boolean))];
 let listingMap={};
 if(ids.length){
  try{
   const x=await sb.from('listings').select('id,title,owner_id').in('id',ids);
   if(!current())return;
   if(x.error)throw x.error;
   listingMap=Object.fromEntries((x.data||[]).map(v=>[v.id,v]));
  }catch(error){if(!current())return;throw error}
 }
 const incoming=requests.filter(x=>listingMap[x.listing_id]?.owner_id===user.id&&x.status==='pending');
 const outgoing=requests.filter(x=>x.requester_id===user.id&&x.status==='pending');
 const unread=notifications.filter(n=>!n.read_at).length;
 const first=(profile?.full_name||user.email||'viajante').trim().split(/\s+/)[0];
 const complete=[profile?.full_name,profile?.username,profile?.avatar_url,profile?.bio,profile?.city].filter(Boolean).length;
 const recent=notifications.slice(0,4);
 const recentOffers=market.slice(0,3);
 $('main').innerHTML=
 '<section class="customer-dashboard-hero" data-session-panel><div class="customer-welcome"><span class="home-overline">SEU ESPAÇO SWAPSTAY</span><h1>Olá, '+esc(first)+' <span>✦</span></h1><p>Seu próximo destino pode começar com uma boa conexão.</p><div class="customer-hero-actions"><button class="btn customer-primary" data-page="explore">Explorar oportunidades <b>→</b></button><button class="btn customer-ghost" data-page="weeks">＋ Cadastrar semana</button></div></div><div class="customer-hero-art"><div class="customer-orbit customer-orbit-one"></div><div class="customer-orbit customer-orbit-two"></div><div class="customer-plane">✈</div><div class="customer-art-caption"><b>Viaje. Troque. Viva.</b><small>O mundo fica mais perto.</small></div></div></section>'+
 '<section class="customer-stat-grid"><article class="customer-stat-card"><span class="customer-stat-icon">▦</span><small>Minhas semanas</small><b>'+weeks.length+'</b><em>períodos cadastrados</em></article><article class="customer-stat-card"><span class="customer-stat-icon">⌂</span><small>Minhas ofertas ativas</small><b>'+activeOffers+'</b><em>anúncios publicados</em></article><article class="customer-stat-card"><span class="customer-stat-icon">⇄</span><small>Pedidos de troca</small><b>'+incoming.length+'</b><em>aguardando sua resposta</em></article><article class="customer-stat-card"><span class="customer-stat-icon">✉</span><small>Pedidos de aluguel</small><b>'+(br.count||0)+'</b><em>solicitações enviadas</em></article></section><section class="customer-insights-strip"><div><span>◎</span><small>Seguidores</small><b>'+(followers.count||0)+'</b></div><div><span>↗</span><small>Seguindo</small><b>'+(following.count||0)+'</b></div><div><span>▧</span><small>Publicações</small><b>'+(postCount.count||0)+'</b></div><div><span>♡</span><small>Ofertas salvas</small><b>'+(savedCount.count||0)+'</b></div></section>'+
 '<div class="customer-dashboard-columns"><section class="customer-panel customer-quick-panel"><div class="customer-panel-heading"><div><span class="home-overline">ATALHOS</span><h2>O que deseja fazer?</h2></div></div><div class="customer-quick-grid"><button data-page="explore"><i>⌕</i><span><b>Encontrar uma estadia</b><small>Explore aluguel e troca</small></span><em>→</em></button><button data-page="chat"><i>✉</i><span><b>Mensagens</b><small>Conversas e pedidos</small></span><em>→</em></button><button data-page="trips"><i>⇄</i><span><b>Minhas solicitações</b><small>'+ (incoming.length+outgoing.length) +' pedidos em andamento</small></span><em>→</em></button><button data-page="profile"><i>◎</i><span><b>Meu perfil</b><small>'+complete+'/5 informações preenchidas</small></span><em>→</em></button></div><div class="customer-profile-progress"><div><span>Seu perfil</span><b>'+Math.round(complete/5*100)+'%</b></div><div class="customer-progress-track"><i style="width:'+Math.round(complete/5*100)+'%"></i></div><small>Um perfil completo ajuda outros viajantes a conhecer você.</small></div></section>'+
 '<section class="customer-panel customer-activity-panel"><div class="customer-panel-heading"><div><span class="home-overline">FIQUE POR DENTRO</span><h2>Atividade recente</h2></div><button class="customer-link" data-page="notifications">Ver tudo →</button></div>'+(recent.map(n=>'<div class="customer-activity-row"><span class="customer-activity-icon">'+(n.type==='exchange_request'?'⇄':n.type==='exchange_response'?'✓':n.type==='message'?'✉':'✦')+'</span><div><b>'+esc(n.type==='exchange_request'?'Pedido de troca':n.type==='exchange_response'?'Resposta de troca':n.type||'Atualização')+'</b><p>'+esc(n.message||'Você tem uma nova atualização.')+'</p><small>'+new Date(n.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small></div></div>').join('')||'<div class="customer-empty-inline">Tudo tranquilo por aqui. Suas novidades aparecerão neste espaço.</div>')+'</section></div>'+
 '<section class="customer-panel customer-reservation-history"><div class="customer-panel-heading"><div><span class="home-overline">SUAS VIAGENS</span><h2>Histórico recente de reservas</h2><p>Últimas movimentações registradas na sua conta.</p></div></div>'+(recentBookings.map(b=>'<article class="week-period-card"><div class="week-period-icon">⌂</div><div class="week-period-info"><h3>'+esc(listingMap[b.listing_id]?.title||'Hospedagem SwapStay')+'</h3><p>'+(b.start_date&&b.end_date?date(b.start_date)+' – '+date(b.end_date):new Date(b.created_at).toLocaleDateString('pt-BR'))+'</p><small>'+esc(({pending:'Aguardando confirmação',confirmed:'Confirmada',completed:'Concluída',rejected:'Recusada',cancelled:'Cancelada'})[b.status]||b.status)+'</small></div></article>').join('')||'<div class="account-empty">Suas reservas aparecerão aqui.</div>')+'</section>'+'<section class="customer-discover"><div class="customer-panel-heading"><div><span class="home-overline">OPORTUNIDADES PARA VOCÊ</span><h2>Descubra novas possibilidades</h2><p>Ofertas disponíveis na comunidade SwapStay.</p></div><button class="customer-link" data-page="explore">Ver todas →</button></div><div class="grid customer-discover-grid">'+(recentOffers.map(listingCard).join('')||'<div class="account-empty">Ainda não há ofertas disponíveis. Volte em breve para descobrir novas oportunidades.</div>')+'</div></section>'+
 '<footer class="customer-dashboard-footer"><span>SwapStay</span><p>Mais possibilidades para transformar seus períodos em experiências.</p></footer>';
 try{localStorage.setItem(offlineBookingKey,JSON.stringify({savedAt:Date.now(),items:recentBookings.map(b=>({id:b.id,status:b.status,status_label:({pending:'Aguardando confirmação',confirmed:'Confirmada',completed:'Concluída',rejected:'Recusada',cancelled:'Cancelada'})[b.status]||b.status,created_at:b.created_at,start_date:b.start_date,end_date:b.end_date,title:listingMap[b.listing_id]?.title||'Hospedagem SwapStay'}))}))}catch(cacheError){}
}

const cpfSaving=new Set();
let groupRequest=0;
async function refreshMyGroups(){
 const root=$('ssMyGroups'),uid=user?.id;
 if(!root||!uid)return;
 const request=++groupRequest;
 const current=()=>root.isConnected&&request===groupRequest&&uid===user?.id;
 const all=async build=>{
  const rows=[];
  for(let offset=0;current();offset+=200){
   const r=await build().range(offset,offset+199);if(r.error)throw r.error;
   rows.push(...(r.data||[]));if(r.data?.length!==200)break;
  }
  return rows;
 };
 try{
  const fields='id,name,creator_id,emoji,visibility,created_at';
  const [owned,links,standard]=await Promise.all([
   all(()=>sb.from('swapstay_custom_groups').select(fields).eq('creator_id',uid).order('id')),
   all(()=>sb.from('swapstay_custom_group_members').select('group_id,role').eq('user_id',uid).eq('status','active').order('group_id')),
   all(()=>sb.from('swapstay_club_members').select('club_id').eq('user_id',uid).order('club_id'))
  ]);
  const map=new Map(owned.map(g=>[g.id,g]));
  const ids=links.map(x=>x.group_id).filter(id=>!map.has(id));
  const rows=[];
  for(let i=0;i<ids.length;i+=50){
   const r=await sb.from('swapstay_custom_groups').select(fields).in('id',ids.slice(i,i+50));
   if(r.error)throw r.error;
   for(const g of r.data||[])map.set(g.id,g);
  }
  for(const g of [...map.values()].sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at))))rows.push(g);
  for(let i=0;i<standard.length;i+=50){
   const r=await sb.from('swapstay_clubs').select('id,name,emoji,description').eq('is_active',true).in('id',standard.slice(i,i+50).map(x=>x.club_id));
   if(r.error)throw r.error;
   for(const club of r.data||[])rows.push({...club,standard:true});
  }
  if(!current())return;
  root.innerHTML=rows.map((g,i)=>'<button type="button" data-mine="'+i+'"><span>'+esc(g.emoji||'✈️')+'</span><span><b>'+esc(g.name)+'</b><small>'+(g.creator_id===uid?'Criado por você':g.standard?'Club · Membro':'Membro')+(g.visibility==='private'?' · Privado':'')+'</small></span>›</button>').join('')||'<p class="muted">Os grupos que você criar ou entrar aparecerão aqui.</p>';
  root.querySelectorAll('[data-mine]').forEach(button=>button.onclick=async()=>{
   if(button.disabled||user?.id!==uid)return;
   button.disabled=true;
   const g=rows[Number(button.dataset.mine)];
   try{if(g.standard)await openClubRoom(g.id,'feed',{...g,isMember:true});else await openCustomGroupRoom(g.id)}
   catch(error){err(error)}finally{button.disabled=false}
  });
 }catch{
  if(!current())return;
  root.innerHTML='<button type="button">Recarregar meus grupos</button>';
  root.firstElementChild.onclick=refreshMyGroups;
 }
}
async function locationResults(term,offset=0){
 const box=$('ssPlaces');
 if(!box)return;
 const token=String(Number(box.dataset.run||0)+1);box.dataset.run=token;
 const current=()=>box.isConnected&&box.dataset.run===token;
 if(!offset)box.innerHTML='<h2></h2><div class="ss-place-grid"></div><p role="status"></p><button type="button" class="btn light block" hidden>Ver mais</button>';
 const grid=box.querySelector('.ss-place-grid'),status=box.querySelector('p'),more=box.lastElementChild;
 box.querySelector('h2').textContent=term?'Publicações em '+term:'Pesquisar por localização';
 more.hidden=true;
 if(term.length<2){status.textContent='Digite uma cidade, bairro ou estabelecimento na busca acima.';return}
 status.textContent='Buscando publicações públicas…';
 try{
  const r=await sb.rpc('search_public_places',{p_term:term,p_offset:offset});
  if(r.error)throw r.error;
  const ids=(r.data||[]).map(p=>p.id);
  if(ids.length){
   const [posts,media]=await Promise.all([
    sb.from('posts').select('id,media_url,location,content').eq('visibility','public').in('id',ids),
    sb.from('post_media').select('post_id,media_url,media_type,position').in('post_id',ids).order('position')
   ]);
   if(posts.error||media.error)throw posts.error||media.error;
   if(!current())return;
   for(const id of ids){
    const post=posts.data.find(p=>p.id===id);
    if(!post||grid.querySelector('[data-profilepost="'+id+'"]'))continue;
    const first=media.data?.find(m=>m.post_id===id),url=first?.media_url||post.media_url;
    const card=document.createElement('button');card.type='button';card.dataset.profilepost=id;
    card.innerHTML=(url&&/^https:\/\//i.test(url)?first?.media_type==='video'||/\.(mp4|webm|mov)(\?|$)/i.test(url)?'<video muted playsinline preload="metadata" src="'+esc(url)+'"></video><i>▶</i>':'<img loading="lazy" alt="" src="'+esc(url)+'">':'<span>'+esc((post.content||'').slice(0,110))+'</span>')+'<small>⌖ '+esc(post.location)+'</small>';
    grid.append(card);
   }
  }
  if(!current())return;
  status.textContent=grid.childElementCount?grid.childElementCount+' publicações exibidas':'Ainda não há publicações públicas marcadas nesse local.';
  more.hidden=ids.length<24;more.textContent='Ver mais';more.onclick=()=>locationResults(term,offset+24);
 }catch{
  if(!current())return;
  status.textContent='Não foi possível consultar as publicações.';more.hidden=false;more.textContent='Tentar novamente';more.onclick=()=>locationResults(term,offset);
 }
}
function storyActions(story,video){
 const host=document.querySelector('.story-viewer');
 if(!host||!user)return;
 const context=decisionContext(),current=()=>context()&&host.isConnected;
 const own=user.id===story.author_id;
 const area=document.createElement('div');area.className='ss-replies';
 area.innerHTML=own?'<button type="button" data-read>Ver respostas</button><div hidden></div>':'<button type="button" data-heart aria-label="Curtir story" aria-pressed="false">♡</button><input maxlength="400" placeholder="Comentar em privado" aria-label="Comentário privado"><button type="button" data-send>Enviar</button>';
 host.append(area);
 function pause(){storySession?.setPaused(true)}
 if(own){
  area.firstElementChild.onclick=async()=>{
   if(!current())return;
   pause();const box=area.lastElementChild;box.hidden=!box.hidden;if(box.hidden){storySession?.setPaused(false);return}
   box.textContent='Carregando…';
   const r=await sb.from('story_interactions').select('kind,body,profiles!story_interactions_actor_id_fkey(username)').eq('story_id',story.id).order('created_at',{ascending:false});
   if(!current()||box.hidden)return;
   box.innerHTML=r.error?'Tente novamente.':(r.data||[]).map(x=>'<p><b>@'+esc(x.profiles?.username||'viajante')+'</b> '+esc(x.kind==='like'?'♥':x.body)+'</p>').join('')||'Nenhuma resposta ainda.';
  };return;
 }
 const heart=area.querySelector('[data-heart]'),input=area.querySelector('input'),send=area.lastElementChild;
 input.onfocus=pause;input.onblur=()=>{if(!input.value.trim())storySession?.setPaused(false)};
 const liked=()=>{heart.textContent='♥';heart.disabled=true;heart.setAttribute('aria-pressed','true')};
 sb.from('story_interactions').select('id').eq('story_id',story.id).eq('kind','like').eq('actor_id',user.id).maybeSingle().then(r=>{if(current()&&r.data)liked()});
 async function save(kind,button){
  const body=kind==='comment'?input.value.trim():null;
  if(!current()||button.disabled||body==='')return;
  button.disabled=true;
  try{
   const r=await sb.from('story_interactions').insert({story_id:story.id,kind,body});
   if(!current())return;
   if(r.error&&!(kind==='like'&&r.error.code==='23505'))throw r.error;
   if(kind==='like')liked();else{
    if(input.value.trim()===body){input.value='';input.blur();storySession?.setPaused(false)}
    toast('Comentário enviado ao autor.');
   }
  }catch{if(current())toast('Não foi possível enviar a resposta. Tente novamente.')}
  finally{if(button.getAttribute('aria-pressed')!=='true')button.disabled=false}
 }
 heart.onclick=()=>save('like',heart);send.onclick=()=>save('comment',send);
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)send.click()};
}

async function socialSearch(byPlace=false){
 const q=String(searchText||'').trim(),term=q.replace(/^@/,'').trim();
 $('main').innerHTML='<section class="social-search-page"><div class="social-search-heading"><span class="home-overline">SWAPSTAY · COMUNIDADE</span><h1>Pesquisar</h1><p>Encontre pessoas, publicações, vídeos, fotos e lugares.</p></div><form id="socialSearchForm" class="social-search-box"><span>⌕</span><input id="socialSearchInput" class="input" value="'+esc(q)+'" placeholder="Buscar pessoas, @, hashtags, lugares..." autocomplete="off"><button class="btn blue" type="submit">Buscar</button></form><div class="social-search-categories"><span>Explore a comunidade</span><span>Perfis · Grupos · Publicações · Vídeos · Fotos · Lugares</span></div><div class="ss-switch"><button class="btn sm" id="ssAllTab">Tudo</button><button class="btn sm" id="ssPlaceTab">⌖ Localizações</button></div><section id="ssPlaces" class="card" hidden></section><section class="ss-custom-groups-search"><div class="ss-custom-groups-head"><div><span class="home-overline">COMUNIDADES DE VIAJANTES</span><h2>Grupos para viver viagens juntos</h2><p>Descubra grupos públicos ou crie um espaço só seu.</p></div><button type="button" class="btn blue ss-soft-action" id="ssCreateGroup">＋ Criar grupo</button></div><div id="ssCustomGroupResults" class="ss-custom-group-grid"><div class="empty-feed">Carregando grupos…</div></div></section><div id="socialSearchResults">'+(q?'<div class="empty-feed">Pesquisando…</div>':'<div class="empty-feed"><div class="empty-icon">⌕</div><h3>O que você quer descobrir?</h3><p>Digite um nome, @usuário, assunto, hashtag, cidade ou destino para encontrar conteúdo na comunidade.</p></div>')+'</div></section>';
 const form=$('socialSearchForm'),input=$('socialSearchInput');form.addEventListener('submit',e=>{e.preventDefault();searchText=input.value.trim();socialSearch(byPlace)});
 const switchSearch=mode=>{searchText=input.value.trim();socialSearch(mode)};
 $('ssAllTab').onclick=()=>switchSearch(false);$('ssPlaceTab').onclick=()=>switchSearch(true);
 $(byPlace?'ssPlaceTab':'ssAllTab').classList.add('blue');
 $(byPlace?'ssAllTab':'ssPlaceTab').classList.add('light');
 if(byPlace){
  document.querySelector('.ss-custom-groups-search').remove();$('socialSearchResults').remove();
  $('ssPlaces').hidden=false;input.placeholder='Cidade, bairro, praia ou estabelecimento';
  if(!term)input.focus();
  return locationResults(term);
 }
 const searchBox=$('socialSearchResults');
 searchBox.onclick=e=>{const button=e.target.closest('[data-search-place]');if(button){input.value=button.dataset.searchPlace;switchSearch(true)}};
 $('ssCreateGroup')?.addEventListener('click',createCustomGroupModal);
 loadCustomGroupSearch(term).catch(error=>{console.warn('Busca de grupos indisponível:',error);const box=$('ssCustomGroupResults');if(box)box.innerHTML='<p class="muted small">Não foi possível carregar os grupos agora.</p>'});
 if(!term)return;
 const pattern='%'+term.replace(/[%_*,()"\\]/g,' ').trim()+'%';
 try{
  const [pr,po,st,re]=await Promise.all([
   sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge').or('full_name.ilike.'+pattern+',username.ilike.'+pattern+',city.ilike.'+pattern+',state.ilike.'+pattern+',country.ilike.'+pattern).limit(20),
   sb.from('posts').select('id,author_id,content,media_url,location,hashtags,created_at,profiles!posts_author_id_fkey(full_name,username,avatar_url)').or('content.ilike.'+pattern+',location.ilike.'+pattern).order('created_at',{ascending:false}).limit(30),
   sb.from('stories').select('id,author_id,caption,media_url,media_type,created_at,profiles!stories_author_id_fkey(full_name,username,avatar_url)').gt('expires_at',new Date().toISOString()).ilike('caption',pattern).order('created_at',{ascending:false}).limit(12),
   sb.from('resorts').select('id,name,city,state,cover_url,model').eq('is_catalog',true).or('name.ilike.'+pattern+',city.ilike.'+pattern+',state.ilike.'+pattern).limit(15)
  ]);
  for(const x of [pr,po,st,re])if(x.error)throw x.error;
  const people=pr.data||[],postsFound=po.data||[],storiesFound=st.data||[],places=re.data||[];
  const ids=postsFound.map(x=>x.id);let media=[];if(ids.length){const m=await sb.from('post_media').select('id,post_id,media_url,media_type').in('post_id',ids);if(m.error)throw m.error;media=m.data||[]}
  const peopleHtml=people.map(p=>'<button class="social-result-person" data-publicprofile="'+p.id+'"><span class="social-result-avatar">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="">':esc((p.full_name||'V')[0].toUpperCase()))+'</span><span class="social-result-copy"><b>'+esc(p.full_name||'Viajante')+(p.has_verified_badge?' ✓':'')+'</b><small>@'+esc(p.username||'viajante')+' · '+esc([p.city,p.state,p.country].filter(Boolean).join(', ')||'SwapStay')+'</small><em>'+esc(p.bio||'')+'</em></span><span class="social-result-kind">Perfil →</span></button>').join('');
  const postsHtml=postsFound.map(p=>{const m=media.filter(x=>x.post_id===p.id),f=m[0],url=f?.media_url||p.media_url,video=f?.media_type==='video'||/\.(mp4|webm|mov)(\?|$)/i.test(url||'');return '<article class="social-result-post"><div class="social-result-posthead">'+(p.profiles?.avatar_url?'<img src="'+esc(p.profiles.avatar_url)+'" alt="">':'<span>◎</span>')+'<div><b>'+esc(p.profiles?.full_name||'Viajante')+'</b><small>@'+esc(p.profiles?.username||'viajante')+' · '+esc(p.location||'')+'</small></div></div><p>'+esc(p.content||'')+'</p>'+(url?(video?'<video src="'+esc(url)+'" controls playsinline preload="metadata"></video>':'<img src="'+esc(url)+'" alt="Foto da publicação" loading="lazy">'):'')+'<button class="social-result-open" data-profilepost="'+p.id+'">Ver publicação →</button></article>'}).join('');
  const storiesHtml=storiesFound.map(x=>'<button class="social-result-person" data-story="'+x.id+'"><span class="social-result-avatar">'+(x.profiles?.avatar_url?'<img src="'+esc(x.profiles.avatar_url)+'" alt="">':'◉')+'</span><span class="social-result-copy"><b>'+esc(x.profiles?.full_name||'Viajante')+'</b><small>@'+esc(x.profiles?.username||'viajante')+' · Story</small><em>'+esc(x.caption||'')+'</em></span><span class="social-result-kind">Story →</span></button>').join('');
  const placesHtml=places.map(p=>'<button class="social-result-place" data-resort="'+p.id+'">'+(p.cover_url?'<img src="'+esc(p.cover_url)+'" alt="">':'<span class="social-place-icon">⌖</span>')+'<span><b>'+esc(p.name)+'</b><small>'+esc([p.city,p.state].filter(Boolean).join(', '))+'</small></span><i>Ver lugar →</i></button>').join('');
  const locs=[...new Set([...people.map(p=>[p.city,p.state,p.country].filter(Boolean).join(', ')),...postsFound.map(p=>p.location).filter(Boolean),...places.map(p=>[p.city,p.state].filter(Boolean).join(', '))])].filter(Boolean);
  searchBox.innerHTML='<section class="social-result-section"><h2>Perfis <small>'+people.length+'</small></h2>'+(peopleHtml||'<p class="muted small">Nenhum perfil encontrado.</p>')+'</section><section class="social-result-section"><h2>Publicações, fotos e vídeos <small>'+postsFound.length+'</small></h2>'+(postsHtml||'<p class="muted small">Nenhuma publicação encontrada.</p>')+'</section><section class="social-result-section"><h2>Stories <small>'+storiesFound.length+'</small></h2>'+(storiesHtml||'<p class="muted small">Nenhum story encontrado com esse texto.</p>')+'</section><section class="social-result-section"><h2>Lugares e destinos <small>'+places.length+'</small></h2>'+(placesHtml||'<p class="muted small">Nenhum destino cadastrado encontrado.</p>')+(locs.length?'<div class="social-location-tags">'+locs.map(x=>'<button class="chip" data-search-place="'+esc(x)+'">⌖ '+esc(x)+'</button>').join('')+'</div>':'')+'</section>';
 }catch(e){console.error('social search',e);searchBox.innerHTML='<div class="card"><b>Não foi possível concluir a pesquisa.</b><p class="muted">'+esc(e.message||'Tente novamente.')+'</p><button class="btn light" data-reload>Recarregar</button></div>'}
}

async function loadCustomGroupSearch(term='',limit=24){
 const box=$('ssCustomGroupResults');if(!box)return;
 const request=Symbol();box.currentRequest=request;
 const uid=user?.id,onlyPublic=box.dataset.directory==='public';
 const current=()=>box.isConnected&&box.currentRequest===request&&user?.id===uid;
 const clean=String(term||'').replace(/[^\p{L}\p{N} -]/gu,' ').replace(/\s+/g,' ').trim().slice(0,80);
 // RLS authorizes the social search. The public Club directory also excludes the viewer's own private groups.
 let query=sb.from('swapstay_custom_groups').select('id,name,description,emoji,visibility,join_policy,creator_id,created_at');
 if(onlyPublic||!uid)query=query.eq('visibility','public');
 if(clean)query=query.or('name.ilike.*'+clean+'*,description.ilike.*'+clean+'*');
 query=query.order('created_at',{ascending:false}).order('id');
 const groups=[];
 for(let offset=0;offset<=limit;offset+=100){
  const size=Math.min(limit+1-offset,100);
  const result=await query.range(offset,offset+size-1);
  if(!current())return;
  if(result.error)throw result.error;
  const rows=result.data||[];
  groups.push(...rows);if(rows.length<size)break;
 }
 const more=groups.length>limit;
 if(more)groups.length=limit;
 if(!groups.length){box.signature=null;box.innerHTML='<div class="ss-custom-group-empty"><span>✦</span><b>'+(clean?'Nenhum grupo encontrado ainda.':'Sua próxima comunidade pode começar aqui.')+'</b><small>Crie um grupo público ou privado e convide seus viajantes.</small><button type="button" class="btn light ss-soft-action" id="ssCreateGroupEmpty">Criar meu grupo</button></div>';box.querySelector('#ssCreateGroupEmpty')?.addEventListener('click',createCustomGroupModal);return}
 const ids=groups.map(group=>group.id);
 const membershipById=new Map();
 if(uid)for(let i=0;i<ids.length;i+=40){
  const memberships=await sb.from('swapstay_custom_group_members').select('group_id,role,status').eq('user_id',uid).in('group_id',ids.slice(i,i+40));
  if(!current())return;
  if(memberships.error)throw memberships.error;
  for(const row of memberships.data||[])membershipById.set(row.group_id,row);
 }
 const signature=JSON.stringify([groups,[...membershipById],more,clean,uid]);
 if(signature===box.signature)return;
 box.signature=signature;
 box.innerHTML=groups.map(group=>{
  const membership=membershipById.get(group.id),isMember=membership?.status==='active',pending=membership?.status==='pending',isPrivate=group.visibility==='private';
  const isCreator=!!user&&group.creator_id===user.id;
  const action=!user?'<button type="button" class="btn blue sm ss-soft-action" data-authopen>Entrar para participar</button>':
   isMember?'<button type="button" class="btn light sm ss-soft-action" data-custom-group-open="'+group.id+'">Abrir grupo</button>':
   pending?'<button type="button" class="btn light sm" disabled>Solicitação enviada</button>':
   isPrivate?'<span class="ss-private-label">Convite privado</span>':
   '<button type="button" class="btn blue sm ss-soft-action" data-custom-group-join="'+group.id+'">'+(group.join_policy==='approval'?'Solicitar entrada':'Entrar no grupo')+'</button>';
  return '<article class="ss-custom-group-card"><div class="ss-custom-group-symbol">'+esc(group.emoji||'✈️')+'</div><div class="ss-custom-group-card-copy"><div class="ss-custom-group-card-title"><b data-no-translate>'+esc(group.name)+'</b><span>'+(isPrivate?'🔒 Privado':'🌎 Público')+'</span></div><p data-no-translate>'+esc(group.description||'Comunidade de viajantes do SwapStay.')+'</p><small>'+(group.join_policy==='approval'?'Entrada com aprovação':'Entrada livre')+'</small></div><div class="ss-custom-group-card-action">'+action+(isMember?'':'<button type="button" class="ss-link-button" data-custom-group-open="'+group.id+'">Conhecer ↗</button>')+(isCreator?'<button type="button" class="ss-link-button danger" data-custom-group-delete="'+group.id+'">Excluir meu grupo</button>':'')+'</div></article>';
 }).join('');
 if(more){
  const next=document.createElement('button');next.type='button';next.className='btn light';next.textContent='Ver mais grupos';
  next.onclick=()=>{box.dataset.limit=String(limit+24);next.disabled=true;loadCustomGroupSearch(term,limit+24).catch(error=>{next.disabled=false;err(error)})};
  box.append(next);
 }
 box.querySelectorAll('[data-custom-group-join]').forEach(button=>button.onclick=async()=>{
  if(!button.isConnected||button.disabled||uid!==user?.id)return;
  const groupId=button.dataset.customGroupJoin,original=button.textContent;
  button.disabled=true;button.textContent='Entrando…';
  try{
   const status=await joinCustomGroup(groupId);
   if(!status||uid!==user?.id)return;
   void refreshMyGroups();
   if(!button.isConnected)return;
   button.textContent=status==='active'?'✓ Você participa':'Solicitação enviada';
   button.classList.remove('blue');button.classList.add('light');
   delete button.dataset.customGroupJoin;
   button.setAttribute('aria-pressed',String(status==='active'));
   if(status==='active'){
    button.disabled=false;
    button.onclick=()=>{if(uid===user?.id)openCustomGroupRoom(groupId).catch(err)};
   }
  }catch(error){
   if(!button.isConnected||uid!==user?.id)return;
   button.disabled=false;button.textContent=original;err(error);
  }
 });
 box.querySelectorAll('[data-custom-group-open]').forEach(button=>button.addEventListener('click',()=>openCustomGroupRoom(button.dataset.customGroupOpen).catch(err)));
 box.querySelectorAll('[data-custom-group-delete]').forEach(button=>button.addEventListener('click',async()=>{
  if(!user||button.dataset.busy==='true')return;
  if(!confirm('Excluir este grupo permanentemente? As publicações, comentários e membros também serão removidos.'))return;
  button.dataset.busy='true';button.disabled=true;
  try{
   const deleted=await sb.from('swapstay_custom_groups').delete().eq('id',button.dataset.customGroupDelete).eq('creator_id',user.id).select('id').maybeSingle();
   if(deleted.error)throw deleted.error;
   if(!deleted.data)throw new Error('Não foi possível confirmar que este grupo pertence à sua conta.');
   toast('Grupo excluído.');void refreshMyGroups();await loadCustomGroupSearch(term,limit);
  }catch(error){button.disabled=false;delete button.dataset.busy;err(error)}
 }));
}

function createCustomGroupModal(){
 if(!user){openAuth('Entre ou crie sua conta para criar seu próprio grupo.');return}
 modal('Criar grupo no SwapStay','<form id="ssCustomGroupForm" class="ss-custom-group-form" novalidate><label class="label" for="ssGroupName">Nome do grupo</label><input class="input" id="ssGroupName" name="name" maxlength="60" minlength="3" required placeholder="Ex.: Viajantes do Nordeste"><label class="label" for="ssGroupDescription">Sobre o grupo</label><textarea class="input" id="ssGroupDescription" name="description" maxlength="500" rows="3" placeholder="Conte o que as pessoas vão compartilhar por aqui."></textarea><div class="formgrid"><div><label class="label" for="ssGroupEmoji">Ícone</label><select class="input" id="ssGroupEmoji" name="emoji"><option value="✈️">✈️</option><option value="🏖️">🏖️</option><option value="🏔️">🏔️</option><option value="🌴">🌴</option><option value="👨‍👩‍👧‍👦">👨‍👩‍👧‍👦</option><option value="🍽️">🍽️</option><option value="🎒">🎒</option><option value="🌎">🌎</option><option value="🏨">🏨</option></select></div><div><label class="label" for="ssGroupVisibility">Privacidade</label><select class="input" id="ssGroupVisibility" name="visibility"><option value="public">Público</option><option value="private">Privado · somente convidados</option></select></div></div><label class="label" for="ssGroupJoinPolicy">Como as pessoas entram?</label><select class="input" id="ssGroupJoinPolicy" name="join_policy"><option value="open">Entrada livre</option><option value="approval">Precisa da minha aprovação</option></select><p class="ss-form-hint">Em grupos privados, somente você e as pessoas convidadas poderão encontrar e acessar o conteúdo.</p><p id="ssGroupCreateFeedback" class="ss-group-create-feedback" role="status" aria-live="polite"></p><div class="ss-custom-group-form-actions"><button type="button" class="btn light ss-soft-action" data-close>Cancelar</button><button type="submit" class="btn blue ss-soft-action" id="ssCreateGroupSubmit">Criar grupo</button></div></form>');
 const root=$('modalroot'),form=root.querySelector('#ssCustomGroupForm');
 root.querySelector('.modalback')?.classList.add('ss-custom-group-modal-backdrop');
 root.querySelector('.modal')?.classList.add('ss-custom-group-modal');
 if(!form)return;
 const button=form.querySelector('#ssCreateGroupSubmit'),feedback=form.querySelector('#ssGroupCreateFeedback');
 let submitting=false;
 const showError=message=>{if(feedback){feedback.textContent=message;feedback.classList.add('visible')}else toast(message)};
 form.addEventListener('submit',async event=>{
  event.preventDefault();event.stopPropagation();
  if(submitting)return;
  const data=new FormData(form),name=String(data.get('name')||'').trim(),description=String(data.get('description')||'').trim();
  if(name.length<3){showError('Digite um nome com pelo menos 3 caracteres.');form.querySelector('#ssGroupName')?.focus();return}
  submitting=true;button.disabled=true;button.textContent='Criando grupo…';button.setAttribute('aria-busy','true');
  try{
   let sessionResult=await sb.auth.getSession();
   if(sessionResult.error)throw new Error('Não foi possível validar sua sessão. Tente novamente.');
   let session=sessionResult.data.session;
   if(!session?.access_token){
    const refreshed=await sb.auth.refreshSession();
    if(refreshed.error||!refreshed.data.session?.access_token)throw new Error('Sua sessão expirou. Entre novamente para criar o grupo.');
    session=refreshed.data.session;
   }
   if(session.user?.id&&user?.id&&session.user.id!==user.id)throw new Error('Sua sessão mudou. Atualize a página e tente novamente.');
   const payload={p_name:name,p_description:description,p_emoji:String(data.get('emoji')||'✈️'),p_visibility:String(data.get('visibility')||'public'),p_join_policy:String(data.get('join_policy')||'open')};
   const created=await sb.rpc('create_swapstay_custom_group',payload);
   if(created.error){
    console.error('[SwapStay] create_swapstay_custom_group failed',created.error);
    const detail=created.error.message||created.error.details||created.error.hint||'Erro não identificado';
    throw new Error('Não foi possível criar o grupo: '+detail);
   }
   const createdId=typeof created.data==='string'?created.data:created.data?.id;
   if(!createdId)throw new Error('O banco não retornou o identificador do grupo. Nenhum grupo foi confirmado.');
   void refreshMyGroups();
   const verify=await sb.from('swapstay_custom_groups').select('id,creator_id').eq('id',createdId).maybeSingle();
   if(verify.error){closeModal();toast('Grupo criado. Consulte Meus Grupos no Club para abrir.');return}
   if(!verify.data||verify.data.creator_id!==session.user.id)throw new Error('O banco não confirmou o grupo na sua conta. Atualize a lista antes de tentar novamente.');
   closeModal();
   toast('Grupo criado com sucesso! Abrindo sua comunidade…');
   void loadCustomGroupSearch('').catch(()=>{});
   try{await openCustomGroupRoom(createdId)}catch(roomError){console.error('[SwapStay] group created but room failed to open',roomError);toast('Seu grupo foi criado e salvo. Ele já está na lista; tente abri-lo novamente.')}
  }catch(error){
   console.error('[SwapStay] group creation flow failed',error);
   showError(error?.message||'Falha ao criar grupo. Tente novamente.');
   submitting=false;button.disabled=false;button.textContent='Criar grupo';button.removeAttribute('aria-busy');
  }
 });
}
async function joinCustomGroup(groupId){
 if(!groupId||window.__ssSignedOut)return;
 const account=user?.id,session=socialSession,route=navigationVersion;
 const valid=()=>session===socialSession&&account===user?.id&&route===navigationVersion&&!window.__ssSignedOut;
 if(!user){openAuth('Entre para participar deste grupo.');return}
 const groupResult=await sb.from('swapstay_custom_groups').select('id,visibility,join_policy').eq('id',groupId).maybeSingle();
 if(!valid())return;
 if(groupResult.error)throw groupResult.error;if(!groupResult.data)throw new Error('Este grupo não está disponível.');
 const group=groupResult.data;if(group.visibility==='private')throw new Error('Este grupo aceita somente convites.');
 const status=group.join_policy==='approval'?'pending':'active';
 const joined=await sb.from('swapstay_custom_group_members').insert({group_id:groupId,user_id:account,role:'member',status});
 if(!valid())return;
 if(joined.error&&joined.error.code!=='23505')throw joined.error;
 if(joined.error?.code==='23505'){
  const current=await sb.from('swapstay_custom_group_members').select('status').eq('group_id',groupId).eq('user_id',account).maybeSingle();
  if(!valid())return;
  if(current.error)throw current.error;
  if(!['active','pending'].includes(current.data?.status))throw Error('Não foi possível confirmar sua participação. Atualize o grupo e tente novamente.');
  return current.data.status;
 }
 return status;
}

let groupRoomSequence=0;
async function openCustomGroupRoom(groupId){
 if(!groupId||window.__ssSignedOut)return;
 const account=user?.id,session=socialSession,route=navigationVersion,request=++groupRoomSequence;
 const previous=$('modalroot').firstElementChild;
 const current=()=>session===socialSession&&account===user?.id&&route===navigationVersion&&
   request===groupRoomSequence&&!window.__ssSignedOut;
 const ready=()=>current()&&previous===$('modalroot').firstElementChild;
 const groupResult=await sb.from('swapstay_custom_groups').select('id,name,description,emoji,visibility,join_policy,creator_id,created_at').eq('id',groupId).maybeSingle();
 if(!ready())return;
 if(groupResult.error)throw groupResult.error;if(!groupResult.data){toast('Este grupo não está disponível para sua conta.');return}
 const group=groupResult.data;
 const membershipResult=user?await sb.from('swapstay_custom_group_members').select('role,status').eq('group_id',groupId).eq('user_id',user.id).maybeSingle():{data:null,error:null};
 if(!ready())return;
 if(membershipResult.error)throw membershipResult.error;
 const membership=membershipResult.data,isCreator=group.creator_id===user?.id,isMember=membership?.status==='active'||isCreator,isAdmin=isCreator||(isMember&&['owner','admin'].includes(membership?.role));
 const [postResult,memberResult]=await Promise.all([
  sb.from('swapstay_custom_group_posts').select('id,group_id,author_id,content,created_at').eq('group_id',groupId).order('created_at',{ascending:false}).limit(40),
  isMember?sb.from('swapstay_custom_group_members').select('user_id,role,status,joined_at').eq('group_id',groupId).order('joined_at',{ascending:true}).limit(100):Promise.resolve({data:[],error:null})
 ]);
 if(!ready())return;
 if(postResult.error)throw postResult.error;if(memberResult.error)throw memberResult.error;
 const postRows=postResult.data||[],memberRows=memberResult.data||[],postIds=postRows.map(row=>row.id);
 const [commentsResult,reactionsResult]=postIds.length?await Promise.all([
  sb.from('swapstay_custom_group_comments').select('id,post_id,author_id,content,created_at').in('post_id',postIds).order('created_at',{ascending:true}),
  sb.from('swapstay_custom_group_reactions').select('post_id,user_id,reaction').in('post_id',postIds)
 ]):[{data:[],error:null},{data:[],error:null}];
 if(!ready())return;
 if(commentsResult.error)throw commentsResult.error;if(reactionsResult.error)throw reactionsResult.error;
 const comments=commentsResult.data||[],reactions=reactionsResult.data||[];
 const profileIds=[...new Set([...postRows.map(row=>row.author_id),...comments.map(row=>row.author_id),...memberRows.map(row=>row.user_id),group.creator_id].filter(Boolean))];
 const profilesResult=profileIds.length?await sb.from('profile_directory').select('id,full_name,username,avatar_url,has_verified_badge').in('id',profileIds):{data:[],error:null};
 if(!ready())return;
 if(profilesResult.error)throw profilesResult.error;
 const profileById=new Map((profilesResult.data||[]).map(row=>[row.id,row]));
 const myLikes=new Set(reactions.filter(row=>row.user_id===user?.id&&row.reaction==='like').map(row=>row.post_id));
 const memberMarkup=memberRows.map(row=>{const person=profileById.get(row.user_id)||{},isSelf=row.user_id===user?.id;return '<div class="ss-group-member"><span class="ss-group-avatar">'+(person.avatar_url?'<img src="'+esc(person.avatar_url)+'" alt="">':esc((person.full_name||'V')[0]))+'</span><span><b>'+esc(person.full_name||'Viajante')+'</b><small>@'+esc(person.username||'viajante')+' · '+esc(row.role==='owner'?'Criador':row.role==='admin'?'Administrador':'Membro')+'</small></span>'+(isAdmin&&!isSelf&&row.role!=='owner'?'<button type="button" class="ss-link-button" data-group-remove="'+row.user_id+'">Remover</button>':'')+'</div>'}).join('');
 const pendingMarkup=isAdmin?memberRows.filter(row=>row.status==='pending').map(row=>{const person=profileById.get(row.user_id)||{};return '<div class="ss-group-member"><span class="ss-group-avatar">'+esc((person.full_name||'V')[0])+'</span><span><b>'+esc(person.full_name||'Viajante')+'</b><small>Solicitou entrada</small></span><button type="button" class="btn blue sm ss-soft-action" data-group-approve="'+row.user_id+'">Aprovar</button></div>'}).join(''):'';
 const postsMarkup=postRows.map(post=>{
  const author=profileById.get(post.author_id)||{},postComments=comments.filter(row=>row.post_id===post.id),likes=reactions.filter(row=>row.post_id===post.id&&row.reaction==='like').length;
  return '<article class="ss-group-post"><div class="ss-group-post-head"><span class="ss-group-avatar">'+(author.avatar_url?'<img src="'+esc(author.avatar_url)+'" alt="">':esc((author.full_name||'V')[0]))+'</span><span><b>'+esc(author.full_name||'Viajante')+'</b><small>@'+esc(author.username||'viajante')+' · '+date(post.created_at)+'</small></span></div><p>'+esc(post.content)+'</p><div class="ss-group-post-actions"><button type="button" class="ss-link-button '+(myLikes.has(post.id)?'active':'')+'" data-group-like="'+post.id+'">'+(myLikes.has(post.id)?'♥ Curtido':'♡ Curtir')+' · '+likes+'</button><span>'+postComments.length+' comentários</span></div><div class="ss-group-comments">'+postComments.map(comment=>{const person=profileById.get(comment.author_id)||{};return '<div><b>'+esc(person.full_name||'Viajante')+'</b><span>'+esc(comment.content)+'</span></div>'}).join('')+'</div>'+(isMember?'<form class="ss-group-comment-form" data-group-comment="'+post.id+'"><input class="input" name="content" maxlength="2000" placeholder="Escreva um comentário…" required><button class="btn light sm ss-soft-action" type="submit">Enviar</button></form>':'')+'</article>';
 }).join('');
 const owner=profileById.get(group.creator_id)||{};
 const roomBody='<div class="ss-group-room"><header class="ss-group-room-hero"><span class="ss-group-room-emoji">'+esc(group.emoji||'✈️')+'</span><div><span class="home-overline">'+(group.visibility==='private'?'GRUPO PRIVADO':'COMUNIDADE DE VIAJANTES')+'</span><h2>'+esc(group.name)+'</h2><p>'+esc(group.description||'Um espaço para compartilhar experiências de viagem.')+'</p><small>Criado por '+esc(owner.full_name||'Viajante')+' · '+memberRows.filter(row=>row.status==='active').length+' membros'+(group.join_policy==='approval'?' · entrada com aprovação':'')+'</small></div></header>'+
 (!isMember?'<div class="ss-group-locked-note">'+(membership?.status==='pending'?'Sua solicitação está aguardando aprovação.':group.visibility==='private'?'Este grupo é privado. Peça ao criador um convite.':'Entre no grupo para publicar, comentar e ver os membros.')+'</div>':'')+
 (isMember?'<div class="ss-group-room-tabs"><span>✦ Mural</span><span>♙ '+memberRows.filter(row=>row.status==='active').length+' membros</span><span>◎ Comunidade</span></div><form id="ssGroupPostForm" class="ss-group-composer"><textarea class="input" name="content" maxlength="5000" rows="3" required placeholder="Compartilhe uma dica, foto ou história com o grupo…"></textarea><div><small>Publicação em texto · até 5.000 caracteres</small><button class="btn blue ss-soft-action" type="submit">Publicar</button></div></form>':'')+
 '<section class="ss-group-room-content"><div class="ss-group-feed">'+(postsMarkup||'<div class="ss-custom-group-empty"><span>✈️</span><b>O mural está começando agora.</b><small>Seja a primeira pessoa a compartilhar uma história de viagem.</small></div>')+'</div><aside class="ss-group-sidebar">'+(isMember?'<section class="ss-group-side-card"><h3>Viajantes do grupo</h3>'+memberMarkup+'</section>':'')+(isAdmin?'<section class="ss-group-side-card"><h3>Solicitações pendentes</h3>'+(pendingMarkup||'<small>Nenhuma solicitação aguardando.</small>')+'</section><section class="ss-group-side-card"><h3>Convidar viajantes</h3><form id="ssGroupInviteSearch"><input class="input" name="query" placeholder="Buscar por nome ou @usuário" required><button class="btn light sm ss-soft-action" type="submit">Buscar pessoas</button></form><div id="ssGroupInviteResults"></div></section>':'')+'</aside></div>'+
 (isMember?'<div class="ss-group-room-footer">'+(isCreator?'':'<button type="button" class="btn light ss-soft-action" id="ssGroupLeave">Sair do grupo</button>')+(isCreator?'<button type="button" class="ss-link-button danger" id="ssGroupDelete">Excluir meu grupo</button>':'')+'</div>':'')+
 (!isMember&&membership?.status!=='pending'&&group.visibility==='public'?'<div class="ss-group-room-footer"><button type="button" class="btn blue ss-soft-action" id="ssGroupJoin">'+(group.join_policy==='approval'?'Solicitar entrada':'Entrar no grupo')+'</button></div>':'')+'</div>';
 modal('Grupo · '+group.name,roomBody);
 const root=$('modalroot'),dialog=root.querySelector('.modal');dialog?.classList.add('ss-custom-group-modal');
 const active=()=>current()&&dialog?.isConnected;
 root.querySelector('#ssGroupDelete')?.addEventListener('click',async event=>{
  if(!active())return;
  const button=event.currentTarget;if(button.dataset.busy==='true')return;
  if(!confirm('Excluir este grupo permanentemente? As publicações, comentários e membros também serão removidos.'))return;
  button.dataset.busy='true';button.disabled=true;button.textContent='Excluindo…';
  try{
   const deleted=await sb.from('swapstay_custom_groups').delete().eq('id',groupId).eq('creator_id',user.id).select('id').maybeSingle();
   if(!active())return;
   if(deleted.error)throw deleted.error;
   if(!deleted.data)throw new Error('Não foi possível confirmar que este grupo pertence à sua conta.');
   closeModal();void refreshMyGroups();toast('Grupo excluído.');await loadCustomGroupSearch($('groupPublicFilter')?.value??searchText);
  }catch(error){button.disabled=false;button.textContent='Excluir meu grupo';delete button.dataset.busy;err(error)}
 });
 root.querySelector('#ssGroupPostForm')?.addEventListener('submit',async event=>{event.preventDefault();if(!active())return;const form=event.currentTarget,button=form.querySelector('button[type=submit]'),content=String(new FormData(form).get('content')||'').trim();if(!content||button.disabled)return;button.disabled=true;try{const result=await sb.from('swapstay_custom_group_posts').insert({group_id:groupId,author_id:user.id,content});if(!active())return;if(result.error)throw result.error;await openCustomGroupRoom(groupId)}catch(error){if(active()){button.disabled=false;err(error)}}});
 root.querySelectorAll('[data-group-comment]').forEach(form=>form.addEventListener('submit',async event=>{event.preventDefault();if(!active())return;const button=form.querySelector('button'),content=String(new FormData(form).get('content')||'').trim();if(!content||button.disabled)return;button.disabled=true;try{const result=await sb.from('swapstay_custom_group_comments').insert({post_id:form.dataset.groupComment,author_id:user.id,content});if(!active())return;if(result.error)throw result.error;await openCustomGroupRoom(groupId)}catch(error){if(active()){button.disabled=false;err(error)}}}));
 root.querySelectorAll('[data-group-like]').forEach(button=>button.addEventListener('click',async()=>{if(!active()||button.disabled)return;button.disabled=true;try{const postId=button.dataset.groupLike;if(myLikes.has(postId)){const result=await sb.from('swapstay_custom_group_reactions').delete().eq('post_id',postId).eq('user_id',user.id).eq('reaction','like');if(!active())return;if(result.error)throw result.error}else{const result=await sb.from('swapstay_custom_group_reactions').insert({post_id:postId,user_id:user.id,reaction:'like'});if(!active())return;if(result.error&&result.error.code!=='23505')throw result.error}await openCustomGroupRoom(groupId)}catch(error){if(active()){button.disabled=false;err(error)}}}));
 root.querySelector('#ssGroupInviteSearch')?.addEventListener('submit',async event=>{event.preventDefault();if(!active())return;const form=event.currentTarget,q=String(new FormData(form).get('query')||'').replace(/^@/,'').replace(/[%_]/g,'').trim(),target=root.querySelector('#ssGroupInviteResults');if(q.length<2){target.innerHTML='<small>Digite pelo menos 2 caracteres.</small>';return}target.textContent='Buscando…';try{const [byName,byHandle]=await Promise.all([sb.from('profiles').select('id,full_name,username,avatar_url').ilike('full_name','%'+q+'%').neq('id',user.id).limit(8),sb.from('profiles').select('id,full_name,username,avatar_url').ilike('username','%'+q+'%').neq('id',user.id).limit(8)]);if(!active())return;if(byName.error)throw byName.error;if(byHandle.error)throw byHandle.error;const people=[...new Map([...(byName.data||[]),...(byHandle.data||[])].map(person=>[person.id,person])).values()];target.innerHTML=people.length?people.map(person=>'<div class="ss-group-invite-person"><span class="ss-group-avatar">'+(person.avatar_url?'<img src="'+esc(person.avatar_url)+'" alt="">':esc((person.full_name||'V')[0]))+'</span><span><b>'+esc(person.full_name||'Viajante')+'</b><small>@'+esc(person.username||'viajante')+'</small></span><button type="button" class="btn light sm ss-soft-action" data-group-invite="'+person.id+'">Adicionar</button></div>').join(''):'<small>Nenhuma pessoa encontrada.</small>';target.querySelectorAll('[data-group-invite]').forEach(button=>button.addEventListener('click',async()=>{if(!active()||button.disabled)return;button.disabled=true;try{const targetUserId=button.dataset.groupInvite;const added=await sb.from('swapstay_custom_group_members').insert({group_id:groupId,user_id:targetUserId,role:'member',status:'active',invited_by:user.id});if(!active())return;if(added.error?.code==='23505'){const existing=await sb.from('swapstay_custom_group_members').select('status').eq('group_id',groupId).eq('user_id',targetUserId).maybeSingle();if(!active())return;if(existing.error)throw existing.error;if(!existing.data)throw added.error;if(existing.data.status==='pending'){const approved=await sb.from('swapstay_custom_group_members').update({status:'active',invited_by:user.id}).eq('group_id',groupId).eq('user_id',targetUserId).eq('status','pending').select('user_id').maybeSingle();if(!active())return;if(approved.error)throw approved.error;if(!approved.data){const current=await sb.from('swapstay_custom_group_members').select('status').eq('group_id',groupId).eq('user_id',targetUserId).maybeSingle();if(!active())return;if(current.error)throw current.error;if(current.data?.status!=='active')throw new Error('Não foi possível concluir o convite. Atualize o grupo e tente novamente.')}}}else if(added.error)throw added.error;toast('Viajante adicionado ao grupo.');await openCustomGroupRoom(groupId)}catch(error){if(active()){button.disabled=false;err(error)}}}))}catch(error){target.textContent='Não foi possível buscar pessoas.';err(error)}});
 root.querySelectorAll('[data-group-approve]').forEach(button=>button.addEventListener('click',async()=>{if(!active()||button.disabled)return;button.disabled=true;try{const result=await sb.from('swapstay_custom_group_members').update({status:'active'}).eq('group_id',groupId).eq('user_id',button.dataset.groupApprove);if(!active())return;if(result.error)throw result.error;toast('Entrada aprovada.');await openCustomGroupRoom(groupId)}catch(error){if(active()){button.disabled=false;err(error)}}}));
 root.querySelectorAll('[data-group-remove]').forEach(button=>button.addEventListener('click',async()=>{if(!active()||!confirm('Remover esta pessoa do grupo?'))return;button.disabled=true;try{const result=await sb.from('swapstay_custom_group_members').delete().eq('group_id',groupId).eq('user_id',button.dataset.groupRemove);if(!active())return;if(result.error)throw result.error;await openCustomGroupRoom(groupId)}catch(error){if(active()){button.disabled=false;err(error)}}}));
 root.querySelector('#ssGroupJoin')?.addEventListener('click',async event=>{if(!active())return;if(!user){openAuth('Entre para participar deste grupo.');return}const el=event.currentTarget;if(el.dataset.busy==='true')return;el.dataset.busy='true';el.disabled=true;const original=el.textContent;el.textContent='Entrando…';try{const status=await joinCustomGroup(groupId);if(!active()||!status)return;void refreshMyGroups();el.textContent=status==='active'?'✓ Você participa':'Solicitação enviada';el.classList.remove('blue');el.classList.add('light');el.removeAttribute('id');el.setAttribute('aria-pressed',status==='active'?'true':'false');delete el.dataset.busy;if(status==='active')await openCustomGroupRoom(groupId)}catch(error){el.disabled=false;el.textContent=original;delete el.dataset.busy;err(error)}});
 root.querySelector('#ssGroupLeave')?.addEventListener('click',async()=>{if(!active()||!confirm('Deseja sair deste grupo?'))return;const result=await sb.from('swapstay_custom_group_members').delete().eq('group_id',groupId).eq('user_id',user.id);if(!active())return;if(result.error){err(result.error);return}closeModal();void refreshMyGroups();toast('Você saiu do grupo.')});

}

const staysModule=()=>import('./stays.js?v=20270102-global-v43');
let stayFilters={};
async function hostPropertyDetails(id){
 const stays=await staysModule(),types=await stays.getTypes(sb);
 const result=await sb.from('host_properties').select(types.length?stays.fields:stays.baseFields).eq('id',id).eq('publication_status','published').maybeSingle();
 if(result.error)throw result.error;if(!result.data){toast('Esta propriedade não está disponível.');return;}
 const p=result.data,owner=await sb.from('profile_directory').select('id,full_name,username,avatar_url,has_verified_badge').eq('id',p.owner_id).maybeSingle();
 if(owner.error)throw owner.error;
 const host=owner.data||{},photos=p.photo_urls||[],place=[p.city,p.state,p.country].filter(Boolean).join(', ');
 const mapUrl='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place);
 modal(p.title,'<div class="host-property-modal">'+(photos.length?'<div class="host-property-gallery">'+photos.map(url=>'<img loading="lazy" src="'+esc(url)+'" alt="'+esc(p.title)+'">').join('')+'</div>':'')+'<p class="home-overline">'+esc(types.find(t=>t.code===p.property_type)?.[appLanguage]||'Hospedagem')+'</p><h3>'+esc(p.title)+'</h3>'+stays.facts(p,appLanguage,esc)+'<p>'+esc(p.description||'')+'</p><p>⌖ '+esc(place)+'</p><a class="btn light" href="'+mapUrl+'" target="_blank" rel="noopener noreferrer">Ver localização no mapa ↗</a><div class="host-property-owner"><span>'+(host.avatar_url?'<img src="'+esc(host.avatar_url)+'" alt="">':esc((host.full_name||'A')[0]))+'</span><div><b>'+esc(host.full_name||'Anfitrião SwapStay')+(host.has_verified_badge?' ✓':'')+'</b><small>@'+esc(host.username||'anfitrião')+'</small></div></div><button class="btn blue block" data-contact="'+p.owner_id+'">Conversar com anfitrião</button></div>');
}

// Resolve whole location names before reading dates ("Rio de Janeiro" is a city).
const placeText=value=>normalizeTravelSearch(value).replace(/[-\s]+/g,' ').trim();
const countryAliases=new Map([['brasil',['brasil','brazil','br']],['estados unidos',['estados unidos','united states','usa','eua','us']]]);
function placeKey(value,field){
 const key=placeText(value);
 if(field==='country'){
  for(const [canonical,aliases] of countryAliases)if(aliases.includes(key))return canonical;
 }
 return key;
}
const stateByName=new Map();
for(const [uf,name] of brStates){
 const state={uf,name,key:placeText(uf),full:placeText(name)};
 stateByName.set(state.key,state);
 stateByName.set(state.full,state);
}
function brazilianState(row){
 const country=placeKey(row?.country,'country');
 return !country||country==='brasil'?stateByName.get(placeText(row?.state)):undefined;
}
function findState(text,raw){
 const phrase=' '+text+' ';
 let found=null;
 for(const [name,state] of stateByName){
  if(!phrase.includes(' '+name+' ')||found&&found.value.length>=name.length)continue;
  // Distinguish the state of Pará from the preposition in "viajar para a praia".
  if(name==='para'&&placeText(raw)!=='para'&&!/\bpará(?=\s|$|[,.])/iu.test(raw))continue;
  if(name==='se'&&name!==text&&!/\bSE\b/.test(raw))continue;
  found={...state,value:name};
 }
 return found;
}
function locationTerms(place,region){
 const names=place?[place.key,place.original]:[];
 if(!region)return [...new Set(names)];
 const states=[region.key,region.full,region.name.toLowerCase()];
 // Older deployments search contiguous city + state words in listing text.
 return [...new Set(names.length?names.flatMap(name=>states.map(s=>name+' '+s)):states)];
}
function stateChoices(intent,rows){
 if(intent.place?.field!=='city'||intent.region)return '';
 const options=new Map();
 for(const row of rows){
  if(placeText(row.city)!==intent.place.key)continue;
  const state=brazilianState(row);
  if(state)options.set(state.uf,state.name);
 }
 if(options.size<2)return '';
 const label=({en:'Which state?',es:'¿En qué estado?'})[appLanguage]||'Em qual estado?';
 const choices=[...options].sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')).map(([uf,name])=>
  '<button type="button" data-destination-state="'+esc(uf)+'">'+esc(name)+' <span>'+esc(uf)+'</span></button>');
 return '<fieldset class="ss-state-options"><legend>'+label+'</legend><div>'+choices.join('')+'</div></fieldset>';
}
function travelDestination(q,rows){
 if(!q)return null;
 const phrase=' '+q+' ';
 let best=null;
 // Prefer a specific city over an identically named state.
 for(const field of ['city','state','country']){
  for(const row of rows){
   if(field==='state'&&brazilianState(row))continue;
   const name=placeText(row[field]);
   if(name.length<2)continue;
   const key=field==='country'?placeKey(name,field):name;
   const values=field==='country'?(countryAliases.get(key)||[name]):[name];
   for(const value of values){
    if(best&&value.length<=best.value.length)continue;
    if(!phrase.includes(' '+value+' '))continue;
    if(value!==q&&((value.length===2&&!q.startsWith(value+' '))||['praia','serra','sol','mar','natureza','paz','montanha','spa'].includes(value)))continue;
    best={field,key,value,original:String(row[field]).trim().toLowerCase()};
   }
  }
  if(best)break;
 }
 return best;
}

function interpretTravelIntent(value,rows=[]){
 const q=placeText(value);
 const stateOnly=/^estado (de|do|da) /.test(q);
 let rest=q.replace(/^estado (de|do|da) /,'');
 const place=stateOnly?null:travelDestination(rest,rows);
 const remove=term=>(' '+rest+' ').replace(' '+term+' ',' ').trim();
 if(place)rest=remove(place.value);
 const region=findState(rest,value);
 if(region)rest=remove(region.value);
 rest=rest.replace(/\brio de janeiro\b/g,'rio');
 const destination=place?{[place.field]:place.key}:region?{}:null;
 if(region){destination.state=region.key;destination.country='brasil'}
 const stop=new Set(['quero','queria','procuro','busco','uma','um','para','pra','por','com','sem','na','no','nas','nos','em','de','do','da','dos','das','me','minha','meu','viagem','viajar','ferias','passar','semana','hospedagem','lugar','algum','alguma','que','tenha','ter','ser','e','ou','alugar','aluguel','locar','locacao','trocar','troca','intercambio']);
 const months=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
 const words=rest.split(' ');
 const monthWord=words.find(word=>months.includes(word));
 const month=monthWord?String(months.indexOf(monthWord)+1).padStart(2,'0'):null;
 const tokens=words.filter(x=>x.length>2&&!stop.has(x)&&!months.includes(x)&&!/^20\d{2}$/.test(x));
 const topics=tokens.join(' '),themes=[];
 if(/\b(praias?|mar|litoral|areia|sol)\b/.test(topics))themes.push('praia','mar','litoral','beira-mar');
 if(/\b(serra|frio|montanhas?|neve|inverno|chales?)\b/.test(topics))themes.push('serra','montanha','frio','inverno','gramado','campos do jordao');
 if(/paz|tranquil|descanso|relax|sossego|calma/.test(topics))themes.push('tranquilo','descanso','spa','natureza','relax');
 if(/familia|crianca|filhos|kids/.test(topics))themes.push('familia','kids','infantil','recreacao','parque aquatico');
 if(/romant|casal|lua de mel/.test(rest))themes.push('romantico','casal','spa','vista');
 if(/aventura|trilha|ecoturismo|natureza/.test(topics))themes.push('aventura','trilha','natureza','ecoturismo');
 const terms=[...new Set([...tokens,...themes])];
 const savedTerms=destination?locationTerms(place,region):terms;
 const year=month?words.find(word=>/^20\d{2}$/.test(word)):null;
 return {q,place,region,destination,terms,savedTerms,month,year,rental:/\b(alugar|aluguel|locar|locacao)\b/.test(rest),exchange:/\b(trocar|troca|intercambio)\b/.test(rest)};
}

// The end date is checkout. Only an overnight stay counts, including across New Year.
function includesNight(start,end,month,year){
 if(!start||!end||start>=end)return false;
 const first=(year||start.slice(0,4))+'-'+month+'-01';
 if(year)return first<end&&start.slice(0,7)<=first.slice(0,7);
 const candidate=first.slice(0,7)<start.slice(0,7)?(Number(start.slice(0,4))+1)+'-'+month+'-01':first;
 return candidate<end;
}
function matchesTravelIntent(row,blob,intent,start,end,catalogOnly=false){
 if(!intent.q)return true;
 const place=intent.place;
 if(intent.region&&brazilianState(row)?.key!==intent.region.key)return false;
 if(place&&placeKey(row[place.field],place.field)!==place.key)return false;
 if(intent.month&&!catalogOnly&&!includesNight(start,end,intent.month,intent.year))return false;
 // Catalog entries describe properties, never bookable dates.
 if(!intent.terms.length)return !!intent.destination||(!catalogOnly&&!!(intent.month||intent.rental||intent.exchange));
 const hay=normalizeTravelSearch(blob);
 return intent.terms.some(term=>term==='mar'?/\bmar\b/.test(hay):hay.includes(term));
}

let exploreRequestSequence=0;
// Keep a single trip from the results into a detail screen in this tab.
// History only sees a navigation marker. Results are fetched again on return.
let exploreTrip=null;
const isStayDetail=p=>p==='details'||p==='resort';
const viewer=()=>user?.id||null;
function clearExploreTrip(){
 exploreTrip=null;
}
window.addEventListener('ss-account-change',()=>{
 if(exploreTrip||page==='explore'){
  searchText='';filterType='Todos';
 }
 stayFilters={};clearExploreTrip();exploreRequestSequence++;
});
// Only the current tab gets a short-lived view description. Never store the
// catalog, offer payloads, private forms or executable DOM selectors.
function exploreSelector(scope,field){
 if(scope==='catalog'&&field==='resort')return '.explore-resort-grid [data-resort]';
 if(scope==='rail'&&field==='resort')return '.ss-destinations [data-resort]';
 if(scope==='offers'&&field==='resort')return '.explore-offer-grid .market-resort-link';
 if(scope==='offers'&&field==='listing')return '.explore-offer-grid [data-listing]';
 return '';
}
function exploreAnchor(button){
 if(!button||!$('main').contains(button))return;
 const scope=button.closest('.explore-resort-grid')?'catalog':button.closest('.ss-destinations')?'rail':
  button.closest('.explore-offer-grid')?'offers':null;
 const field=button.dataset.listing?'listing':'resort';
 const id=button.dataset[field],selector=exploreSelector(scope,field);
 if(!selector||!id)return;
 const buttons=[...$('main').querySelectorAll(selector)];
 const index=buttons.indexOf(button);
 if(index<0)return;
 return {scope,field,id,selector,index,slot:buttons.slice(0,index).filter(b=>b.dataset[field]===id).length,
  offset:button.getBoundingClientRect().top};
}
function exploreView(){
 return {text:$('exploresearch').value,type:filterType,filters:{...stayFilters},expanded:!!$('main').querySelector('.stay-filter')?.open,
  shown:$('main').querySelectorAll('.explore-resort-grid .resort-card').length,
  height:innerHeight,y:window.scrollY,rail:$('main').querySelector('.ss-destinations')?.scrollLeft||0};
}
function visibleExploreButton(){
 // Sample the reading area, avoiding a layout scan of every tile on scroll.
 for(const x of [.5,.25,.75])for(const y of [.5,.38,.65]){
  const tile=document.elementFromPoint(innerWidth*x,innerHeight*y)?.closest('.resort-card,.market-card,.ss-place');
  if(tile)return tile.matches('[data-resort]')?tile:tile.querySelector('[data-listing],[data-resort]');
 }
}
function filterValues(values){
 const result={};
 for(const key of ['kind','space','people','amenity','start','end','max','currency']){
  const value=values?.[key];
  if(typeof value==='string'&&value.length<=100)result[key]=value;
 }
 return result;
}
function captureExploreSession(){
 if(page==='explore'&&$('exploresearch')){
  const view=exploreView(),form=$('stay-filters');
  const draft=view.expanded&&form?filterValues(Object.fromEntries(new FormData(form))):null;
  if(view.text!==$('exploresearch').defaultValue)return {...view,v:1,draft,y:0,rail:0,shown:0};
  const anchor=exploreAnchor(visibleExploreButton());
  if(anchor)delete anchor.selector;
  return {...view,...anchor,draft,v:1};
 }
 if(!isStayDetail(page)||!exploreTrip||exploreTrip.owner!==viewer())return;
 const {key,scope,field,id,index,slot,text,type,filters,expanded,shown,offset,height,y,rail}=exploreTrip;
 if(id!==(page==='details'?selectedListing:selectedResortId))return;
 return {v:1,key,scope,field,id,index,slot,text,type,filters,expanded,shown,offset,height,y,rail};
}
function resumeExploreSession(data){
 const state=data.explore;
 if(typeof state.text!=='string'||!['Todos','Troca','Aluguel'].includes(state.type))return;
 const selector=exploreSelector(state.scope,state.field);
 const position=value=>Number.isFinite(value)?Math.max(0,value):0;
 const marker=history.state?.ssExplore;
 const detail=isStayDetail(data.page);
 const trip={owner:viewer(),text:state.text,type:state.type,filters:filterValues(state.filters),
  expanded:state.expanded===true,draft:filterValues(state.draft),shown:Math.floor(position(state.shown)),
  y:position(state.y),rail:position(state.rail),height:position(state.height),
  offset:Number.isFinite(state.offset)?state.offset:0,selector,field:state.field,scope:state.scope,
  id:typeof state.id==='string'?state.id:'',index:Math.floor(position(state.index)),slot:Math.floor(position(state.slot)),
  key:state.key,native:!!(detail&&marker?.detail&&marker.key&&state.key===marker.key),resuming:!detail};
 if(detail&&!selector)return;
 exploreTrip=trip;
 if(detail)return;
 searchText=trip.text;filterType=trip.type;stayFilters={...trip.filters};
 return trip;
}
function rememberExploreCard(button){
 if(page!=='explore'||!$('exploresearch'))return;
 const anchor=exploreAnchor(button);
 if(!anchor)return;
 const key=Date.now().toString(36)+'-'+(++exploreRequestSequence);
 exploreTrip={key,owner:viewer(),...exploreView(),...anchor};
 try{
  const state=history.state||{};
  history.replaceState({...state,ssExplore:{key,detail:false}},'');
  try{history.pushState({...state,ssExplore:{key,detail:true}},'')}
  catch{history.replaceState(state,'');return}
  exploreTrip.native=true;
 }catch{/* The in-app return button also works with history disabled. */}
}
function useExploreBack(){
 const trip=exploreTrip;
 if(!trip||trip.owner!==viewer())return false;
 // Ignore a repeated tap while fresh results replace the previous detail view.
 if(page==='explore'&&!$('exploresearch')&&trip.returning)return true;
 if(!trip.native||!isStayDetail(page))return false;
 try{
  const marker=history.state?.ssExplore;
  if(marker?.key!==trip.key||!marker.detail)return false;
  if(!trip.returning){trip.returning=true;history.back()}
  return true;
 }catch{return false}
}
window.addEventListener('popstate',event=>{
 const marker=event.state?.ssExplore,trip=exploreTrip;
 if(!marker?.key||!trip||trip.owner!==viewer()||marker.key!==trip.key)return;
 if(!marker.detail&&isStayDetail(page)){
  // Avoid the browser scrolling the still-visible detail page to the old list offset.
  if(history.scrollRestoration==='auto'){
   history.scrollRestoration='manual';
   requestAnimationFrame(()=>{
    if(history.state?.ssExplore?.key===trip.key&&!history.state.ssExplore.detail)history.scrollRestoration='auto';
   });
  }
  trip.returning=true;void go('explore');return
 }
 if(marker.detail&&page==='explore'&&trip.text===searchText&&trip.type===filterType){
  if(trip.field==='listing'){selectedListing=trip.id;void go('details')}
  else{selectedResortId=trip.id;void go('resort')}
 }
});
function beginExploreRoute(from,to){
 const trip=exploreTrip;
 if(!trip)return;
 if(trip.owner!==viewer()){clearExploreTrip();return}
 if(isStayDetail(from)&&to==='explore'){
  trip.returning=true;
  // Stop a smooth scroll still running on the detail screen.
  window.scrollTo({top:window.scrollY,behavior:'instant'});
  searchText=trip.text;filterType=trip.type;stayFilters={...trip.filters};
  return trip;
 }
 if(!isStayDetail(to)||from!=='explore'&&!isStayDetail(from))clearExploreTrip();
}
function restoreExploreCard(trip){
 if(!trip||trip!==exploreTrip||trip.owner!==viewer()||page!=='explore')return false;
 trip.returning=false;
 const filters=$('main').querySelector('.stay-filter');
 if(filters)filters.open=trip.expanded;
 if(filters&&trip.draft){
  for(const [key,value] of Object.entries(trip.draft)){
   const field=$('stay-filters')?.elements.namedItem(key);
   if(field)field.value=value;
  }
 }
 const rail=$('main').querySelector('.ss-destinations');
 if(rail)rail.scrollTo({left:trip.rail,behavior:'instant'});
 const buttons=trip.selector?[...$('main').querySelectorAll(trip.selector)]:[];
 const same=buttons.filter(b=>b.dataset[trip.field]===trip.id);
 const target=same[trip.slot]||same[0];
 const anchor=target||buttons[Math.min(trip.index,buttons.length-1)];
 const rect=anchor?.getBoundingClientRect();
 const visible=trip.height===innerHeight||(rect&&trip.offset<innerHeight-86&&trip.offset+rect.height>76);
 const offset=visible?trip.offset:Math.max(80,(innerHeight-(rect?.height||0))/2);
 const y=rect?window.scrollY+rect.top-offset:trip.y;
 window.scrollTo({top:Math.max(0,y),behavior:'instant'});
 if(!trip.resuming)target?.focus({preventScroll:true});
 if(anchor){
  // Lazy cards and the last frame of an interrupted animation can still move the anchor.
  // Settle for two frames only, yielding immediately to the reader.
  const input=new AbortController();
  for(const type of ['wheel','pointerdown','touchstart','keydown']){
   window.addEventListener(type,()=>input.abort(),{once:true,passive:true,signal:input.signal});
  }
  const settle=()=>{
   if(input.signal.aborted||!anchor.isConnected||trip!==exploreTrip||page!=='explore'||trip.owner!==viewer())return;
   const delta=anchor.getBoundingClientRect().top-offset;
   if(Math.abs(delta)>1)window.scrollTo({top:Math.max(0,window.scrollY+delta),behavior:'instant'});
  };
  requestAnimationFrame(()=>{settle();requestAnimationFrame(()=>{settle();input.abort()})});
 }
 return true;
}

function experienceRail(catalog){
 const places=[],seen=new Set();
 for(const r of catalog){
  if(!r.id||!r.city||!r.name||!safeStayUrl(r.cover_url))continue;
  const city=normalizeTravelSearch(r.city);
  if(seen.has(city))continue;
  seen.add(city);places.push(r);
  if(places.length===10)break;
 }
 if(places.length<2)return '';
 const cards=places.map(r=>'<button type="button" class="ss-place" data-resort="'+esc(r.id)+'"><img loading="lazy" decoding="async" alt="" src="'+esc(resortResponsiveImageUrl(r.cover_url))+'" '+resortResponsiveImageAttrs(r.cover_url)+'><span><b>'+esc(r.city)+'</b><small>'+esc(r.name)+'</small></span></button>').join('');
 return '<section class="ss-experiences" aria-labelledby="ss-explore-title"><div><h2 id="ss-explore-title">Experiências em destaque</h2><button type="button" data-step="-1" aria-label="Experiências anteriores">‹</button><button type="button" data-step="1" aria-label="Próximas experiências">›</button></div><div class="ss-destinations">'+cards+'</div></section>';
}
function bindExperiences(){
 const strip=document.querySelector('.ss-destinations');if(!strip)return;
 const [prev,next]=strip.parentElement.querySelectorAll('[data-step]');
 const update=()=>{prev.disabled=strip.scrollLeft<2;next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-2};
 for(const button of [prev,next])button.onclick=()=>strip.scrollBy({left:Number(button.dataset.step)*(strip.firstElementChild.offsetWidth+12),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 strip.addEventListener('scroll',update,{passive:true});update();
 const observer=new ResizeObserver(update);observer.observe(strip);
 const cleanup=new MutationObserver(()=>{if(!strip.isConnected){observer.disconnect();cleanup.disconnect()}});
 cleanup.observe($('main'),{childList:true});
}

function catalogStatus(){
 if(!catalogUnavailable)return '';
 const [notice,action]=({
  en:['The catalog could not be updated. Only previously loaded properties are shown.','Refresh catalog'],
  es:['No se pudo actualizar el catálogo. Solo se muestran los alojamientos ya cargados.','Actualizar catálogo']
 })[appLanguage]||['Não foi possível atualizar o catálogo. Mostramos apenas as hospedagens já carregadas.','Atualizar catálogo'];
 return '<div class="card" id="exploreCatalogStatus"><p class="muted" role="status">'+notice+'</p><button class="btn light sm" id="exploreRetryCatalog">'+action+'</button></div>';
}
async function explore(returnTrip){
 const initialPage=page,requestSequence=++exploreRequestSequence;
 let marketLoadError=null;
 const restoreExploreFocus=document.activeElement?.id==='exploresearch';const restoreExploreCursor=restoreExploreFocus?document.activeElement.selectionStart:null;
 if(user){try{await refreshMarket()}catch(error){marketLoadError=error;console.warn('Marketplace temporariamente indisponível:',error)}}
 if(page!==initialPage||requestSequence!==exploreRequestSequence)return;
 const stays=await staysModule(),types=await stays.getTypes(sb);
 const hostResult={data:[],error:null};
 const hostController=new AbortController();
 const hostDeadline=setTimeout(()=>hostController.abort(),5000);
 try{
  for(let offset=0;;offset+=100){
   const query=sb.from('host_properties').select(types.length?stays.fields:stays.baseFields).eq('publication_status','published').order('created_at',{ascending:false}).order('id').range(offset,offset+99);
   query.retry?.(false);
   query.abortSignal?.(hostController.signal);
   const block=await query;
   if(page!==initialPage||requestSequence!==exploreRequestSequence)return;
   if(block.error)throw block.error;
   hostResult.data.push(...(block.data||[]));
   if((block.data||[]).length<100)break;
  }
 }catch(error){
  hostResult.error=error||new Error('Host listings unavailable');
  hostResult.data=[];
 }finally{clearTimeout(hostDeadline)}
 const typeName=p=>types.find(t=>t.code===p.property_type)?.[appLanguage]||({multiproperty:'Multipropriedade',room:'Quarto',house:'Casa',hotel:'Hotel',inn:'Pousada'})[p.property_type]||'Hospedagem';
 if(page!==initialPage||requestSequence!==exploreRequestSequence)return;
 const hostLoadError=hostResult.error||null;
 if(hostLoadError)console.warn('Hospedagens da comunidade indisponíveis:',hostLoadError);
 const hostProperties=hostResult.data||[];
 const today=new Date();const todayIso=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');
 const activeMarket=user&&!marketLoadError?market.filter(l=>!l.end_date||String(l.end_date)>todayIso):[];
 const directory=resortDirectory().filter(r=>r.is_catalog);
 const locations=new Map(resorts.map(r=>[r.id,r]));
 const candidates=[...directory,...activeMarket,...hostProperties];
 const intent=interpretTravelIntent(searchText,candidates);
 const wantedType=filterType==='Aluguel'?'rental':filterType==='Troca'?'exchange':intent.rental?'rental':intent.exchange?'exchange':null;
 const list=activeMarket.filter(l=>{
  if(wantedType&&l.listing_type!==wantedType)return false;
  const resort=locations.get(l.resort_id);
  const place={city:l.city||resort?.city,state:l.state||resort?.state,country:l.country||resort?.country};
  return matchesTravelIntent(place,[l.title,l.resort_name,place.city,place.state,place.country,l.description].join(' '),intent,l.start_date,l.end_date);
 });
 const destinationQuery=intent.q;
 const catalog=directory.filter(r=>matchesTravelIntent(r,[r.name,r.city,r.state,r.country,r.model,r.description,
  ...(r.amenities||[]),...(r.differentiators||[])].join(' '),intent,null,null,true));
 const photoRank=r=>r.cover_url?(r.cover_url.startsWith(location.origin+'/assets/stays/')?2:1):0;
 catalog.sort((a,b)=>photoRank(b)-photoRank(a));
 const hostList=hostProperties.filter(p=>(!p.available_to||p.available_to>todayIso)&&stays.fits(p,{...stayFilters,mode:wantedType})&&matchesTravelIntent(p,[p.title,typeName(p),p.city,p.state,p.country,p.description,...(p.amenities||[])].join(' '),intent,p.available_from,p.available_to));
 const catalogFallback=!!user&&!marketLoadError&&!hostLoadError&&list.length===0&&!hostList.some(p=>p.offer_mode)&&destinationQuery.length>=2&&catalog.length>0;
 const noOffers=wantedType==='rental'?
  ({en:'No member rentals match ',es:'No hay alquileres de miembros para '})[appLanguage]||'Não encontramos aluguéis de viajantes para ':
  ({en:'No direct member swaps match ',es:'No hay intercambios directos entre viajeros para '})[appLanguage]||'Ainda não temos trocas diretas de usuários para ';
 const catalogNote=({en:'Explore properties in the catalog. Availability is unconfirmed.',es:'Conoce los alojamientos del catálogo. La disponibilidad está por confirmar.'})[appLanguage]||
  'Conheça as hospedagens do catálogo. A disponibilidade precisa ser confirmada com cada estabelecimento.';
 const internationalCount=catalog.filter(r=>!['Brasil','BR','Brazil'].includes(r.country)).length;
 const total=activeMarket.length;
 const batch=catalogFallback?8:24;
 let shown=batch;
 if(returnTrip&&returnTrip===exploreTrip&&returnTrip.owner===viewer()){
  shown=Math.max(batch,returnTrip.shown);
  if(returnTrip.scope==='catalog'){
   const position=catalog.findIndex(row=>String(row.id)===returnTrip.id);
   if(position>=shown)shown+=Math.ceil((position+1-shown)/24)*24;
  }
 }
 shown=Math.min(shown,catalog.length);
 $('main').innerHTML=
 '<section class="explore-hero"><div><span class="home-overline">DESCUBRA SUA PRÓXIMA ESTADIA</span><h1>Explore possibilidades.</h1><p>Resorts para conhecer. Semanas para alugar. Experiências para trocar.</p></div><div class="explore-hero-mark">⌕</div></section>'+
 '<section class="explore-search-panel"><div class="explore-search-wrap"><span>⌕</span><input class="input" id="exploresearch" aria-label="Descreva a viagem que procura" placeholder="Ex.: quero paz na serra em julho..." value="'+esc(searchText)+'"><button class="btn light sm" id="exploreclear" type="button">Limpar</button><button class="btn blue sm" id="saveTravelSearch" type="button">♡ Salvar busca</button></div><div class="explore-search-hint">Descreva a viagem que imagina. A busca interpreta destino, clima, estilo e mês quando essas informações aparecem nos anúncios.</div>'+stateChoices(intent,candidates)+'</section>'+
 catalogStatus()+
 (!destinationQuery&&filterType==='Todos'?experienceRail(catalog):'')+
 '<section class="explore-block"><div class="explore-heading"><div><span class="home-overline">OPORTUNIDADES ENTRE VIAJANTES</span><h2>Semanas para alugar ou trocar</h2><p>'+(user?total+' ofertas cadastradas na plataforma':'Entre para consultar oportunidades e falar com proprietários')+'</p></div><div class="explore-count">'+(user?list.length:'—')+' <small>resultados</small></div></div>'+
 '<div class="explore-toolbar"><div class="chips">'+['Todos','Aluguel','Troca'].map(x=>'<button class="chip '+(filterType===x?'active':'')+'" data-filter="'+x+'">'+(x==='Todos'?'Todas':x)+'</button>').join('')+'</div><span class="explore-live-label">Anúncios publicados por usuários</span></div>'+
 (user?'<div class="grid explore-offer-grid">'+(marketLoadError?'<div class="card empty explore-empty"><h3>Não conseguimos atualizar as ofertas agora</h3><p>Seus filtros foram preservados. Tente novamente em instantes ou continue explorando o catálogo.</p><button class="btn light" id="exploreRetryMarket">Tentar novamente</button></div>':(list.map(listingCard).join('')||'<div class="card empty explore-empty"><span>⌕</span><h3>Nenhuma oferta disponível com esses critérios</h3><p>Experimente outro destino, remova os filtros ou veja os empreendimentos do catálogo. Ofertas com período encerrado não aparecem nos resultados.</p><button class="btn light" id="exploreclear2">Limpar busca e filtros</button></div>'))+'</div>'+(catalogFallback?'<section class="explore-catalog-fallback" aria-live="polite"><div class="explore-fallback-note"><span class="explore-fallback-icon">✦</span><div><b>'+noOffers+esc(searchText)+'.</b><p>'+catalogNote+'</p></div></div><div class="grid explore-resort-grid">'+catalog.slice(0,shown).map(resortCard).join('')+'</div></section>':''):'<div class="explore-locked"><div class="explore-lock-icon">✦</div><div><b>Oportunidades da comunidade</b><p>Entre na sua conta para ver semanas anunciadas, consultar valores e conversar com proprietários.</p></div><button class="btn blue" data-authopen>Entrar para consultar</button></div>')+'</section>'+
 '<section id="community-stays" class="explore-block"><div class="explore-heading"><div><span class="home-overline">ANÚNCIOS DE ANFITRIÕES</span><h2>Hospedagens da comunidade</h2><p>Casas, quartos, hotéis, pousadas e multipropriedades.</p></div><div class="explore-count">'+hostList.length+' <small>propriedades</small></div></div><div class="grid explore-offer-grid">'+(hostLoadError?'<div class="card empty"><h3>Não foi possível carregar as hospedagens</h3><p>O catálogo de destinos continua disponível. Tente atualizar esta seção.</p><button class="btn light" id="exploreRetryHosts">Tentar novamente</button></div>':(hostList.map(p=>'<article class="card listing market-card"><button class="market-card-photo" data-host-property="'+p.id+'">'+stayPhoto(p.photo_urls?.[0],p.title)+'<span class="market-kind">'+esc(typeName(p))+'</span></button><div class="content"><h3>'+esc(p.title)+'</h3>'+stays.facts(p,appLanguage,esc)+'<div class="market-location">⌖ '+esc([p.city,p.state,p.country].filter(Boolean).join(', '))+'</div><p class="muted small">'+esc(p.description||'Anúncio publicado por anfitrião SwapStay.')+'</p><button class="btn light block" data-host-property="'+p.id+'">Ver propriedade e anfitrião →</button></div></article>').join('')||'<div class="card empty">As propriedades dos anfitriões aparecerão aqui.</div>'))+'</div></section>'+
 (catalogFallback?'':'<section class="explore-block"><div class="explore-heading"><div><span class="home-overline">CATÁLOGO DE DESTINOS</span><h2>Resorts e timeshares pelo mundo</h2><p>'+catalog.length+' empreendimentos no catálogo · '+internationalCount+' destinos internacionais. Confirme operação e modalidade com cada rede.</p><div class="official-resort-directories"><a href="https://www.rci.com/resort-directory/All/list-view" target="_blank" rel="noopener noreferrer">Diretório mundial RCI ↗</a><a href="https://www.marriottvacationclubs.com/resort-list.html" target="_blank" rel="noopener noreferrer">Marriott Vacation Club ↗</a><a href="https://clubwyndham.wyndhamdestinations.com/us/en/resorts/discover-your-resorts" target="_blank" rel="noopener noreferrer">Club Wyndham ↗</a></div></div><div class="explore-count">'+catalog.length+' <small>no catálogo</small></div></div><div class="grid explore-resort-grid">'+(catalog.slice(0,shown).map(resortCard).join('')||'<div class="card empty">Nenhum empreendimento encontrado para esta busca.</div>')+'</div><p class="explore-disclaimer">O catálogo reúne empreendimentos identificados em fontes públicas e comerciais. Situação operacional, disponibilidade e modalidades devem ser confirmadas diretamente com cada empreendimento.</p></section>');
 const grid=$('main').querySelector('.explore-resort-grid');
 if(grid&&catalog.length>shown){
  const more=document.createElement('button');more.className='btn light ss-more-stays';more.textContent='Ver mais hospedagens';
  grid.after(more);
  more.onclick=()=>{
   const next=catalog.slice(shown,shown+24),first=grid.children.length;
   grid.insertAdjacentHTML('beforeend',next.map(resortCard).join(''));shown+=next.length;
   grid.children[first]?.querySelector('button')?.focus({preventScroll:true});
   if(shown>=catalog.length)more.remove();
  };
 }
 if(types.length){
  const section=$('community-stays'),heading=section.querySelector('.explore-heading');
  stays.bindFilters(heading,types,stayFilters,appLanguage,esc,async values=>{
   stayFilters=values;await explore();$('community-stays')?.scrollIntoView({block:'start'});
  });
  const add=document.createElement('button');add.className='btn blue sm';add.textContent='Anunciar hospedagem';
  add.onclick=()=>stays.hostEditor(types);heading.firstElementChild.append(add);
 }
 bindExperiences();
 const inp=$('exploresearch');let debounce;inp.addEventListener('change',()=>{clearTimeout(debounce);searchText=inp.value;explore()});
 if(restoreExploreFocus&&inp){inp.focus();try{inp.setSelectionRange(restoreExploreCursor,restoreExploreCursor)}catch(e){}}
 inp.addEventListener('input',()=>{searchText=inp.value;clearTimeout(debounce);debounce=setTimeout(()=>{if(inp.isConnected)explore()},650)});
 for(const choice of $('main').querySelectorAll('[data-destination-state]')){
  choice.onclick=async()=>{
   if(!inp||!choice.isConnected||placeText(inp.value)!==intent.q)return;
   clearTimeout(debounce);
   searchText=inp.value.trim()+', '+choice.dataset.destinationState;
   await explore();
   if(page===initialPage&&$('exploresearch')?.value===searchText)$('exploresearch').focus({preventScroll:true});
  };
 }
 $('exploreRetryCatalog')?.addEventListener('click',async event=>{
  const button=event.currentTarget,owner=viewer();
  if(button.disabled)return;
  button.disabled=true;
  const refreshed=await refreshExploreCatalog();
  if(!button.isConnected||page!=='explore'||viewer()!==owner||requestSequence!==exploreRequestSequence)return;
  if(!refreshed){
   button.disabled=false;
   button.previousElementSibling.textContent=({en:'Still unavailable. Check your connection and try again.',es:'Sigue sin estar disponible. Revisa tu conexión e inténtalo de nuevo.'})[appLanguage]||'O catálogo continua indisponível. Confira sua conexão e tente novamente.';
   return;
  }
  const state=captureExploreSession();
  await explore(state?resumeExploreSession({page,explore:state}):null);
 });
 $('exploreRetryMarket')?.addEventListener('click',()=>explore());
 $('exploreRetryHosts')?.addEventListener('click',()=>explore());
 $('exploreclear')?.addEventListener('click',()=>{searchText='';stayFilters={};explore()});
 $('exploreclear2')?.addEventListener('click',()=>{searchText='';stayFilters={};filterType='Todos';explore()});
 const saveButton=$('saveTravelSearch');
 saveButton?.addEventListener('click',async()=>{
  if(!user){openAuth('Entre para salvar esta busca e receber alertas de novas ofertas.');return}
  const query=String(inp?.value||'').trim(),owner=user.id;
  if(query.length<2){toast('Descreva primeiro o tipo de viagem que procura.');inp?.focus();return}
  if(query.length>240){toast('Use até 240 caracteres para salvar a busca.');inp?.focus();return}
  const intent=interpretTravelIntent(query,candidates);
  const type=filterType==='Aluguel'?'rental':filterType==='Troca'?'exchange':intent.rental?'rental':intent.exchange?'exchange':null;
  const payload={user_id:owner,query,search_terms:intent.savedTerms,month:intent.month,listing_type:type,active:true,updated_at:new Date().toISOString()};
  const scoped=supportsService('saved_search_destination');
  if(scoped){
   payload.destination_filter=intent.destination;
   if(intent.destination)payload.search_terms=intent.terms;
  }
  await runCriticalActionOnce('save-search:'+owner+':'+query,async()=>{
   const current=()=>user?.id===owner&&saveButton.isConnected;
   if(!current())return;
   saveButton.disabled=true;
   try{
    const saved=await sb.from('saved_searches').upsert(payload,{onConflict:'user_id,query'});
    if(!current())return;
    if(saved.error)throw saved.error;
    if(!scoped&&intent.region){
     toast(({en:'Saved. State matching in alerts is still approximate.',es:'Guardada. El filtro de estado de las alertas aún es aproximado.'})[appLanguage]||'Busca salva. O filtro por estado nos alertas ainda é aproximado.');
    }else if(intent.year){
     toast(({en:'Search saved. Alerts for this month repeat every year.',es:'Búsqueda guardada. Los avisos para este mes se repiten cada año.'})[appLanguage]||'Busca salva. Os alertas para esse mês se repetem a cada ano.');
    }else toast('Busca salva! Você receberá um aviso dentro do SwapStay quando surgir uma oferta compatível.');
   }catch{
    if(current())toast(({en:'Could not save your search. Please try again.',es:'No se pudo guardar la búsqueda. Inténtalo de nuevo.'})[appLanguage]||'Não foi possível salvar a busca. Tente novamente.');
   }finally{if(current())saveButton.disabled=false}
  });
 });
 return restoreExploreCard(returnTrip);
}

async function resortDetails(){
 const route=navigationVersion,owner=viewer();
 const r=resortDirectory().find(x=>x.id===selectedResortId||x.directoryIds?.includes(selectedResortId));if(!r){await go('explore');return}
 if(user&&!r.guideOnly){await refreshMarket()}
 if(route!==navigationVersion||owner!==viewer())return;
 const linkedIds=r.directoryIds||[r.id];
 const offers=user&&!r.guideOnly?market.filter(l=>linkedIds.includes(l.resort_id)):[];
 const photo=r.cover_url;
 const gallery=r.gallery_urls;
 const archiveYears={"araxa":2009,"wish-bahia":2017,"wish-bahia-2":2017,"tahiti-village":2010,"grandview":2009,"grand-chateau":2010,"grand-chateau-2":2015,"mountainside":2013,"mountainside-2":2013,"flamingo":2015,"lagunamar":2016,"grand-desert":2022,"beachplace":2016,"grande-vista":2015,"grande-vista-2":2016,"ko-olina":2016,"ko-olina-2":2022,"acqua-beach-park":2013,"oceani-beach-park":2014,"suites-beach-park":2013,"rio-othon":2017,"rio-othon-2":2017,"rio-othon-3":2017,"itaipava":2012,"santinho":2013,"marbella":2011,"marbella-2":2011,"ville-france":2010,"massanutten":2010,"grandview-2":2025,"grande-vista-3":2019,"ko-olina-3":2022,"anfi-del-mar":2011};
 function creditFor(url){
  if(!url?.startsWith(location.origin+'/assets/stays/'))return '';
  const slug=new URL(url).pathname.split('/').pop().slice(0,-4);
  if(!/^[a-z0-9-]+$/.test(slug))return '';
  return '<a data-no-translate data-archive-credit="'+slug+'" class="ss-photo-credit" href="/creditos.html#'+slug+'" target="_blank" rel="noopener noreferrer"></a>';
 }
 function bindCredits(){
  $('main').querySelectorAll('[data-archive-credit]').forEach(link=>{
   const slug=link.dataset.archiveCredit,year=archiveYears[slug];
   const update=()=>{
    const context=slug==='anfi-del-mar'?resetText('Vista do complexo Anfi del Mar','View of the Anfi del Mar complex','Vista del complejo Anfi del Mar')+' · ':'';
    const archive=year?resetText('Arquivo','Archive','Archivo')+' '+year+' · ':'';
    link.textContent=context+archive+resetText('Créditos da foto','Photo credits','Créditos de la foto')+' ↗';
   };
   link.addEventListener('ss-panel-language',update);update();
  });
  const note=$('main').querySelector('[data-archive-note]');
  if(note){
   const update=()=>{note.textContent=resetText('Fotos de arquivo podem mostrar instalações anteriores a reformas.','Archive photos may show the property before renovations.','Las fotos de archivo pueden mostrar las instalaciones antes de una reforma.')};
   note.addEventListener('ss-panel-language',update);update();
  }
 }
 const attribution=creditFor(photo);
 const amenities=Array.isArray(r.amenities)?r.amenities:[];
 const differentiators=Array.isArray(r.differentiators)?r.differentiators:[];
 const galleryIsProject=/obras|construção|desenvolvimento|maquetes|renderizaç/i.test(r.operational_status||'');const galleryIsKawana=/Kawana Residence/i.test(r.name);const galleryIsPipa=/Pipa Island/i.test(r.name);const galleryTitle=galleryIsKawana?'Kawana Park — estrutura de lazer associada':galleryIsProject?'Imagens do projeto — renderizações':galleryIsPipa?'Imagens institucionais e de divulgação':'Fotos do empreendimento';const galleryNote=galleryIsKawana?'Fotos oficiais do parque aquático Kawana Park. O residencial Kawana Residence é um empreendimento separado e está em construção.':galleryIsProject?'Imagens ilustrativas de projeto/maquete; não representam necessariamente instalações concluídas ou em operação.':galleryIsPipa?'Imagens institucionais; confirme com a GAV quais ambientes já estão liberados para hospedagem.':'Imagens de páginas oficiais e fontes editoriais identificadas.';const archiveGallery=gallery.some(creditFor)&&!galleryIsKawana&&!galleryIsProject&&!galleryIsPipa;
 const galleryHtml=gallery.length?'<section class="resort-info-section"><h2>'+galleryTitle+'</h2><div class="resort-gallery">'+gallery.map((url,i)=>
  '<figure style="margin:0;min-width:0;overflow-wrap:anywhere"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><img loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(url)+'" alt="'+resetText('Imagem','Image','Imagen')+' '+(i+1)+' · '+esc(r.name)+'"></a>'+creditFor(url)+'</figure>'
 ).join('')+'</div>'+(archiveGallery?'<small data-no-translate data-archive-note class="muted"></small>':'<small class="muted">'+galleryNote+'</small>')+'</section>':'';
 const amenitiesHtml=amenities.length?'<section class="resort-info-section"><h2>Estrutura e lazer</h2><div class="resort-tags">'+amenities.map(x=>'<span class="resort-tag">'+esc(x)+'</span>').join('')+'</div></section>':'';
 const differentiatorsHtml=differentiators.length?'<section class="resort-info-section"><h2>O que torna este resort especial</h2><ul class="resort-bullets">'+differentiators.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></section>':'';
 const mapQuery=[r.name,r.address,r.city,r.state,r.country||'Brasil'].filter(Boolean).join(', ');
 const mapSearch='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapQuery);
 const mapDirections='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(mapQuery);
 const addressHtml=r.address?'<p class="resort-address">📍 '+esc(r.address)+'</p>':'<p class="resort-address">📍 '+esc([r.city,r.state,r.country||'Brasil'].filter(Boolean).join(', '))+' · endereço completo a confirmar</p>';
 const locationHtml='<section class="resort-info-section resort-location"><h2>Localização e como chegar</h2><div class="resort-map-frame"><iframe title="Mapa de '+esc(r.name)+'" src="https://www.google.com/maps?q='+encodeURIComponent(mapQuery)+'&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div><div class="row" style="gap:10px;flex-wrap:wrap;margin-top:12px"><a class="btn light" href="'+mapSearch+'" target="_blank" rel="noopener noreferrer">Abrir no Google Maps ↗</a><a class="btn blue" href="'+mapDirections+'" target="_blank" rel="noopener noreferrer">Como chegar ↗</a></div><small class="muted">A posição é pesquisada pelo nome e endereço disponíveis. Confira o ponto indicado no Google Maps antes de iniciar a viagem.</small></section>';
 const ratingHtml=r.rating?'<span class="pill">★ '+esc(r.rating)+(r.review_count?' · '+esc(r.review_count)+' avaliações':'')+'</span>':'<span class="pill">Avaliações ainda não verificadas</span>';
 $('main').innerHTML='<button class="btn light" data-page="explore">← Voltar ao catálogo</button><article class="card resort-detail-card" style="padding:0;overflow:hidden;margin-top:12px">' +stayPhoto(photo||gallery[0],r.name,'data-stay-hero data-stay="'+esc(r.id)+'" style="width:100%;max-height:420px;object-fit:cover"')+attribution+'<div class="resort-detail-intro"><span class="pill">'+esc(r.model||'Hotel / resort')+'</span><h1>'+esc(r.name)+'</h1><p class="muted">📍 '+esc([r.city,r.state,r.country].filter(Boolean).join(', '))+'</p>'+addressHtml+'<p>'+esc(r.description||'Informações detalhadas serão atualizadas.')+'</p><div class="row resort-meta" style="flex-wrap:wrap"><span class="pill">'+esc(r.operational_status||'Situação não verificada')+'</span>'+ratingHtml+(safeStayUrl(r.website_url)?'<a class="btn light sm" href="'+esc(r.website_url)+'" target="_blank" rel="noopener noreferrer">Site oficial ↗</a>':'')+(safeStayUrl(r.source_url)?'<a class="btn light sm" href="'+esc(r.source_url)+'" target="_blank" rel="noopener noreferrer">Mais informações ↗</a>':'')+'</div></div></article>'+locationHtml+galleryHtml+amenitiesHtml+differentiatorsHtml+(r.guideOnly?'':'<div class="section"><h2>Semanas para aluguel e troca</h2></div>'+(user?'<div class="muted small" style="margin-bottom:12px">'+offers.length+' oferta(s) ativa(s) publicada(s) neste empreendimento</div><div class="grid">'+(offers.map(listingCard).join('')||'<div class="card empty">Ainda não há semanas anunciadas para este empreendimento. Seja o primeiro proprietário a publicar uma oferta.</div>')+'</div><div class="notice">Somente semanas publicadas por proprietários aparecem aqui. A disponibilidade depende da confirmação do anunciante e das regras do empreendimento.</div>':'<div class="card empty"><p>Entre na sua conta para consultar semanas reais anunciadas para aluguel ou troca neste empreendimento.</p><button class="btn blue" data-authopen>Entrar para ver semanas</button></div>'));
 bindCredits();
 if(user&&!r.guideOnly)await track('view_resort',r.city,selectedResortId)
}

let publicProfileSequence=0,socialSession=0;
window.addEventListener('ss-account-change',()=>{
 publicProfileSequence++;
 socialSession++;
 storyRequest++;storySession?.dispose();storyTrigger=null;
 storyQueue=[];storyIndex=0;
 if(document.querySelector('#modalroot .story-viewer,#editpostform,#editstoryform,#confirmDeleteOwnPost,#confirmDeleteStory,#confirmDeleteOwnStory'))closeModal();
 document.querySelector('#main .traveler-center,#main .clubs-directory-page')?.remove();
 closeClubRoom(false);
 selectedPostFiles=[];activeDailyChallenge=null;
 for(const id of ['quickpost','quickpostfile','quickpostlocation','quickpostmentions','quickpostclub']){
  const field=$(id);if(field)field.value='';
 }
 renderPostPreview();
 if($('storyform')||$('quickPostModalForm')||$('commentform')||$('postReportForm')||
    document.querySelector('#modalroot .post-detail-modal,#modalroot .social-option-list'))closeModal();
 if($('userReviewForm')||$('ssPeople')||document.querySelector('#modalroot .ss-group-room'))closeModal();
 if($('swapstayNoticePopover'))closeSwapstayNoticePopover();
});
async function publicProfileModal(id){
 if(!id||window.__ssSignedOut)return;
 const seq=++publicProfileSequence,route=navigationVersion,account=viewer();
 const current=()=>seq===publicProfileSequence&&route===navigationVersion&&account===viewer()&&!window.__ssSignedOut;
 try{
  const [pr,rr,fc,fg,followState,postsResult,storiesResult]=await Promise.all([sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge,created_at').eq('id',id).maybeSingle(),sb.from('user_reviews').select('id,reviewer_id,rating,title,review,review_type,created_at').eq('reviewed_user_id',id).eq('visibility','published').order('created_at',{ascending:false}).limit(12),sb.from('follows').select('follower_id',{count:'exact',head:true}).eq('following_id',id),sb.from('follows').select('following_id',{count:'exact',head:true}).eq('follower_id',id),user&&user.id!==id?sb.from('follows').select('follower_id').eq('follower_id',user.id).eq('following_id',id).maybeSingle():Promise.resolve({data:null,error:null}),sb.from('posts').select('id,content,media_url,created_at,location').eq('author_id',id).order('created_at',{ascending:false}).limit(30),sb.from('stories').select('id,media_url,media_type,caption,created_at,expires_at').eq('author_id',id).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(10)]);
  if(!current())return;
  if(pr.error)throw pr.error;if(rr.error)throw rr.error;if(fc.error)throw fc.error;if(fg.error)throw fg.error;if(followState.error)throw followState.error;if(postsResult.error)throw postsResult.error;if(storiesResult.error)throw storiesResult.error;
  if(!pr.data){toast('Este perfil não está disponível.');return}
  const p=pr.data,reviews=rr.data||[],profilePosts=postsResult.data||[],profileStories=storiesResult.data||[],postIds=profilePosts.map(post=>post.id),ids=[...new Set(reviews.map(x=>x.reviewer_id))];
  let profileMedia=[];
  if(postIds.length){const mediaResult=await sb.from('post_media').select('post_id,media_url,media_type,position').in('post_id',postIds).order('position');if(!current())return;if(mediaResult.error)console.warn('[SwapStay] post_media indisponível; usando mídia principal da publicação:',mediaResult.error);else profileMedia=mediaResult.data||[]}
  let authors={};
  if(ids.length){const ar=await sb.from('profile_directory').select('id,full_name,username,avatar_url,has_verified_badge').in('id',ids);if(!current())return;if(ar.error)throw ar.error;authors=Object.fromEntries((ar.data||[]).map(x=>[x.id,x]))}
  const hostReviews=reviews.filter(x=>x.review_type==='host'),travelerReviews=reviews.filter(x=>x.review_type==='traveler');
  const averageOf=list=>list.length?(list.reduce((sum,x)=>sum+Number(x.rating||0),0)/list.length).toFixed(1):'—';
  const avgHost=averageOf(hostReviews),avgTraveler=averageOf(travelerReviews),avg=averageOf(reviews);
  page='publicprofile';try{sessionStorage.setItem('swapstay-current-page','publicprofile');sessionStorage.setItem('swapstay-public-profile',id)}catch(e){}drawNav();
  const joined=p.created_at?new Date(p.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR',{month:'long',year:'numeric'}):'';
  const location=[p.city,p.state,p.country].filter(Boolean).join(' · ');
  const avatar=p.avatar_url?'<img class="public-profile-avatar" src="'+esc(p.avatar_url)+'" alt="Foto de '+esc(p.full_name||'viajante')+'">':'<div class="public-profile-avatar public-profile-initial">'+esc((p.full_name||'V')[0].toUpperCase())+'</div>';
  const kinds=({pt:['anfitrião','viajante','Avaliações recentes','Até 12 avaliações públicas mais recentes, por tipo de experiência.'],en:['host','traveler','Recent reviews','Up to 12 recent public reviews, grouped by experience.'],es:['anfitrión','viajero','Reseñas recientes','Hasta 12 reseñas públicas recientes, por experiencia.']})[appLanguage];
  const reviewSummary='<strong>★ '+avgHost+' '+kinds[0]+' · ★ '+avgTraveler+' '+kinds[1]+'</strong><span>'+kinds[2]+' ('+reviews.length+')</span>';
  $('main').innerHTML=
   '<div class="public-profile-back"><button class="btn light" data-page="explore">← Voltar às oportunidades</button></div>'+
   '<section class="public-profile-hero">'+
    '<div class="public-profile-cover"><span>SWAPSTAY · TRAVEL COMMUNITY</span><div class="public-profile-cover-orbit"></div></div>'+
    '<div class="public-profile-identity">'+avatar+
     '<div class="public-profile-maininfo"><span class="public-profile-eyebrow" style="color:#64748b!important">PERFIL DO VIAJANTE</span><h1 style="color:#172b4d!important;font-weight:800!important;text-shadow:none!important;position:relative!important;z-index:2!important">'+esc(p.full_name||'Viajante')+(p.has_verified_badge?'<span class="public-profile-verified" title="Perfil verificado">✓</span>':'')+'</h1>'+
      '<div class="public-profile-handle">@'+esc(p.username||'viajante')+'</div>'+
      (location?'<div class="public-profile-location">⌖ '+esc(location)+'</div>':'')+
     '</div>'+
     '<div class="public-profile-actions">'+(user&&user.id!==id?'<button class="btn '+(followState.data?'light':'blue')+' public-follow-button" data-follow="'+id+'" data-following="'+(!!followState.data)+'">'+(followState.data?'✓ Seguindo':'+ Seguir')+'</button><button class="btn blue" data-contact="'+id+'">✉ Enviar mensagem</button>':'')+'</div>'+
    '</div>'+
    '<div class="public-profile-bio">'+esc(p.bio||'Este viajante ainda não adicionou uma apresentação.')+'</div>'+
    '<div class="public-profile-stats"><div><b>'+profilePosts.length+'</b><span>Publicações</span></div><div><b data-followers-count>'+(fc.count||0)+'</b><span>Seguidores</span></div><div><b>'+(fg.count||0)+'</b><span>Seguindo</span></div><div class="public-profile-rating">'+reviewSummary+'</div></div>'+ 
    (joined?'<div class="public-profile-member">✦ Membro SwapStay desde '+esc(joined)+'</div>':'')+
   '</section>'+
   
   '<section class="public-profile-reviews"><div class="public-profile-section-head"><div><span class="home-overline">CONFIANÇA E REPUTAÇÃO</span><h2>Avaliações da comunidade</h2><p>'+kinds[3]+'</p></div></div>'+
    '<div class="review-kind-tabs" role="group"><button type="button" aria-pressed="true" aria-controls="reviewHostPanel" class="active" data-review-tab="host">Como anfitrião ('+hostReviews.length+')</button><button type="button" aria-pressed="false" aria-controls="reviewTravelerPanel" data-review-tab="traveler">Como viajante ('+travelerReviews.length+')</button></div>'+
    '<div id="reviewHostPanel">'+(hostReviews.map(rv=>{const a=authors[rv.reviewer_id]||{};return '<article class="public-profile-review"><div class="public-profile-review-top">'+(a.avatar_url?'<img src="'+esc(a.avatar_url)+'" alt="">':'<span>'+esc((a.full_name||'V')[0].toUpperCase())+'</span>')+'<div><b>'+esc(a.full_name||'Viajante')+(a.has_verified_badge?' ✓':'')+'</b><small>@'+esc(a.username||'viajante')+' · '+new Date(rv.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small></div><strong>★ '+Number(rv.rating||0)+'/5</strong></div>'+(rv.title?'<h3>'+esc(rv.title)+'</h3>':'')+'<p>'+esc(rv.review||'')+'</p></article>'}).join('')||'<div class="public-profile-empty"><b>Sem avaliações como anfitrião.</b></div>')+'</div>'+
    '<div id="reviewTravelerPanel" class="hidden">'+(travelerReviews.map(rv=>{const a=authors[rv.reviewer_id]||{};return '<article class="public-profile-review"><div class="public-profile-review-top">'+(a.avatar_url?'<img src="'+esc(a.avatar_url)+'" alt="">':'<span>'+esc((a.full_name||'V')[0].toUpperCase())+'</span>')+'<div><b>'+esc(a.full_name||'Viajante')+(a.has_verified_badge?' ✓':'')+'</b><small>@'+esc(a.username||'viajante')+' · '+new Date(rv.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small></div><strong>★ '+Number(rv.rating||0)+'/5</strong></div>'+(rv.title?'<h3>'+esc(rv.title)+'</h3>':'')+'<p>'+esc(rv.review||'')+'</p></article>'}).join('')||'<div class="public-profile-empty"><b>Sem avaliações como viajante.</b></div>')+'</div>'+
   '</section>';

  wireConnections(id,document.querySelector('.public-profile-stats'));
  if(account&&account!==id){
   const root=document.querySelector('.public-profile-actions');
   import('./contact-privacy.js?v=1').then(m=>{
    if(root?.isConnected&&current())m.mountContact(root,sb,account,id,appLanguage,current);
   }).catch(()=>{if(current())toast('Não foi possível carregar as opções de contato.')});
  }
  document.querySelectorAll('[data-review-tab]').forEach(button=>button.addEventListener('click',()=>{
   const kind=button.dataset.reviewTab;
   document.querySelectorAll('[data-review-tab]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button))});
   $('reviewHostPanel').classList.toggle('hidden',kind!=='host');
   $('reviewTravelerPanel').classList.toggle('hidden',kind!=='traveler');
  }));
  const socialSections=document.createElement('div');socialSections.className='public-profile-social';
  const storyMarkup=profileStories.length?'<section class="public-profile-stories"><div class="public-profile-section-head"><div><span class="home-overline">MOMENTOS</span><h2>Stories</h2></div></div><div class="public-profile-story-row">'+profileStories.map(st=>'<button class="public-profile-story" data-story="'+st.id+'"><span>'+(st.media_type!=='video'&&st.media_url?'<img src="'+esc(st.media_url)+'" alt="Story de '+esc(p.full_name||'viajante')+'">':'<i>▶</i>')+'</span><small>'+new Date(st.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR',{day:'2-digit',month:'short'})+'</small></button>').join('')+'</div></section>':'';
  const postMarkup=profilePosts.length?'<section class="public-profile-posts"><div class="public-profile-section-head"><div><span class="home-overline">PUBLICAÇÕES</span><h2>Momentos compartilhados</h2><p>'+profilePosts.length+' publicação(ões) recentes</p></div></div><div class="public-profile-post-grid">'+profilePosts.map(post=>{const media=profileMedia.filter(m=>m.post_id===post.id).sort((a,b)=>(a.position||0)-(b.position||0));const cover=media[0]?.media_url||post.media_url;const visual=cover?(media[0]?.media_type==='video'?'<video muted playsinline preload="metadata" loading="lazy" src="'+esc(cover)+'"></video>':'<img loading="lazy" decoding="async" src="'+esc(cover)+'" alt="Foto da publicação de '+esc(p.full_name||'viajante')+'">'):'<div class="public-profile-post-text">✦</div>';const multi=media.length>1?'<i class="public-profile-post-multi" aria-label="Várias fotos">▧</i>':'';const video=media[0]?.media_type==='video'?'<i class="public-profile-post-video">▶</i>':'';return '<article class="public-profile-post-card"><button type="button" class="public-profile-post-open" data-profilepost="'+post.id+'" aria-label="Ver publicação">'+visual+multi+video+'<span class="public-profile-post-hover">♡ Ver publicação</span></button></article>'}).join('')+'</div></section>':'<section class="public-profile-posts"><div class="public-profile-empty"><span>▧</span><b>Nenhuma publicação por enquanto.</b><p>Quando este viajante compartilhar fotos e momentos, eles aparecerão aqui.</p></div></section>';
  socialSections.innerHTML=storyMarkup+postMarkup;
  const profileMain=$('main');const reviewsSection=profileMain?.querySelector('.public-profile-reviews');if(reviewsSection)reviewsSection.insertAdjacentElement('beforebegin',socialSections);else if(profileMain)profileMain.appendChild(socialSections);if(!socialSections.isConnected)throw new Error('Não foi possível renderizar as publicações deste perfil.');
  window.scrollTo({top:0,behavior:'smooth'});
 }catch(e){if(current())err(e)}
}

async function editExchangePreferences(listingId){
 const dialog=ownerDialog();if(!dialog.before()||!listingId)return;
 try{
  const {data:listing,error}=await sb.from('listings').select('id,desired_regions,date_flexibility_days').eq('id',listingId).eq('owner_id',dialog.owner.id).single();
  if(!dialog.before())return;
  if(error)throw error;
  modal('Preferências da sua troca','<form id="matchpreferencesform"><p class="muted">Defina para onde você gostaria de viajar. O sistema só considera matches em que o outro cotista também deseja o destino da sua semana.</p><label class="label">Destinos desejados (cidade ou estado)</label><input class="input" name="desired_regions" maxlength="500" required value="'+esc((listing.desired_regions||[]).join(', '))+'" placeholder="Ex.: Gramado, RS, Caldas Novas, GO"><label class="label">Flexibilidade de datas</label><select class="input" name="date_flexibility_days"><option value="0" '+(listing.date_flexibility_days===0?'selected':'')+'>Datas exatas</option><option value="3" '+(listing.date_flexibility_days===3?'selected':'')+'>Até 3 dias</option><option value="7" '+(listing.date_flexibility_days===7?'selected':'')+'>Até 7 dias</option><option value="14" '+(listing.date_flexibility_days===14?'selected':'')+'>Até 14 dias</option><option value="30" '+(listing.date_flexibility_days===30?'selected':'')+'>Até 30 dias</option></select><button class="btn blue block">Salvar preferências</button></form>');
  const editor=$('matchpreferencesform');
  editor.addEventListener('submit',async e=>{
   e.preventDefault();if(!dialog.active(editor))return;
   try{
   const form=new FormData(e.target),regions=String(form.get('desired_regions')||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,20);
   if(!regions.length){toast('Informe pelo menos um destino desejado.');return}
   const update=await sb.from('listings').update({desired_regions:regions,date_flexibility_days:Number(form.get('date_flexibility_days')||7)}).eq('id',listingId).eq('owner_id',dialog.owner.id);
   if(!dialog.active(editor))return;
   if(update.error)throw update.error;
   if(editor.elements.desired_regions.value!==form.get('desired_regions')||editor.elements.date_flexibility_days.value!==form.get('date_flexibility_days'))return;
   closeModal();toast('Preferências de troca atualizadas.');await renderWeeks();
   }catch(error){if(dialog.active(editor))err(error)}
  });
 }catch(error){if(dialog.before())err(error)}
}

async function findExchangeMatches(listingId){
 const dialog=ownerDialog();if(!dialog.before()||!listingId)return;
 startLoading('Procurando trocas compatíveis nos dois sentidos…');
 try{
  const result=await sb.rpc('swapstay_find_exchange_matches',{p_listing_id:listingId});
  if(!dialog.before())return;
  if(result.error)throw result.error;
  const rows=result.data||[];
  const html=rows.length?'<div class="match-results">'+rows.map(row=>'<article class="match-result-card"><div class="match-result-score"><b>'+Number(row.compatibility_score||0)+'</b><small>compatibilidade</small></div><div class="match-result-info"><h3>'+esc(row.title||row.resort_name)+'</h3><p>'+esc([row.resort_name,row.city,row.state].filter(Boolean).join(' · '))+'</p><small>'+date(row.start_date)+' – '+date(row.end_date)+'</small><ul>'+((row.match_reasons||[]).map(reason=>'<li>'+esc(reason)+'</li>').join(''))+'</ul><button class="btn blue sm" type="button" data-match-proposal="'+row.listing_id+'">Preparar proposta ↗</button></div></article>').join('')+'</div>':'<div class="account-empty"><h3>Ainda não encontramos uma troca recíproca.</h3><p>O motor só considera ofertas ativas em que os dois cotistas indicaram o destino um do outro e as datas respeitam a flexibilidade informada.</p><p>Edite sua oferta para incluir mais destinos desejados e aumentar as possibilidades.</p></div>';
  modal('Matches de troca','<div data-week-matches>'+html+'</div>');
  document.querySelectorAll('#modalroot [data-match-proposal]').forEach(button=>button.addEventListener('click',async event=>{event.preventDefault();event.stopPropagation();if(!dialog.active(button))return;const row=rows.find(x=>x.listing_id===button.dataset.matchProposal);if(!row)return;const message='Encontrei este possível match recíproco no SwapStay. Gostaria de conversar para confirmar datas, condições, taxas e regras do empreendimento antes de avançarmos.';await exchangeModal(row.listing_id,message,row)}));
 }catch(error){if(dialog.before())err(error)}
 finally{finishLoading()}
}

async function details(){
 const route=navigationVersion,owner=viewer();
 if(!selectedListing){await explore();toast('Selecione uma oportunidade para ver os detalhes.');return}
 let l=market.find(x=>x.listing_id===selectedListing);
 if(!l){await refreshMarket();l=market.find(x=>x.listing_id===selectedListing)}
 if(route!==navigationVersion||owner!==viewer())return;
 if(!l){$('main').innerHTML='<div class="card empty"><h2>Oportunidade indisponível</h2><p class="muted">Esta oferta pode ter sido encerrada ou não está mais disponível. Atualize a lista para consultar outras oportunidades.</p><button class="btn blue" data-page="explore">Voltar para oportunidades</button></div>';return}
 const mine=l.owner_id===user?.id;
 const isRent=l.listing_type==='rental';let exchangePending=false;
 if(user&&!mine&&!isRent){const pending=await sb.from('exchange_requests').select('id').eq('listing_id',l.listing_id).eq('requester_id',user.id).eq('status','pending').limit(1);if(pending.error)throw pending.error;exchangePending=!!(pending.data||[]).length;}
 const reviewQuery=await sb.from('user_reviews').select('id,reviewer_id,rating,title,review,created_at').eq('reviewed_user_id',l.owner_id).eq('review_type','host').eq('visibility','published').order('created_at',{ascending:false}).limit(12);if(reviewQuery.error)throw new Error('Não foi possível carregar avaliações do anfitrião: '+reviewQuery.error.message);
 const reviewRows=reviewQuery.data||[],reviewerIds=[...new Set(reviewRows.map(x=>x.reviewer_id))];let reviewerMap={};if(reviewerIds.length){const rp=await sb.from('profile_directory').select('id,full_name,username,avatar_url,has_verified_badge').in('id',reviewerIds);if(rp.error)throw rp.error;reviewerMap=Object.fromEntries((rp.data||[]).map(x=>[x.id,x]))}
 if(route!==navigationVersion||owner!==viewer())return;
 const hostAverage=reviewRows.length?(reviewRows.reduce((sum,x)=>sum+Number(x.rating||0),0)/reviewRows.length).toFixed(1):null;
 const hostReviewsHtml='<section class="host-reviews-panel"><div class="host-reviews-heading"><div><span class="home-overline">REPUTAÇÃO NA COMUNIDADE</span><h2>Avaliações do anfitrião</h2><p>Opiniões de viajantes que concluíram uma experiência elegível.</p></div><div class="host-rating-summary">'+(hostAverage?'<b>★ '+hostAverage+'</b><small>'+reviewRows.length+' avaliação(ões)</small>':'<b>—</b><small>Sem avaliações ainda</small>')+'</div></div>'+(reviewRows.map(rv=>{const author=reviewerMap[rv.reviewer_id]||{};return '<article class="host-review-row"><div class="host-review-author">'+(author.avatar_url?'<img src="'+esc(author.avatar_url)+'" alt="">':'<span>'+esc((author.full_name||'V')[0])+'</span>')+'<div><b>'+esc(author.full_name||'Viajante SwapStay')+(author.has_verified_badge?' ✓':'')+'</b><small>@'+esc(author.username||'viajante')+' · '+new Date(rv.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small></div><strong>★ '+Number(rv.rating||0)+'/5</strong></div><h3>'+esc(rv.title||'Avaliação')+'</h3><p>'+esc(rv.review||'')+'</p></article>'}).join('')||'<div class="host-reviews-empty">Este anfitrião ainda não recebeu avaliações publicadas. As avaliações aparecem após experiências elegíveis concluídas.</div>')+'</section>';
 $('main').innerHTML=
 '<button class="btn light" data-page="explore">← Voltar para explorar</button>'+
 '<section class="offer-detail"><div class="offer-detail-image">'+offerPhoto(l)+'<span class="market-kind '+(isRent?'':'exchange')+'">'+(isRent?'Aluguel':'Troca')+'</span></div><div class="offer-detail-main"><div class="offer-detail-kicker">OPORTUNIDADE SWAPSTAY</div><h1>'+esc(l.title||l.resort_name)+'</h1><p class="offer-detail-location">⌖ '+esc([l.city,l.state].filter(Boolean).join(', ')||'Localização a confirmar')+'</p><div class="offer-detail-dates"><span>▦ Período da estadia</span><b>'+date(l.start_date)+' – '+date(l.end_date)+'</b></div><div class="offer-detail-description">'+esc(l.description||'O proprietário não adicionou uma descrição para esta oferta.')+'</div><button class="offer-detail-owner offer-owner-profile" data-publicprofile="'+l.owner_id+'"><div class="offer-owner-avatar">'+esc((l.owner_name||'U')[0])+'</div><div><small>ANFITRIÃO · VER PERFIL</small><b>'+esc(l.owner_name||'Usuário SwapStay')+(l.owner_verified?' · ✓ Verificado':'')+'</b><span>Conhecer perfil e reputação →</span></div></button><div class="offer-detail-price"><small>'+(isRent?'Valor anunciado':'Modalidade disponível')+'</small><strong>'+(isRent?money(l.price):'Disponível para troca')+'</strong></div>'+(mine?'<div class="notice">Esta é sua oferta. Você pode acompanhar as solicitações na área Minhas viagens.</div>':''+(isRent?'<div class="listing-interest-actions"><button class="btn green block offer-primary-action" data-rent="'+l.listing_id+'">⌂ Solicitar aluguel desta semana</button></div>':'<div class="listing-interest-actions"><button class="btn blue block offer-primary-action" data-interest-exchange="'+l.listing_id+'">⇄ Propor troca desta semana</button></div>')+'')+'<p class="offer-detail-note">O pedido é enviado ao proprietário. Nenhum pagamento é cobrado nesta etapa.</p></div></section>'+(l.resort_id?'<section class="offer-resort-inline"><div><span class="home-overline">EMPREENDIMENTO</span><h2>'+esc(l.resort_name||'Conheça o resort')+'</h2><p>'+esc([l.city,l.state].filter(Boolean).join(' · '))+'</p></div><button class="btn light" data-resort="'+l.resort_id+'">Ver informações do resort →</button></section>':'')+hostReviewsHtml;
 await track('view_listing',l.city,l.resort_id)
}

async function sendListingInterest(id,interestType){
 if(!user){openAuth('Entre na sua conta para demonstrar interesse nesta semana.');return}
 const l=market.find(x=>x.listing_id===id);
 if(!l){toast('Esta oferta não está mais disponível. Atualize a página e tente novamente.');return}
 if(l.owner_id===user.id){toast('Esta é sua própria oferta.');return}
 if(interestType!=='rent'&&interestType!=='exchange'){toast('Selecione uma opção válida.');return}
 if(l.listing_type!==(interestType==='rent'?'rental':'exchange')){toast('Esta ação não corresponde ao tipo desta oferta.');return}
 try{
  const ownerResult=await sb.from('profiles').select('full_name,username').eq('id',l.owner_id).maybeSingle();
  if(ownerResult.error)throw ownerResult.error;
  const owner=ownerResult.data||{};
  const handle=(String(owner.username||'').trim().replace(/^@/,'')||String(owner.full_name||l.owner_name||'anfitriao').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9._]+/g,'.').replace(/^\\.|\\.$/g,''));
  const senderName=profile?.full_name||user.email?.split('@')[0]||'Viajante SwapStay';
  const senderHandle=profile?.username?' (@'+profile.username+')':'';
  const action=interestType==='rent'?'locar':'trocar';
  const offerName=l.title||l.resort_name||'esta semana';
  const period=[l.start_date&&date(l.start_date),l.end_date&&date(l.end_date)].filter(Boolean).join(' – ');
  const message=appLanguage==='en'?'Hi, @'+handle+'! I saw your listing "'+offerName+'"'+(period?' ('+period+')':'')+' on SwapStay and I’m interested in '+(interestType==='rent'?'renting':'exchanging')+' this week. Can we discuss the details?\\n\\n— '+senderName+senderHandle:appLanguage==='es'?'¡Hola, @'+handle+'! Vi tu oferta "'+offerName+'"'+(period?' ('+period+')':'')+' en SwapStay y me interesa '+(interestType==='rent'?'alquilar':'intercambiar')+' esta semana. ¿Podemos hablar de los detalles?\\n\\n— '+senderName+senderHandle:'Olá, @'+handle+'! Vi sua oferta "'+offerName+'"'+(period?' ('+period+')':'')+' no SwapStay e tenho interesse em '+action+' esta semana. Podemos conversar sobre os detalhes?\\n\\n— '+senderName+senderHandle;
  if(interestType==='exchange'){
   const sent=await sb.rpc('send_exchange_request',{p_listing_id:id,p_offered_week_id:null,p_message:message});if(sent.error)throw sent.error;
   await track('listing_exchange_interest',l.city,l.resort_id,{listing_id:id,owner_id:l.owner_id});
   toast('Solicitação de troca enviada! O proprietário recebeu um aviso e poderá aceitar ou recusar.');
   chatTab='requests';requestTab='sent';await go('chat');return;
  }
  const started=await sb.rpc('start_conversation',{p_other_user_id:l.owner_id});
  if(started.error)throw started.error;
  if(!started.data)throw new Error('Não foi possível iniciar a conversa com o anfitrião.');
  const inserted=await sb.rpc('send_message',{p_conversation_id:started.data,p_content:message});
  if(inserted.error)throw inserted.error;
  activeChat=started.data;
  await track(interestType==='rent'?'listing_rental_interest':'listing_exchange_interest',l.city,l.resort_id,{listing_id:id,owner_id:l.owner_id});
  toast('Mensagem enviada! O anfitrião recebeu seu interesse.');
  await go('chatroom');
 }catch(e){err(e)}
}

async function rentListing(id){return runCriticalActionOnce('rent:'+id,async()=>{
 const lang=appLanguage==='en'?'en':appLanguage==='es'?'es':'pt';
 const label=(pt,en,es)=>({pt,en,es})[lang];
 if(!user){openAuth(label('Entre na sua conta para solicitar o aluguel.','Sign in to request a rental.','Inicia sesión para solicitar el alquiler.'));return}
 const listing=market.find(item=>item.listing_id===id);
 if(!listing||listing.listing_type!=='rental'){toast(label('Esta oferta não está mais disponível.','This offer is no longer available.','Esta oferta ya no está disponible.'));return}
 if(listing.owner_id===user.id){toast(label('Você não pode solicitar o aluguel da sua própria oferta.','You cannot rent your own listing.','No puedes alquilar tu propia oferta.'));return}
 const current=decisionContext();
 const quoted=supportsService('rent_listing_quoted');
 const currentService=supportsService('rent_listing');
 const quote={listing_id:id,renter_id:user.id,price:listing.price,currency:listing.currency,start_date:listing.start_date,end_date:listing.end_date};
 const changed=label('A oferta mudou. Confira o preço e as datas antes de confirmar de novo.','This offer changed. Check the price and dates before confirming again.','La oferta cambió. Revisa el precio y las fechas antes de volver a confirmar.');
 const reload=label('Atualize a página para conferir as condições do aluguel.','Refresh the page to check the rental terms.','Actualiza la página para consultar las condiciones del alquiler.');
 const pending=label('Confira Minhas viagens antes de tentar de novo. Não foi possível confirmar o resultado.','Check My trips before retrying. We could not confirm the outcome.','Revisa Mis viajes antes de volver a intentarlo. No pudimos confirmar el resultado.');
 const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
 if((!quoted&&!currentService)||quote.currency!=='BRL'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(String(quote.price))||
    !validDay(quote.start_date)||!validDay(quote.end_date)||quote.start_date>=quote.end_date){toast(reload);return}
 const format=new Intl.DateTimeFormat(({pt:'pt-BR',en:'en-US',es:'es-ES'})[lang],{dateStyle:'medium',timeZone:'UTC'});
 const period=[quote.start_date,quote.end_date].map(d=>format.format(new Date(d))).join(' – ');
 const title=listing.title||listing.resort_name||label('esta semana','this week','esta semana');
 const confirmation=label('Solicitar aluguel de ','Request a rental for ','¿Solicitar el alquiler de ')+title+'?\n\n'+period+'\n'+money(quote.price)+'\n\n'+
  label('O pedido será enviado ao anfitrião. Nenhum pagamento será cobrado nesta etapa.','This request goes to the host. You will not be charged at this step.','Se enviará la solicitud al anfitrión. No se cobrará en este paso.');
 if(!confirm(confirmation)||user?.id!==quote.renter_id)return;
 let result,updated;
 try{
  if(quoted){
   result=await callApi('rent_listing_quoted',quote,quote.renter_id);
  }else{
   // Current production contract. Refresh the offer before the single request.
   // The atomic quote check stays on the server when that operation is enabled.
   const originPage=page;
   try{updated=await sb.rpc('marketplace_listings')}catch{if(current())toast(reload);return}
   if(!current()||originPage!==page)return;
   if(updated.error||!Array.isArray(updated.data)){toast(reload);return}
   const fresh=updated.data.find(row=>row.listing_id===id);
   if(!fresh||fresh.listing_type!=='rental'||fresh.owner_id!==listing.owner_id||
      fresh.week_id!==listing.week_id||fresh.resort_id!==listing.resort_id||
      fresh.price==null||String(fresh.price).trim()===''||Number(fresh.price)!==Number(quote.price)||
      fresh.currency!==quote.currency||fresh.start_date!==quote.start_date||fresh.end_date!==quote.end_date){
    throw new Error('rental_quote_changed');
   }
   result=await callApi('rent_listing',{listing_id:id},quote.renter_id);
  }
 }catch(e){
  if(!current())return;
  if(['rental_quote_changed','listing_changed_retry'].includes(e.message)){
   const originPage=page;
   try{
    updated??=await sb.rpc('marketplace_listings');
    if(updated.error||!Array.isArray(updated.data))throw new Error('market_unavailable');
    if(!current()||originPage!==page)return;
    market=updated.data.filter(l=>l.owner_id!==user.id);
    if(page==='details'&&selectedListing===id||page==='explore'||page==='home'){
     await go(page==='details'&&!market.some(x=>x.listing_id===id)?'explore':page);
    }
    if(user?.id===quote.renter_id)toast(changed);
   }catch{if(user?.id===quote.renter_id)toast(reload)}
   return;
  }
  if(['unknown_operation','invalid_rental_quote','booking_unavailable'].includes(e.message)){
   toast(label('A confirmação do aluguel está indisponível. Consulte Minhas viagens antes de tentar novamente.','Rental confirmation is unavailable. Check My trips before retrying.','La confirmación del alquiler no está disponible. Revisa Mis viajes antes de volver a intentarlo.'));return;
  }
  if(e.message==='account_changed'){toast(reload);return}
  if(e instanceof TypeError){toast(pending);return}
  err(e);return;
 }
 if(!current())return;
 const booked=result?.booking;
 if(!booked||booked.listing_id!==id||booked.renter_id!==quote.renter_id||booked.status!=='pending'){toast(pending);return}
 if((booked.amount!=null&&Number(booked.amount)!==Number(quote.price))||
    (booked.start_date&&booked.start_date!==quote.start_date)||(booked.end_date&&booked.end_date!==quote.end_date)){
  await go('trips');
  toast(label('O pedido ficou pendente com condições diferentes. Confira os detalhes em Minhas viagens.','Your pending request has different terms. Check My trips.','Tu solicitud pendiente tiene condiciones diferentes. Revisa Mis viajes.'));
  return;
 }
 void track('rent_booking',listing.city,listing.resort_id,{listing_id:id,owner_id:listing.owner_id}).catch(()=>{});
 toast(label('Solicitação enviada! Acompanhe a resposta em Minhas viagens.','Request sent! Check My trips for the reply.','¡Solicitud enviada! Consulta la respuesta en Mis viajes.'));
 await go('trips');
})}

async function exchangeModal(id,prefillMessage='',matchRow=null){
 const l=market.find(x=>x.listing_id===id)||matchRow;
 if(!l)return;
 if(!user){openAuth('Entre para propor uma troca.');return}
 const current=decisionContext(),previous=$('modalroot').firstElementChild;
 try{
  const meta=await sb.from('listings').select('date_flexibility_days').eq('id',id).maybeSingle();
  if(!current()||previous!==$('modalroot').firstElementChild)return;
  if(meta.error)throw meta.error;
  if(!meta.data)throw new Error('Esta oferta não está mais disponível.');
  const flexibilityValue=meta.data.date_flexibility_days===null||meta.data.date_flexibility_days===undefined?7:Number(meta.data.date_flexibility_days);
  const flexibility=Number.isFinite(flexibilityValue)?Math.max(0,Math.min(60,flexibilityValue)):7;
  const dayDifference=(a,b)=>Math.abs((new Date(a+'T00:00:00Z').getTime()-new Date(b+'T00:00:00Z').getTime())/86400000);
  const availableWeeks=weeks.filter(w=>w.status==='available');
  const compatibleWeeks=availableWeeks.filter(w=>
   Number.isFinite(dayDifference(l.start_date,w.start_date))&&
   Number.isFinite(dayDifference(l.end_date,w.end_date))&&
   dayDifference(l.start_date,w.start_date)<=flexibility&&
   dayDifference(l.end_date,w.end_date)<=flexibility
  );
  const opts=compatibleWeeks.map(w=>'<option value="'+w.id+'">'+esc(w.ownerships?.resorts?.name||'Resort')+' · '+date(w.start_date)+' – '+date(w.end_date)+'</option>').join('');
  const noCompatibleWeeks=availableWeeks.length>0&&compatibleWeeks.length===0
   ?'<div class="notice">Nenhuma das suas semanas está dentro da flexibilidade de até '+flexibility+' dias deste anúncio. Você ainda pode iniciar a conversa sem indicar uma semana.</div>'
   :'';
  modal('Propor troca','<p><b>'+esc(l.title||l.resort_name||'Oportunidade de troca')+'</b></p><p class="muted small">O anfitrião aceita diferenças de até '+flexibility+' dias nas datas de início e término. O match não garante a troca; confira também taxas, regras do empreendimento e elegibilidade.</p>'+noCompatibleWeeks+'<label class="label">Sua semana disponível (opcional)</label><select id="offeredweek" class="input"><option value="">Ainda não quero indicar uma semana</option>'+opts+'</select>'+(availableWeeks.length?'':'<div class="notice">Você ainda não tem semanas disponíveis cadastradas. É possível iniciar a conversa sem indicar uma semana.</div>')+'<label class="label">Mensagem (edite antes de enviar)</label><textarea id="exchangemsg" class="input" rows="3" maxlength="750" placeholder="Conte qual período ou destino procura">'+esc(prefillMessage)+'</textarea><button class="btn blue block" data-confirmexchange="'+id+'">Revisar e enviar proposta</button>');
 }catch(error){if(current())err(error)}
}

async function sendExchange(id,offeredWeekId,message){return runCriticalActionOnce('exchange-send:'+id,async()=>{if(!id||id==='undefined'||id==='null'){toast('Esta oferta não está disponível. Atualize a página e tente novamente.');return}if(!user){openAuth('Entre para solicitar esta troca.');return}const current=decisionContext(),dialog=$('modalroot').firstElementChild;
 const weekId=offeredWeekId||null;const note=String(message||'').trim();if(note.length>750){toast('A mensagem pode ter no máximo 750 caracteres quando você informa uma semana.');return}const offered=weekId?weeks.find(w=>w.id===weekId&&w.status==='available'):null;if(weekId&&!offered){toast('A semana selecionada não está mais disponível. Atualize suas semanas e tente novamente.');return}const offeredSummary=offered?'Semana oferecida: '+(offered.ownerships?.resorts?.name||'Resort')+' · '+date(offered.start_date)+' – '+date(offered.end_date)+'.':'';const fullMessage=[offeredSummary,note].filter(Boolean).join('\n\n');try{const sent=await sb.rpc('send_exchange_request',{p_listing_id:id,p_offered_week_id:weekId,p_message:fullMessage||null});if(!current()||dialog!==$('modalroot').firstElementChild)return;
 if(sent.error)throw sent.error;
 closeModal();
 void track('exchange_request').catch(()=>{});
 toast('Proposta enviada! Você pode acompanhar em Mensagens > Solicitações > Enviadas.');chatTab='requests';requestTab='sent';await go('chat')}catch(e){if(current()&&dialog===$('modalroot').firstElementChild)err(e)}
})}

let periodRequest=0;
window.addEventListener('ss-account-change',()=>{
 periodRequest++;
 document.querySelector('#main [data-week-page]')?.remove();
 if(document.querySelector('#modalroot [data-week-matches],#matchpreferencesform,#ownershipform,#weekform,#publishform,#resortform,#registerFirstResort'))closeModal();
});
async function renderWeeks(){
 const context=decisionContext(),request=++periodRequest;
 const current=()=>context()&&request===periodRequest;
 if(!current())return;
 try{
 const [wr,or,lr]=await Promise.all([sb.from('weeks').select('id,ownership_id,start_date,end_date,status,ownerships(id,resort_id,unit_identifier,ownership_type,verified,resorts(id,name,city,state))').order('start_date'),sb.from('ownerships').select('id,resort_id,unit_identifier,ownership_type,verified,resorts(id,name,city,state)').eq('owner_id',user.id).order('created_at',{ascending:false}),sb.from('listings').select('id,week_id,listing_type,status,title,desired_regions,desired_resort_ids,date_flexibility_days').eq('owner_id',user.id)]);
 if(!current())return;
 if(wr.error)throw wr.error;if(or.error)throw or.error;if(lr.error)throw lr.error;const own=or.data||[],ids=new Set(own.map(o=>o.id));
 weeks=(wr.data||[]).filter(w=>ids.has(w.ownership_id));
 const listingByWeek=new Map((lr.data||[]).map(x=>[x.week_id,x]));
 $('main').innerHTML='<div data-week-page><section class="account-page-hero"><div><span class="home-overline">ORGANIZE SEUS PERÍODOS</span><h1>Minhas semanas</h1><p>Cadastre suas propriedades e gerencie os períodos que pode disponibilizar.</p></div><div class="account-hero-actions"><button class="btn light" data-addresort>＋ Cadastrar resort</button><button class="btn blue" data-addownership>＋ Adicionar propriedade</button></div></section><div class="notice weeks-notice">Cadastre apenas propriedades e períodos que você realmente possui ou está autorizado a oferecer. A verificação ajuda a dar mais confiança aos outros viajantes.</div>'+
 '<section class="account-list-section"><div class="account-section-heading"><div><h2>Minhas propriedades</h2><p>Empreendimentos vinculados à sua conta.</p></div><span class="account-count">'+own.length+'</span></div>'+
 (own.map(o=>'<article class="week-property-card"><div class="week-property-icon">⌂</div><div class="week-property-info"><h3>'+esc(o.resorts?.name||'Resort')+'</h3><p>'+esc([o.resorts?.city,o.resorts?.state].filter(Boolean).join(', ')||'Localização não informada')+'</p><small>'+esc(o.ownership_type)+(o.unit_identifier?' · Unidade '+esc(o.unit_identifier):'')+'</small></div><span class="request-status '+(o.verified?'positive':'waiting')+'">'+(o.verified?'Verificada':'Não verificada')+'</span><button class="btn light sm" data-addweek="'+o.id+'">＋ Cadastrar semana</button></article>').join('')||'<div class="account-empty"><h3>Cadastre sua primeira propriedade</h3><p>Adicione o resort e as informações da sua titularidade para começar a organizar seus períodos.</p><button class="btn blue" data-addownership>Adicionar propriedade</button></div>')+'</section>'+
 '<section class="account-list-section"><div class="account-section-heading"><div><h2>Períodos cadastrados</h2><p>Altere a disponibilidade ou publique uma oferta.</p></div><span class="account-count">'+weeks.length+'</span></div>'+
 (weeks.map(w=>'<article class="week-period-card"><div class="week-period-icon">▦</div><div class="week-period-info"><h3>'+esc(w.ownerships?.resorts?.name||'Resort')+'</h3><p>'+date(w.start_date)+' – '+date(w.end_date)+'</p><small>'+esc([w.ownerships?.resorts?.city,w.ownerships?.resorts?.state].filter(Boolean).join(', '))+'</small></div><span class="request-status '+(w.status==='available'?'positive':'waiting')+'">'+esc(w.status==='available'?'Disponível':w.status)+'</span><div class="week-period-actions"><button class="btn light sm" data-weekstatus="'+w.id+'" data-status="'+w.status+'" '+(['available','reserved'].includes(w.status)?'':'disabled')+'>Alterar status</button><button class="btn blue sm" data-publishweek="'+w.id+'">Publicar oferta</button>'+(listingByWeek.get(w.id)?.listing_type==='exchange'&&listingByWeek.get(w.id)?.status==='active'?(((listingByWeek.get(w.id)?.desired_regions||[]).length||(listingByWeek.get(w.id)?.desired_resort_ids||[]).length)?'<button class="btn light sm" data-findmatches="'+listingByWeek.get(w.id).id+'">✦ Ver matches</button>':'<button class="btn light sm" data-editmatchprefs="'+listingByWeek.get(w.id).id+'">Definir destinos</button>'):'')+'</div></article>').join('')||'<div class="account-empty">Nenhuma semana cadastrada. Adicione um período para começar.</div>')+'</section></div>'
 const root=$('main').querySelector('.account-page-hero');
 const area=root?.closest('[data-week-page]'),member=user.id;
 void import('./market-terms.js?v=1').then(m=>{
  if(!current()||!area?.isConnected)return;
  m.mountMarketTerms(area,sb,member,appLanguage,current);
  m.attachWeekChecks(area,sb,member,appLanguage,current);
 }).catch(()=>{if(current())toast('Não foi possível carregar os termos.')});
 void staysModule().then(m=>current()&&root?.isConnected?m.myOffers(root):undefined).catch(()=>{if(root?.isConnected)toast('Não foi possível listar suas hospedagens.')});
 }catch(error){if(current())throw error}
}

function previewOfferPhoto(form,input){
 let url;
 const preview=document.createElement('img');
 preview.dataset.offerPreview='';preview.hidden=true;
 preview.alt=resetText('Prévia da foto selecionada','Selected photo preview','Vista previa de la foto seleccionada');
 preview.style.cssText='display:none;max-width:100%;width:100%;height:160px;object-fit:contain;border-radius:12px;margin-top:8px';
 input.insertAdjacentElement('afterend',preview);
 function clear(){
  if(url)URL.revokeObjectURL(url);
  url=null;preview.hidden=true;preview.style.display='none';preview.removeAttribute('src');
 }
 const observer=new MutationObserver(()=>{if(!form.isConnected){observer.disconnect();clear()}});
 observer.observe($('modalroot'),{childList:true});
 input.addEventListener('change',()=>{
  clear();
  const file=input.files[0];
  if(!file||!form.isConnected)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024){
   input.value='';toast(resetText('Use uma foto JPG, PNG ou WEBP de até 8 MB.','Use a JPG, PNG or WEBP photo up to 8 MB.','Usa una foto JPG, PNG o WEBP de hasta 8 MB.'));return;
  }
  url=URL.createObjectURL(file);
  preview.src=url;preview.hidden=false;preview.style.display='block';
 });
 preview.addEventListener('error',()=>{
  if(!url||!form.isConnected||preview.getAttribute('src')!==url)return;
  clear();input.value='';toast(resetText('Escolha uma foto que possa ser aberta.','Choose a readable image.','Elige una foto que se pueda abrir.'));
 });
}
async function uploadOfferPhoto(folder,file,owner){
 if(!file?.size)return null;
 const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
 if(!extension)throw new Error(resetText('Use uma foto JPG, PNG ou WEBP.','Use a JPG, PNG or WEBP image.','Usa una imagen JPG, PNG o WEBP.'));
 if(file.size>8*1024*1024)throw new Error(resetText('O limite da foto é 8 MB.','Maximum image size is 8 MB.','El límite de la imagen es 8 MB.'));
 const path=owner.id+'/'+folder+'/'+crypto.randomUUID()+'.'+extension;
 const result=await uploadFileWithProgress('listing-images',path,file,owner.id);
 if(result.error)throw result.error;
 return path;
}
async function discardOfferPhoto(path,owner){
 if(!owner.active()||!path)return;
 try{const r=await sb.storage.from('listing-images').remove([path]);if(r.error)throw r.error}
 catch{console.warn('Limpeza de foto temporária pendente.')}
}
function validPeriod(start,end){
 return !!start&&!!end&&end>start&&Number.isFinite(Date.parse(start))&&Number.isFinite(Date.parse(end));
}
function checkPeriod(start,end,ownershipId){
 if(!validPeriod(start,end)){
  toast(resetText('A saída precisa ser posterior à entrada.','Check-out must be after check-in.','La salida debe ser posterior a la entrada.'));
  return false;
 }
 const clash=ownershipId&&weeks.some(w=>w.ownership_id===ownershipId&&w.status!=='cancelled'&&start<w.end_date&&end>w.start_date);
 if(clash)toast(resetText('Já existe um período nessa cota que inclui essas datas.','An existing period on this share overlaps these dates.','Ya existe un período de esta cuota que coincide con esas fechas.'));
 return !clash;
}
function validOfferPeriod(week){
 if(!week||week.status!=='available'){
  toast(resetText('A semana precisa estar disponível.','This week must be available.','La semana debe estar disponible.'));
  return false;
 }
 if(!checkPeriod(week.start_date,week.end_date))return false;
 if(week.ownerships?.ownership_type==='fractional'&&Date.parse(week.end_date)-Date.parse(week.start_date)<7*86400000){
  toast(resetText('Para anunciar uma fração de multipropriedade, selecione um período de pelo menos 7 dias.','Select at least 7 days to list a fractional ownership period.','Selecciona un período de al menos 7 días para anunciar una fracción de multipropiedad.'));
  return false;
 }
 return true;
}

function resortModal(){
 const dialog=ownerDialog();if(!dialog.before())return;
 modal('Cadastrar resort','<form id="resortform"><label class="label">Nome do resort</label><input class="input" name="name" maxlength="120" required placeholder="Nome oficial do resort"><label class="label">Cidade</label><input class="input" name="city" maxlength="80" required placeholder="Digite para sugerir municípios"><label class="label">Estado</label><input class="input" name="state" maxlength="80" placeholder="UF ou nome do estado"><label class="label">País</label><input class="input" name="country" maxlength="80" value="Brasil" placeholder="Digite para sugerir países"><label class="label">Modelo de férias</label><select class="input" name="model"><option>Multipropriedade imobiliária</option><option>Time-sharing / direito de uso</option><option>Clube de férias / pontos</option><option>Outro / a verificar</option></select><label class="label">Situação do empreendimento</label><select class="input" name="operational_status"><option>Em operação</option><option>Em construção / lançamento</option><option>Previsto / projeto</option><option>Não verificado</option></select><label class="label">Site oficial (opcional)</label><input class="input" type="url" name="website_url" maxlength="1000" placeholder="https://..."><label class="label">Fonte para conferência (opcional)</label><input class="input" type="url" name="source_url" maxlength="1000" placeholder="https://..."><label class="label">Descrição (opcional)</label><textarea class="input" name="description" maxlength="700" rows="3"></textarea><label class="label" for="resortCoverFile">Foto de capa</label><input class="input" type="file" id="resortCoverFile" name="cover_file" accept="image/jpeg,image/png,image/webp"><small class="muted">JPG, PNG ou WEBP · até 8 MB. Também pode colar uma URL abaixo.</small><input class="input" type="url" name="cover_url" maxlength="1000" placeholder="https://..."><button class="btn blue block">Salvar resort</button></form>');wireLocationFields($('resortform'));
 const form=$('resortform');
 previewOfferPhoto(form,form.elements.cover_file);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!dialog.active(form))return;
  const f=new FormData(form),file=f.get('cover_file');
  try{
   const path=await uploadOfferPhoto('resorts',file,dialog.owner);
   if(!dialog.active(form)){await discardOfferPhoto(path,dialog.owner);return}
   const coverUrl=path?sb.storage.from('listing-images').getPublicUrl(path).data.publicUrl:f.get('cover_url').trim()||null;
   const values={name:f.get('name').trim(),city:f.get('city').trim(),state:f.get('state').trim()||null,country:f.get('country').trim()||'Brasil',description:f.get('description').trim()||null,cover_url:coverUrl,model:f.get('model'),operational_status:f.get('operational_status'),website_url:f.get('website_url').trim()||null,source_url:f.get('source_url').trim()||null,is_catalog:false};const r=await sb.from('resorts').insert(values).select('id,name,city,state,country,description,cover_url,model,operational_status,website_url,source_url,is_catalog,created_at').single();
   if(r.error){
    if(r.status>=400&&r.status<500)await discardOfferPhoto(path,dialog.owner);
    throw r.error;
   }
   if(!dialog.active(form))return;
   closeModal();toast('Resort cadastrado. Agora cadastre sua propriedade.');ownershipModal(r.data);
  }catch(error){if(dialog.active(form))err(error)}
 });
}

function ownershipModal(createdResort){
 const dialog=ownerDialog();if(!dialog.before())return;
 const choices=createdResort?[createdResort,...resorts.filter(r=>r.id!==createdResort.id)]:resorts;
 if(!choices.length){modal('Primeiro, cadastre o resort','<p class="muted">Não há resorts cadastrados no catálogo ainda. Adicione o empreendimento onde você possui a cota.</p><button class="btn blue block" data-addresort id="registerFirstResort">＋ Cadastrar resort</button>');return}
 modal('Cadastro express de cotista','<p class="muted">Você poderá completar os detalhes e documentos depois.</p><form id="ownershipform"><label class="label" for="ownershipResortSearch">1. Empreendimento</label><div class="resort-autocomplete"><input class="input" name="resort_search" id="ownershipResortSearch" type="text" autocomplete="off" placeholder="Digite o nome do resort" required aria-autocomplete="list" aria-controls="ownershipResortSuggestions"><input type="hidden" name="resort_id" id="ownershipResortId"><div id="ownershipResortSuggestions" class="resort-suggestions hidden" role="listbox"></div><small class="muted small" id="ownershipResortHint">Selecione um empreendimento do catálogo.</small></div><label class="label" for="ownershipType">Tipo de vínculo</label><select class="input" id="ownershipType" name="ownership_type"><option value="fractional">Fração de multipropriedade</option><option value="timeshare">Direito de uso (timeshare)</option><option value="other">Outro vínculo autorizado</option></select><label class="label">2. Cota / unidade</label><input class="input" name="unit_identifier" maxlength="100" required placeholder="Ex.: Cota 204 · Unidade 12"><div class="formgrid"><div><label class="label">3. Início do período</label><input class="input" type="date" name="start_date" required></div><div><label class="label">Fim do período</label><input class="input" type="date" name="end_date" required></div></div><div class="notice">O período será cadastrado como informação declarada por você. A validação documental e as regras específicas do resort continuam sujeitas à conferência. Nenhum vínculo será marcado como verificado automaticamente.</div><label class="row" style="align-items:flex-start;gap:10px;margin:12px 0"><input type="checkbox" name="ownership_declaration" required style="margin-top:4px"><span><b>Confirmo que as informações são verdadeiras</b><small class="muted">Declaro que tenho legitimidade ou autorização para cadastrar esta cota e este período. Entendo que o cadastro não substitui a validação documental nem as regras do empreendimento.</small></span></label><button class="btn blue block" id="ownershipExpressSubmit">Cadastrar cota e período →</button></form>');
 const form=$('ownershipform'),search=$('ownershipResortSearch'),hidden=$('ownershipResortId'),list=$('ownershipResortSuggestions'),hint=$('ownershipResortHint');
 const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const choose=r=>{hidden.value=r.id;search.value=r.name;list.classList.add('hidden');hint.textContent=[r.city,r.state].filter(Boolean).join(' · ')+(r.model?' · '+r.model:'');hint.classList.add('resort-selected-hint')};
 search.addEventListener('input',()=>{hidden.value='';hint.textContent='Selecione um empreendimento do catálogo.';hint.classList.remove('resort-selected-hint');const q=normalize(search.value);if(q.length<2){list.classList.add('hidden');list.innerHTML='';return}const matches=choices.filter(r=>(r===createdResort||r.is_catalog!==false)&&normalize(r.name+' '+r.city+' '+r.state).includes(q)).sort((a,b)=>Number(!normalize(a.name).includes(q))-Number(!normalize(b.name).includes(q))||normalize(a.name).indexOf(q)-normalize(b.name).indexOf(q)).slice(0,10);list.innerHTML=matches.length?matches.map(r=>'<button type="button" class="resort-suggestion" data-resort-choice="'+esc(r.id)+'"><b>'+esc(r.name)+'</b><small>'+esc([r.city,r.state].filter(Boolean).join(' · '))+'</small></button>').join(''):'<div class="resort-suggestion-empty">Nenhum empreendimento encontrado. Confira a grafia ou solicite o cadastro do resort.</div>';list.classList.remove('hidden')});
 if(createdResort)choose(createdResort);
 list.addEventListener('click',e=>{const b=e.target.closest('[data-resort-choice]');if(!b)return;e.preventDefault();const r=choices.find(x=>x.id===b.dataset.resortChoice);if(r)choose(r)});
 search.addEventListener('keydown',e=>{if(e.key==='Escape')list.classList.add('hidden');if(e.key==='Enter'&&!list.classList.contains('hidden')){const first=list.querySelector('[data-resort-choice]');if(first){e.preventDefault();const r=choices.find(x=>x.id===first.dataset.resortChoice);if(r)choose(r)}}});

 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!dialog.active(form))return;
  const f=new FormData(form),resortId=f.get('resort_id'),start=f.get('start_date'),end=f.get('end_date'),type=f.get('ownership_type');
  if(!resortId||!choices.some(r=>r.id===resortId&&(r===createdResort||r.is_catalog!==false))){toast('Selecione um empreendimento válido na lista.');search.focus();return}
  if(!checkPeriod(start,end))return;
  if(!['fractional','timeshare','other'].includes(type))return;
  if(f.get('ownership_declaration')!=='on'){toast('Confirme a declaração de legitimidade para continuar.');return}
  const unit=String(f.get('unit_identifier')||'').trim();
  if(!unit){toast('Informe sua cota ou unidade.');return}
  try{
   const created=await sb.from('ownerships').insert({owner_id:dialog.owner.id,resort_id:resortId,ownership_type:type,unit_identifier:unit,purchase_reference:null}).select('id').single();
   if(!dialog.owner.active())return;
   if(created.error)throw created.error;
   const ownershipId=created.data.id;
   const period=await sb.from('weeks').insert({ownership_id:ownershipId,start_date:start,end_date:end}).select('id').single();
   if(!dialog.owner.active())return;
   if(period.error){
    if(period.status>=400&&period.status<500){
     const cleanup=await sb.rpc('delete_ownership_draft',{p_ownership_id:ownershipId});
     if(cleanup.error)console.warn('Cadastro incompleto pendente de revisão.');
    }
    throw period.error;
   }
   if(!dialog.active(form))return;
   closeModal();toast('Cota e período cadastrados. A verificação do vínculo pode ser concluída depois.');await go('weeks');
  }catch(error){if(dialog.active(form))err(error)}
 });
}

function weekModal(ownershipId){
 const dialog=ownerDialog();if(!ownershipId||!dialog.before())return;
 modal('Cadastrar semana','<form id="weekform"><input type="hidden" name="ownership_id" value="'+ownershipId+'"><label class="label">Data inicial</label><input class="input" type="date" name="start_date" required><label class="label">Data final</label><input class="input" type="date" name="end_date" required><button class="btn blue block">Salvar semana</button></form>');
 const form=$('weekform');
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!dialog.active(form))return;
  const f=new FormData(form),start=f.get('start_date'),end=f.get('end_date');
  if(!checkPeriod(start,end,ownershipId))return;
  try{
   const r=await sb.from('weeks').insert({ownership_id:ownershipId,start_date:start,end_date:end});
   if(!dialog.active(form))return;
   if(r.error)throw r.error;
   closeModal();toast('Semana cadastrada.');await go('weeks');
  }catch(error){if(dialog.active(form))err(error)}
 });
}

function publishModal(weekId){
 const dialog=ownerDialog();if(!weekId||!dialog.before())return;
 modal('Publicar semana','<form id="publishform"><input type="hidden" name="week_id" value="'+weekId+'"><label class="label">Tipo de oferta</label><select class="input" name="listing_type"><option value="rental">Aluguel</option><option value="exchange">Troca</option></select><div class="notice">Na modalidade troca, as regras dependem do contrato, da administradora e do programa de intercâmbio do empreendimento. Antes de publicar ou aceitar uma proposta, confirme prazos, taxas, períodos bloqueados, pontuação e elegibilidade. O SwapStay não presume que toda cota seja intercambiável.</div><section class="exchange-match-preferences"><b>✦ Preferências para encontrar trocas recíprocas</b><small>Informe os destinos que deseja receber em troca. O motor compara suas preferências com as do outro cotista.</small><label class="label">Destinos desejados (cidade ou estado)</label><input class="input" name="desired_regions" maxlength="500" placeholder="Ex.: Gramado, RS, Caldas Novas, GO"><label class="label">Flexibilidade das datas</label><select class="input" name="date_flexibility_days"><option value="0">Datas exatas</option><option value="3">Até 3 dias</option><option value="7" selected>Até 7 dias</option><option value="14">Até 14 dias</option><option value="30">Até 30 dias</option></select><small>Para um match bilateral, o outro cotista também precisa desejar o destino da sua semana.</small></section><label class="label">Título da oferta</label><input class="input" name="title" minlength="3" maxlength="120" required placeholder="Ex.: Semana de férias no resort"><label class="label">Descrição</label><textarea class="input" name="description" maxlength="1500" rows="3"></textarea><label class="label" for="offerPhotoFile">Foto da oferta</label><input class="input" type="file" id="offerPhotoFile" name="listing_image" accept="image/jpeg,image/png,image/webp"><small class="muted">JPG, PNG ou WEBP · até 8 MB. A foto aparecerá no cartão da oferta.</small><label class="label">Preço total (R$) — apenas para aluguel</label><input class="input" type="number" name="price" min="0" step="0.01" value="0"><button class="btn blue block">Publicar oferta</button></form>');
 const form=$('publishform'),typeInput=form.elements.listing_type;
 previewOfferPhoto(form,form.elements.listing_image);
 const sync=()=>{
  const exchange=typeInput.value==='exchange';
  form.querySelector('.exchange-match-preferences').hidden=!exchange;
  form.querySelector('.notice').hidden=!exchange;
  const price=form.elements.price;
  price.disabled=exchange;price.hidden=exchange;price.previousElementSibling.hidden=exchange;
 };
 typeInput.addEventListener('change',sync);sync();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!dialog.active(form))return;
  const w=weeks.find(x=>x.id===weekId);
  if(!validOfferPeriod(w))return;
  const f=new FormData(form),type=f.get('listing_type'),price=Number(f.get('price')||0),title=f.get('title').trim();
  if(!['rental','exchange'].includes(type))return;
  if(title.length<3){toast('O título da oferta precisa ter pelo menos 3 caracteres.');return}
  if(type==='rental'&&(!Number.isFinite(price)||price<0)){toast('Informe um preço válido.');return}
  const desiredRegions=type==='exchange'?String(f.get('desired_regions')||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,20):[];
  const flexibility=type==='exchange'?Number(f.get('date_flexibility_days')||7):7;
  try{
   const path=await uploadOfferPhoto('listings',f.get('listing_image'),dialog.owner);
   if(!dialog.active(form)){await discardOfferPhoto(path,dialog.owner);return}
   const imageUrl=path?sb.storage.from('listing-images').getPublicUrl(path).data.publicUrl:null;
   const r=await sb.rpc('create_listing',{p_week_id:weekId,p_listing_type:type,p_title:title,p_description:f.get('description').trim()||null,
    p_price:type==='rental'?price:null,p_image_urls:imageUrl?[imageUrl]:[],p_desired_regions:desiredRegions,p_date_flexibility_days:flexibility});
   if(r.error){
    if(r.status>=400&&r.status<500)await discardOfferPhoto(path,dialog.owner);
    throw r.error;
   }
   if(!dialog.active(form))return;
   closeModal();
   const current=decisionContext();
   try{await refreshMarket()}catch{
    if(current())toast('Oferta publicada. Atualize a página para conferir o catálogo.');
    return;
   }
   if(!current())return;
   toast(imageUrl?'Oferta publicada com foto.':'Oferta publicada.');await go('explore');
  }catch(error){if(dialog.active(form))err(error)}
 });
}

function renderPostPreview(){
 const box=$('postPreview');if(!box)return;
 (box._previewUrls||[]).forEach(url=>URL.revokeObjectURL(url));
 box._previewUrls=[];
 if(!selectedPostFiles.length){box._activePreviewIndex=0;box.innerHTML='<div class="post-preview-empty">Sua prévia aparecerá aqui quando adicionar uma foto ou vídeo.</div>';return}
 const active=Math.min(Math.max(0,Number(box._activePreviewIndex)||0),selectedPostFiles.length-1);
 box._activePreviewIndex=active;
 const urls=selectedPostFiles.map(file=>{const url=URL.createObjectURL(file);box._previewUrls.push(url);return url});
 const mediaMarkup=(index)=>{const file=selectedPostFiles[index],url=urls[index];return file.type.startsWith('video/')?'<video class="post-preview-main-media" src="'+url+'" controls playsinline preload="metadata"></video>':'<img class="post-preview-main-media" src="'+url+'" alt="Prévia da publicação '+(index+1)+'">'};
 box.innerHTML='<div class="post-preview-stage">'+mediaMarkup(active)+'<span class="post-preview-counter">'+(active+1)+' / '+selectedPostFiles.length+'</span></div><div class="post-preview-strip">'+selectedPostFiles.map((file,index)=>'<button type="button" class="post-preview-thumb '+(index===active?'active':'')+'" data-preview-index="'+index+'" aria-label="Ver mídia '+(index+1)+'">'+(file.type.startsWith('video/')?'<video src="'+urls[index]+'" muted playsinline preload="metadata"></video>':'<img src="'+urls[index]+'" alt="">')+'<span>'+(index+1)+'</span><i data-removefile="'+index+'" role="button" tabindex="0" aria-label="Remover mídia">×</i></button>').join('')+'</div>';
 box.querySelectorAll('[data-preview-index]').forEach(btn=>btn.onclick=()=>{const index=Number(btn.dataset.previewIndex);box._activePreviewIndex=index;const stage=box.querySelector('.post-preview-stage');stage.innerHTML=mediaMarkup(index)+'<span class="post-preview-counter">'+(index+1)+' / '+selectedPostFiles.length+'</span>';box.querySelectorAll('.post-preview-thumb').forEach((el,n)=>el.classList.toggle('active',n===index))});
 box.querySelectorAll('[data-removefile]').forEach(btn=>{const remove=e=>{e.preventDefault();e.stopPropagation();const index=Number(btn.dataset.removefile);selectedPostFiles.splice(index,1);if(index<box._activePreviewIndex)box._activePreviewIndex--;else if(index===box._activePreviewIndex)box._activePreviewIndex=Math.min(index,selectedPostFiles.length-1);renderPostPreview()};btn.onclick=remove;btn.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){remove(e)}}});
}
function postMediaMarkup(p){const media=p.media||[];if(!media.length)return '';const first=media[0];const visual=first.media_type==='video'?'<video class="post-media" src="'+esc(first.media_url)+'" controls playsinline preload="metadata"></video>':'<img class="post-media" loading="lazy" decoding="async" src="'+esc(first.media_url)+'" alt="Mídia da publicação">';return '<div class="post-carousel" data-post-carousel="'+p.id+'" data-index="0">'+visual+(media.length>1?'<button class="carousel-arrow prev" data-media-nav="prev" data-post="'+p.id+'" aria-label="Mídia anterior">‹</button><button class="carousel-arrow next" data-media-nav="next" data-post="'+p.id+'" aria-label="Próxima mídia">›</button><span class="carousel-count">1 / '+media.length+'</span><div class="carousel-dots">'+media.map((m,i)=>'<i class="'+(i===0?'active':'')+'"></i>').join('')+'</div>':'')+'</div>'}

function ensureClubsLeaflet(){
 if(window.L)return Promise.resolve(window.L);
 if(clubsLeafletPromise)return clubsLeafletPromise;
 clubsLeafletPromise=new Promise((resolve,reject)=>{
  if(!document.getElementById('swapstay-leaflet-css')){const link=document.createElement('link');link.id='swapstay-leaflet-css';link.rel='stylesheet';link.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(link)}
  const script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.async=true;
  script.onload=()=>window.L?resolve(window.L):reject(new Error('Leaflet indisponível'));
  script.onerror=()=>reject(new Error('Não foi possível carregar o mapa agora.'));
  document.head.appendChild(script);
 });
 return clubsLeafletPromise;
}

async function renderClubsWorldMap(){
 const mapNode=$('clubs-world-map'),status=$('clubs-map-status'),list=$('clubs-map-list');
 if(!mapNode||!status||!list)return;
 const paintList=rows=>{list.innerHTML=rows.slice(0,18).map(p=>'<button type="button" data-map-destination="'+esc(p.city)+'">'+esc(p.city)+(p.state?' · '+esc(p.state):'')+'</button>').join('')};
 try{
  status.textContent='Carregando destinos com localização verificada…';
  let result=await sb.rpc('swapstay_public_destination_map');
  if(result.error)throw result.error;
  const grouped=new Map();
  (result.data||[]).forEach(r=>{
   const key=[r.city,r.state||'',r.country||''].join('|');
   const old=grouped.get(key)||{city:r.city,state:r.state,country:r.country,latitude:Number(r.latitude),longitude:Number(r.longitude),resorts:[],active:0,posts:0};
   old.resorts.push(r.resort_name);old.active+=Number(r.active_listing_count||0);old.posts+=Number(r.public_post_count||0);grouped.set(key,old);
  });
  const places=[...grouped.values()].filter(p=>Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
  paintList(places);
  if(!places.length){mapNode.hidden=true;status.textContent='O mapa está sendo preparado. Enquanto isso, explore os destinos pelo radar abaixo.';return}
  mapNode.hidden=false;
  status.textContent=places.length+' destinos com localização geográfica de cidade confirmada. Pins indicam centro do município, não a entrada exata do resort. Geocodificação: Open-Meteo/GeoNames · mapa: OpenStreetMap.';
  const L=await ensureClubsLeaflet();
  if(clubsMapInstance){clubsMapInstance.remove();clubsMapInstance=null}
  clubsMapInstance=L.map(mapNode,{scrollWheelZoom:false,worldCopyJump:true}).setView([18,-20],2);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap contributors'}).addTo(clubsMapInstance);
  places.forEach(p=>{
   const title=p.city+(p.state?', '+p.state:'');
   const popup='<div class="clubs-map-popup"><b>'+esc(title)+'</b><small>'+esc(p.country)+' · '+p.resorts.length+' empreendimento(s) no catálogo · '+p.active+' oferta(s) ativa(s) · '+p.posts+' publicação(ões) públicas</small><button type="button" data-map-destination="'+esc(p.city)+'">Explorar destino</button></div>';
   L.circleMarker([p.latitude,p.longitude],{radius:7+Math.min(5,p.active*2),color:p.active?'#16875a':'#5067c8',weight:2,fillColor:p.active?'#58d59a':'#8292ed',fillOpacity:.88}).addTo(clubsMapInstance).bindPopup(popup);
  });
  if(places.length===1)clubsMapInstance.setView([places[0].latitude,places[0].longitude],8);
  else clubsMapInstance.fitBounds(places.map(p=>[p.latitude,p.longitude]),{padding:[24,24],maxZoom:5});
  setTimeout(()=>clubsMapInstance?.invalidateSize(),120);
 }catch(error){console.warn('Radar geográfico indisponível:',error);mapNode.hidden=true;status.textContent='O mapa não carregou nesta tentativa. O radar em lista continua disponível.'}
}

function clubRoomLabels(root,club){
 root.setAttribute('data-no-translate','');
 root.querySelectorAll('.ss-club-room-header h2,.ss-club-room-header p,.ss-club-room-post p,.ss-club-room-author,.ss-club-room-post>small,.ss-club-room-highlight,.ss-club-room-golden-card p,.ss-club-room-golden-card h3,.ss-club-room-about p,.clubs-card-tag').forEach(el=>el.setAttribute('data-original',''));
 panelLabels(root,[
  ['SWAPSTAY CLUB · ESPAÇO DA COMUNIDADE','SWAPSTAY CLUB · COMMUNITY SPACE','SWAPSTAY CLUB · ESPACIO DE LA COMUNIDAD'],
  ['viajantes','travelers','viajeros'],['histórias','stories','historias'],['oportunidades','offers','ofertas'],
  ['↻ Atualizar','↻ Refresh','↻ Actualizar'],
  ['Mural','Board','Muro'],['Desafios','Challenges','Retos'],['Viajantes','Travelers','Viajeros'],
  ['Destaques','Highlights','Destacados'],['Oportunidades','Offers','Ofertas'],['Sobre','About','Acerca de'],
  ['Compartilhe algo com esta turma','Share something with this group','Comparte algo con este grupo'],
  ['Publicar no Club ↗','Post to Club ↗','Publicar en el Club ↗'],
  ['Conheça o espaço. Para publicar, curtir e comentar, entre no Club pelo cartão de descoberta.','Explore the room. Join from the Club card to post, like and comment.','Explora la sala. Únete desde la tarjeta del Club para publicar, indicar que te gusta y comentar.'],
  ['Sua publicação','Your post','Tu publicación'],
  ['Entre no Club para salvar e avaliar dicas','Join the Club to save and rate tips','Únete al Club para guardar y valorar consejos'],
  ['O primeiro capítulo ainda será escrito.','Be the first to post.','Sé la primera persona en publicar.'],
  ['Compartilhe uma dica, uma foto ou uma história que ajude outros viajantes.','Share a tip, photo or story to help other travelers.','Comparte un consejo, una foto o una historia para ayudar a otros viajeros.'],
  ['Pequenas missões, grandes histórias','Small challenges, big stories','Pequeños retos, grandes historias'],
  ['Participe dos desafios e ajude a comunidade a descobrir novos caminhos.','Take part in challenges and help others discover new places.','Participa en los retos y ayuda a descubrir nuevos lugares.'],
  ['Concluído hoje','Completed today','Completado hoy'],['Responder no mural ↗','Reply on the board ↗','Responder en el muro ↗'],
  ['Entre no Club para participar','Join the Club to participate','Únete al Club para participar'],
  ['Reconhecimento por utilidade','Helpful contributions','Aportes útiles'],
  ['Salvamentos valem 5 pontos, marcações úteis 3 e curtidas 1. Interações próprias não contam.','Saves earn 5 points, helpful votes 3 and likes 1. Your own interactions do not count.','Cada guardado vale 5 puntos, cada voto útil 3 y cada me gusta 1. Tus propias interacciones no cuentan.'],
  ['SEU PROGRESSO NESTE CLUB','YOUR PROGRESS IN THIS CLUB','TU PROGRESO EN ESTE CLUB'],
  ['✦ DICA DE OURO DA SEMANA','✦ TIP OF THE WEEK','✦ CONSEJO DE LA SEMANA'],
  ['Quem faz parte desta turma','Club members','Miembros del Club'],
  ['Carregue a lista de viajantes ao abrir esta aba.','Open this tab to load travelers.','Abre esta pestaña para ver a los viajeros.'],
  ['Oportunidades do Club','Club offers','Ofertas del Club'],
  ['✦ NOSSO PROPÓSITO','✦ OUR PURPOSE','✦ NUESTRO PROPÓSITO'],
  ['Viajar fica melhor quando a gente compartilha.','Travel is better together.','Viajar es mejor en compañía.'],
  ['Temas deste Club','Club topics','Temas del Club'],
  ['Temas em atualização.','Topics are being updated.','Estamos actualizando los temas.'],
  ['Boas conversas começam com curiosidade, respeito e experiências reais.','Good conversations start with curiosity, respect and real experiences.','Las buenas conversaciones empiezan con curiosidad, respeto y experiencias reales.']
 ],()=>{
  root.querySelector('[role=dialog]').setAttribute('aria-label',resetText('Ambiente do Club ','Club room ','Sala del Club ')+club.name);
  root.querySelector('[data-room-close]').setAttribute('aria-label',resetText('Fechar','Close','Cerrar'));
  root.querySelector('nav').setAttribute('aria-label',resetText('Seções do Club','Club sections','Secciones del Club'));
  const composer=root.querySelector('textarea');
  if(composer)composer.placeholder=resetText('Uma dica, uma história, uma experiência…','A tip, a story, an experience…','Un consejo, una historia, una experiencia…');
  root.querySelectorAll('[data-room-comment]').forEach(form=>{
   const label=resetText('Escreva um comentário','Write a comment','Escribe un comentario');
   form.elements.content.setAttribute('aria-label',label);form.elements.content.placeholder=label+'…';
   form.querySelector('button').setAttribute('aria-label',resetText('Enviar comentário','Post comment','Publicar comentario'));
  });
 });
}
let clubRoomSequence=0,clubRoomOpener=null;
function closeClubRoom(restoreFocus=true){
 clubRoomSequence++;
 const root=$('ssClubRoom'),opener=clubRoomOpener;
 clubRoomOpener=null;
 if(root){
  root.remove();document.body.style.overflow=clubRoomBodyOverflow;
  if(restoreFocus&&opener?.isConnected)opener.focus({preventScroll:true});
 }
 if(clubRoomChannel){sb.removeChannel(clubRoomChannel);clubRoomChannel=null}
}

async function openClubRoom(clubId,tab='feed',clubMeta={}){
 const previous=$('ssClubRoom'),scrollTop=previous?.querySelector('.ss-club-room-scroll')?.scrollTop||0;
 const opener=clubRoomOpener||document.activeElement;
 closeClubRoom(false);
 clubRoomOpener=opener;
 const sequence=clubRoomSequence,account=user?.id,session=socialSession,route=navigationVersion;
 const current=()=>sequence===clubRoomSequence&&account===user?.id&&session===socialSession&&route===navigationVersion&&!window.__ssSignedOut;
 if(!current())return;
 const club={id:clubId,name:clubMeta.name||'Club SwapStay',description:clubMeta.description||'',emoji:clubMeta.emoji||'✈',accent:clubMeta.accent||''},members=[],offers=[];
 let roomPostRows=(posts||[]).filter(p=>p.club_id===clubId&&p.visibility==='public').slice(0,40);
 try{const fresh=await sb.from('posts').select('id,author_id,club_id,content,media_url,location,hashtags,created_at,profiles!posts_author_id_fkey(full_name,username,avatar_url)').eq('club_id',clubId).eq('visibility','public').order('created_at',{ascending:false}).limit(40);if(!fresh.error)roomPostRows=fresh.data||[];else console.warn('Mural do Club usando conteúdo em cache:',fresh.error)}catch(error){console.warn('Mural do Club usando conteúdo em cache:',error)}
 if(!current())return;
 const ids=roomPostRows.map(p=>p.id);let likes=[],comments=[];
 if(ids.length){const settled=await Promise.allSettled([sb.from('post_likes').select('post_id,user_id').in('post_id',ids),sb.from('comments').select('id,post_id,author_id,content,created_at,profiles!comments_author_id_fkey(full_name,username,avatar_url)').in('post_id',ids).order('created_at')]);const likeResult=settled[0].status==='fulfilled'?settled[0].value:null,commentResult=settled[1].status==='fulfilled'?settled[1].value:null;if(likeResult&&!likeResult.error)likes=likeResult.data||[];else console.warn('Curtidas do Club indisponíveis:',likeResult?.error||settled[0].reason);if(commentResult&&!commentResult.error)comments=commentResult.data||[];else console.warn('Comentários do Club indisponíveis:',commentResult?.error||settled[1].reason)}
 if(!current())return;
 const isMember=!!user&&clubMeta.isMember===true;
 let memberCount=0,clubCategoryTags=[];
 try{
  const [statsResult,categoryLinksResult]=await Promise.all([
   sb.rpc('get_swapstay_club_stats'),
   sb.from('swapstay_club_category_map').select('category_id,is_primary').eq('club_id',clubId)
  ]);
 if(!current())return;
  if(!statsResult.error){const stat=(statsResult.data||[]).find(row=>row.club_id===clubId);memberCount=Number(stat?.member_count)||0}
  if(!categoryLinksResult.error){
   const categoryIds=(categoryLinksResult.data||[]).map(row=>row.category_id);
   if(categoryIds.length){const categoryResult=await sb.from('swapstay_club_categories').select('id,name,icon,sort_order').in('id',categoryIds).eq('is_active',true).order('sort_order');if(!categoryResult.error)clubCategoryTags=categoryResult.data||[]}
  }
 }catch(error){console.warn('Metadados da sala do Club indisponíveis:',error)}
 if(!current())return;
 if(isMember){try{const refreshed=await sb.rpc('swapstay_refresh_club_weekly_highlight',{p_club_id:clubId});if(refreshed.error)console.warn('Dica de Ouro ainda não atualizada:',refreshed.error)}catch(error){console.warn('Dica de Ouro indisponível:',error)}}
 if(!current())return;
 let meritRows=[];try{const merit=await sb.rpc('swapstay_club_merit',{p_club_id:clubId});if(!merit.error)meritRows=merit.data||[];else console.warn('Reputação do Club indisponível:',merit.error)}catch(error){console.warn('Reputação do Club indisponível:',error)}
 if(!current())return;
 const meritByPost=new Map(meritRows.map(x=>[x.post_id,x]));
 const roomPosts=roomPostRows.map(p=>{const cached=(posts||[]).find(x=>x.id===p.id);const postLikes=likes.filter(x=>x.post_id===p.id);return {...p,liked:!!user&&postLikes.some(x=>x.user_id===user.id),likes:postLikes.length,comments:comments.filter(x=>x.post_id===p.id),media:p.media_url?[{media_url:p.media_url,media_type:'image',position:0}]:cached?.media||[],merit:meritByPost.get(p.id)||{helpful_count:0,save_count:0,like_count:postLikes.length,merit_score:0,my_helpful:false,my_saved:false,author_points:0,author_badge:null,is_golden_tip:false}}});
 const savedLabel=saved=>saved?resetText('★ Salva','★ Saved','★ Guardada'):resetText('☆ Salvar','☆ Save','☆ Guardar');
 const useful=()=>resetText('✦ Foi útil','✦ Helpful','✦ Útil');
 const likesLabel=()=>resetText(' curtidas',' likes',' me gusta');
 const commentsLabel=()=>resetText(' comentários',' comments',' comentarios');
 const postsHtml=roomPosts.map(p=>{
  const src=p.media_url,liked=!!p.liked,likeCount=Number(p.likes||p.likes_count||p.like_count||0),commentCount=Number(p.comments?.length||p.comments_count||p.comment_count||0),m=p.merit||{};
  const badge=m.author_badge?'<small class="ss-club-room-badge" title="Reconhecimento por contribuição útil; não é certificação.">'+esc(m.author_badge)+'</small>':'';
  const canContribute=isMember&&user&&p.author_id!==user.id;
  const contribution=canContribute?'<button type="button" data-room-save="'+p.id+'" data-saved="'+(m.my_saved?'true':'false')+'" aria-pressed="'+(m.my_saved?'true':'false')+'">'+savedLabel(m.my_saved)+' · '+Number(m.save_count||0)+'</button><button type="button" data-room-helpful="'+p.id+'" data-helpful="'+(m.my_helpful?'true':'false')+'" aria-pressed="'+(m.my_helpful?'true':'false')+'">'+useful()+' · '+Number(m.helpful_count||0)+'</button>':(isMember&&user&&p.author_id===user.id?'<span class="ss-club-room-own-note">Sua publicação</span>':'<span class="ss-club-room-own-note">Entre no Club para salvar e avaliar dicas</span>');
  return '<article class="ss-club-room-post" data-room-post="'+p.id+'">'+(m.is_golden_tip?'<div class="ss-club-room-golden-label">✦ DICA DE OURO DA SEMANA</div>':'')+'<div class="ss-club-room-author">'+(p.profiles?.avatar_url?'<img src="'+esc(p.profiles.avatar_url)+'" alt="">':'<span>'+esc((p.profiles?.full_name||'V')[0])+'</span>')+'<div><b>'+esc(p.profiles?.full_name||'Viajante')+'</b>'+badge+'<small>@'+esc(p.profiles?.username||'viajante')+' · '+new Date(p.created_at).toLocaleDateString('pt-BR')+'</small></div></div><p>'+esc(p.content||'')+'</p>'+(p.location?'<small>⌖ '+esc(p.location)+'</small>':'')+(src?'<div class="ss-club-room-post-media"><img loading="lazy" decoding="async" src="'+esc(src)+'" alt="Publicação"></div>':'')+'<div class="ss-club-room-post-actions"><button type="button" data-room-like="'+p.id+'" data-liked="'+liked+'" aria-pressed="'+liked+'">'+(liked?'♥ ':'♡ ')+likeCount+likesLabel()+'</button>'+contribution+'<span data-room-comment-count="'+p.id+'">◯ '+commentCount+commentsLabel()+'</span></div><div class="ss-club-room-comments" data-room-comments="'+p.id+'">'+(p.comments||[]).slice(0,8).map(c=>'<p class="ss-club-room-comment">'+esc(c.content||'')+'</p>').join('')+'</div>'+(isMember?'<form class="ss-club-room-comment-form" data-room-comment="'+p.id+'"><input name="content" maxlength="500" required placeholder="Escreva um comentário…"><button>↗</button></form>':'')+'</article>'
 }).join('')||'<div class="ss-club-room-empty"><b>O primeiro capítulo ainda será escrito.</b><p>Compartilhe uma dica, uma foto ou uma história que ajude outros viajantes.</p></div>';
 const peopleHtml='<p class="muted">Carregue a lista de viajantes ao abrir esta aba.</p>';
 const offersHtml=offers.map(o=>'<button class="ss-club-room-offer" data-listing="'+esc(o.listing_id)+'">'+offerPhoto(o,true)+'<span><b>'+esc(o.title||o.resort_name||'Oportunidade')+'</b><small>'+esc([o.resort_name,o.city,o.state].filter(Boolean).join(' · ')||o.location||'Ver detalhes')+'</small></span></button>').join('')||'<p class="muted">'+resetText('Ainda não há oportunidades compatíveis. Elas aparecerão aqui quando houver semanas publicadas.','Matching offers will appear here when weeks are listed.','Las ofertas aparecerán aquí cuando se publiquen semanas.')+'</p>';
 const challengePrompts=[
  resetText('Compartilhe uma dica que só quem já visitou este destino conhece.','Share a tip only a past visitor would know.','Comparte un consejo que solo conoce quien ya visitó este destino.'),
  resetText('Qual experiência deste destino você colocaria no topo da lista?','What would be first on your list here?','¿Qué experiencia pondrías en primer lugar?'),
  resetText('Monte um mini roteiro de 3 dias para alguém que vai pela primeira vez.','Plan a three-day trip for a first-time visitor.','Prepara un itinerario de tres días para una primera visita.')
 ];
 const badgeAuthors=new Map();roomPosts.forEach(p=>{const badge=p.merit?.author_badge;if(!badge||!p.author_id)return;const old=badgeAuthors.get(p.author_id);if(!old||Number(p.merit.author_points||0)>old.points)badgeAuthors.set(p.author_id,{name:p.profiles?.full_name||'Viajante',username:p.profiles?.username||'viajante',avatar:p.profiles?.avatar_url||'',badge,points:Number(p.merit.author_points||0)})});
 const highlightsHtml=[...badgeAuthors.values()].sort((a,b)=>b.points-a.points).slice(0,8).map(p=>'<div class="ss-club-room-highlight">'+(p.avatar?'<img src="'+esc(p.avatar)+'" alt="">':'<span class="ss-club-room-rank-avatar">'+esc(p.name[0])+'</span>')+'<span><b>'+esc(p.name)+'</b><small>@'+esc(p.username)+' · '+esc(p.badge)+' · '+p.points+' pontos de utilidade</small></span><em>✦ Reconhecido</em></div>').join('')||'<p class="muted">Os reconhecimentos aparecem quando as contribuições recebem salvamentos e marcações úteis de outros viajantes. Curtidas sozinhas não concedem badges.</p>';
 const myPosts=roomPosts.filter(p=>user&&p.author_id===user.id),myMerit=myPosts.reduce((best,p)=>Number(p.merit?.author_points||0)>Number(best?.author_points||0)?p.merit:best,null),myPoints=Number(myMerit?.author_points||0),myBadge=myMerit?.author_badge||'',nextLevel=myPoints<10?10:myPoints<75?75:myPoints<250?250:null;
 const myProgressHtml=user?'<div class="ss-club-room-progress"><span>SEU PROGRESSO NESTE CLUB</span><b>'+(myBadge?esc(myBadge):myPoints+' pontos de utilidade')+'</b><small>'+(nextLevel?'Faltam '+Math.max(0,nextLevel-myPoints)+' pontos para o próximo reconhecimento.':'Você alcançou o nível máximo atual deste Club.')+'</small></div>':'';
 const goldenPost=roomPosts.find(p=>p.merit?.is_golden_tip);
 const goldenTipHtml=goldenPost?'<article class="ss-club-room-golden-card"><span>✦ DICA DE OURO DA SEMANA</span><h3>'+esc(goldenPost.profiles?.full_name||'Viajante')+' compartilhou:</h3><p>'+esc(goldenPost.content||'')+'</p><small>'+Number(goldenPost.merit.save_count||0)+' salvamentos · '+Number(goldenPost.merit.helpful_count||0)+' marcações úteis</small><button type="button" data-room-golden="'+goldenPost.id+'">Ver no mural ↗</button></article>':'<div class="ss-club-room-golden-empty"><b>A Dica de Ouro desta semana ainda está em aberto.</b><p>O destaque exige pelo menos três salvamentos de viajantes diferentes. Sem esse critério, não há vencedor.</p></div>';
 const nowForChallenge=new Date(),roomChallengeDate=[nowForChallenge.getFullYear(),String(nowForChallenge.getMonth()+1).padStart(2,'0'),String(nowForChallenge.getDate()).padStart(2,'0')].join('-');
 let roomChallengeDone=false,activeRoomChallenge=null;
 if(user)try{const completion=await sb.from('swapstay_daily_challenge_completions').select('challenge_key').eq('user_id',user.id).eq('challenge_date',roomChallengeDate).maybeSingle();if(!current())return;if(!completion.error)roomChallengeDone=!!completion.data;else console.warn('Status do desafio do Club indisponível:',completion.error)}catch{if(current())console.warn('Status do desafio indisponível.')}
 if(!current())return;
 const challengeHtml=challengePrompts.map((p,i)=>'<article class="ss-club-room-challenge"><span>'+resetText('DESAFIO ','CHALLENGE ','RETO ')+(i+1)+' · V1</span><b>'+esc(p)+'</b><button type="button" data-room-challenge="'+i+'" '+(isMember&&!roomChallengeDone?'':'disabled')+'>'+(roomChallengeDone?'Concluído hoje':isMember?'Responder no mural ↗':'Entre no Club para participar')+'</button></article>').join('');
 const root=document.createElement('div');root.id='ssClubRoom';root.className='ss-club-room-backdrop';root.style.gridTemplateColumns='minmax(0,1fr)';root.style.overflowWrap='anywhere';
 root.innerHTML='<section class="ss-club-room" role="dialog" aria-modal="true" aria-label="Ambiente do Club '+esc(club.name)+'"><header class="ss-club-room-header"><div><small>SWAPSTAY CLUB · ESPAÇO DA COMUNIDADE</small><h2>'+esc(club.emoji||'✈')+' '+esc(club.name)+'</h2><p>'+esc(club.description||'')+'</p></div><button data-room-close aria-label="Fechar">×</button></header><div class="ss-club-room-stats"><span><b>'+memberCount+'</b> viajantes</span><span><b>'+roomPosts.length+'</b> histórias</span><span><b>—</b> oportunidades</span><button data-room-refresh>↻ Atualizar</button></div><nav class="ss-club-room-tabs">'+[['feed','Mural'],['challenges','Desafios'],['members','Viajantes'],['highlights','Destaques'],['offers','Oportunidades'],['about','Sobre']].map(([k,v])=>'<button data-room-tab="'+k+'" aria-pressed="'+(tab===k)+'" class="'+(tab===k?'active':'')+'">'+v+'</button>').join('')+'</nav><div class="ss-club-room-scroll"><section data-room-panel="feed" '+(tab==='feed'?'':'hidden')+'>'+(isMember?'<form id="ssClubRoomPostForm" class="ss-club-room-composer"><label for="ssClubRoomText">Compartilhe algo com esta turma</label><textarea id="ssClubRoomText" name="content" maxlength="1500" rows="3" required placeholder="Uma dica, uma história, uma experiência…"></textarea><button type="submit">Publicar no Club ↗</button></form>':'<div class="ss-club-room-join-note">Conheça o espaço. Para publicar, curtir e comentar, entre no Club pelo cartão de descoberta.</div>')+'<div class="ss-club-room-feed">'+postsHtml+'</div></section><section data-room-panel="challenges" '+(tab==='challenges'?'':'hidden')+'><div class="ss-club-room-panel-heading"><b>Pequenas missões, grandes histórias</b><small>Participe dos desafios e ajude a comunidade a descobrir novos caminhos.</small></div><div class="ss-club-room-challenges">'+challengeHtml+'</div></section><section data-room-panel="highlights" '+(tab==='highlights'?'':'hidden')+'><div class="ss-club-room-panel-heading"><b>Reconhecimento por utilidade</b><small>Salvamentos valem 5 pontos, marcações úteis 3 e curtidas 1. Interações próprias não contam.</small></div>'+goldenTipHtml+myProgressHtml+'<div class="ss-club-room-highlights">'+highlightsHtml+'</div></section><section data-room-panel="members" '+(tab==='members'?'':'hidden')+'><h3>Quem faz parte desta turma</h3><div class="ss-club-room-members">'+peopleHtml+'</div></section><section data-room-panel="offers" '+(tab==='offers'?'':'hidden')+'><h3>'+resetText('Oportunidades do Club','Club offers','Ofertas del Club')+'</h3><div class="ss-club-room-offers">'+offersHtml+'</div></section><section data-room-panel="about" '+(tab==='about'?'':'hidden')+'><div class="ss-club-room-about"><span>✦ NOSSO PROPÓSITO</span><h3>Viajar fica melhor quando a gente compartilha.</h3><p>'+esc(club.description||'Um espaço para trocar dicas, experiências e inspirações.')+'</p><div class="ss-club-room-about-tags"><b>Temas deste Club</b><div style="display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 16px">'+(clubCategoryTags.map(category=>'<span class="clubs-card-tag">'+esc(category.icon||'✦')+' '+esc(category.name)+'</span>').join('')||'<span class="muted">Temas em atualização.</span>')+'</div></div><b>Boas conversas começam com curiosidade, respeito e experiências reais.</b><p>Inspire alguém: conte sua melhor dica de viagem, seu resort favorito ou um destino que ainda sonha conhecer.</p></div></section></div></section>';
 const loadClubRoomMembers=async()=>{const panel=root.querySelector('[data-room-panel="members"]'),list=panel?.querySelector('.ss-club-room-members');if(!list||list.dataset.loaded==='true'||list.dataset.loading==='true')return;list.dataset.loading='true';list.innerHTML='<p class="muted">'+resetText('Carregando viajantes…','Loading travelers…','Cargando viajeros…')+'</p>';try{const result=await sb.rpc('swapstay_public_club_room_members',{p_club_id:clubId});if(!current())return;if(result.error)throw result.error;const people=result.data||[];list.dataset.loaded='true';list.innerHTML=people.map(p=>'<div class="ss-club-room-member">'+(p.avatar_url?'<img loading="lazy" src="'+esc(p.avatar_url)+'" alt="">':'<span>'+esc((p.full_name||'V')[0])+'</span>')+'<div><b>'+esc(p.full_name||'Viajante')+(p.has_verified_badge?' ✓':'')+'</b><small>@'+esc(p.username||'viajante')+(p.city?' · '+esc(p.city):'')+'</small></div></div>').join('')||'<p class="muted">'+resetText('Os primeiros viajantes estão chegando.','The first travelers are on their way.','Los primeros viajeros están por llegar.')+'</p>';const stat=root.querySelector('.ss-club-room-stats span:first-child b');if(stat)stat.textContent=people.length}catch(error){list.innerHTML='<p class="muted">'+resetText('Não foi possível carregar a lista agora.','Could not load members.','No se pudo cargar la lista.')+'</p>'}finally{list.dataset.loading='false'}};
 const loadClubRoomOffers=async()=>{const panel=root.querySelector('[data-room-panel="offers"]');if(!panel||panel.dataset.loaded==='true'||panel.dataset.loading==='true')return;panel.dataset.loading='true';panel.innerHTML='<h3>'+resetText('Oportunidades do Club','Club offers','Ofertas del Club')+'</h3><p>'+resetText('Buscando oportunidades compatíveis…','Looking for matching offers…','Buscando ofertas compatibles…')+'</p>';try{const result=await sb.rpc('swapstay_public_club_offer_feed',{p_limit:60});if(!current())return;if(result.error)throw result.error;const rows=(result.data||[]).filter(o=>o.club_id===clubId);const stat=root.querySelector('.ss-club-room-stats span:nth-child(3) b');if(stat)stat.textContent=rows.length;panel.dataset.loaded='true';panel.innerHTML='<h3>'+resetText('Oportunidades do Club','Club offers','Ofertas del Club')+'</h3><div class="ss-club-room-offers">'+(rows.map(o=>'<button class="ss-club-room-offer" data-listing="'+esc(o.listing_id)+'"><span><b>'+esc(o.title||o.resort_name||'Oportunidade')+'</b><small>'+esc([o.resort_name,o.city,o.state].filter(Boolean).join(' · ')||o.location||'Ver detalhes')+'</small></span></button>').join('')||'<p class="muted">'+resetText('Ainda não há oportunidades compatíveis. Elas aparecerão aqui quando houver semanas publicadas.','Matching offers will appear here when weeks are listed.','Las ofertas aparecerán aquí cuando se publiquen semanas.')+'</p>')+'</div>'}catch(error){panel.innerHTML='<h3>'+resetText('Oportunidades do Club','Club offers','Ofertas del Club')+'</h3><p>'+resetText('Não foi possível carregar as oportunidades agora. Tente novamente.','Could not load offers. Try again.','No se pudieron cargar las ofertas. Inténtalo de nuevo.')+'</p><button type="button" data-room-refresh>'+resetText('Atualizar','Refresh','Actualizar')+'</button>'}finally{panel.dataset.loading='false'}};
 document.body.appendChild(root);clubRoomBodyOverflow=document.body.style.overflow;document.body.style.overflow='hidden';root.querySelector('.ss-club-room-scroll').scrollTop=scrollTop;
 const close=()=>{if(current())closeClubRoom()};
 root.addEventListener('click',async e=>{if(!current())return;const b=e.target.closest('button');if(b?.hasAttribute('data-room-close')){close();return}if(b?.dataset.roomTab){tab=b.dataset.roomTab;if(tab==='offers')loadClubRoomOffers();if(tab==='members')loadClubRoomMembers();root.querySelectorAll('[data-room-tab]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});root.querySelectorAll('[data-room-panel]').forEach(x=>x.hidden=x.dataset.roomPanel!==b.dataset.roomTab);return}if(b?.hasAttribute('data-room-refresh')){await openClubRoom(clubId,tab,{...club,isMember});return}if(b?.matches('[data-room-like],[data-room-save],[data-room-helpful]')){
 if(b.disabled)return;
 b.disabled=true;
 try{
 if(b.dataset.roomLike){if(!user){openAuth('Entre para curtir publicações deste Club.');return}const liked=b.dataset.liked==='true',count=Number((b.textContent.match(/\d+/)||['0'])[0]),r=liked?await sb.from('post_likes').delete().eq('post_id',b.dataset.roomLike).eq('user_id',user.id):await sb.from('post_likes').insert({post_id:b.dataset.roomLike,user_id:user.id});if(!current())return;if(r.error){err(r.error);return}b.dataset.liked=String(!liked);b.setAttribute('aria-pressed',String(!liked));b.textContent=(liked?'♡ ':'♥ ')+Math.max(0,count+(liked?-1:1))+likesLabel();const post=(posts||[]).find(p=>p.id===b.dataset.roomLike);if(post){post.liked=!liked;post.likes=Math.max(0,Number(post.likes||0)+(liked?-1:1))}return}if(b?.dataset.roomSave){if(!user||!isMember){openAuth('Entre no Club para salvar dicas.');return}const id=b.dataset.roomSave,saved=b.dataset.saved==='true',result=saved?await sb.from('saved_posts').delete().eq('post_id',id).eq('user_id',user.id):await sb.from('saved_posts').insert({post_id:id,user_id:user.id});if(!current())return;if(result.error){err(result.error);return}const post=roomPosts.find(x=>x.id===id);if(post){post.merit.save_count=Math.max(0,Number(post.merit.save_count||0)+(saved?-1:1));post.merit.merit_score=post.merit.save_count*5+Number(post.merit.helpful_count||0)*3+Number(post.merit.like_count||0)}b.dataset.saved=String(!saved);b.setAttribute('aria-pressed',String(!saved));b.textContent=savedLabel(!saved)+' · '+Math.max(0,Number((b.textContent.match(/\d+/)||['0'])[0])+(saved?-1:1));return}if(b?.dataset.roomHelpful){if(!user||!isMember){openAuth('Entre no Club para marcar uma dica como útil.');return}const id=b.dataset.roomHelpful,marked=b.dataset.helpful==='true',result=marked?await sb.from('club_helpful_marks').delete().eq('post_id',id).eq('actor_user_id',user.id):await sb.from('club_helpful_marks').insert({club_id:clubId,post_id:id,actor_user_id:user.id});if(!current())return;if(result.error&&result.error.code!=='23505'){err(result.error);return}const post=roomPosts.find(x=>x.id===id);if(post){post.merit.helpful_count=Math.max(0,Number(post.merit.helpful_count||0)+(marked?-1:1));post.merit.merit_score=Number(post.merit.save_count||0)*5+post.merit.helpful_count*3+Number(post.merit.like_count||0)}b.dataset.helpful=String(!marked);b.setAttribute('aria-pressed',String(!marked));b.textContent=useful()+' · '+Math.max(0,Number((b.textContent.match(/\d+/)||['0'])[0])+(marked?-1:1));return}}catch(error){if(current())err(error)}finally{if(current())b.disabled=false}
 }
 if(b?.dataset.roomGolden){const feedTab=root.querySelector('[data-room-tab="feed"]');feedTab?.click();requestAnimationFrame(()=>root.querySelector('[data-room-post="'+b.dataset.roomGolden+'"]')?.scrollIntoView({behavior:'smooth',block:'center'}));return}if(b?.dataset.roomChallenge!==undefined){if(roomChallengeDone){toast(resetText('Você já concluiu o desafio de hoje.',"You already completed today's challenge.",'Ya completaste el reto de hoy.'));return}const index=Number(b.dataset.roomChallenge),prompt=challengePrompts[index];activeRoomChallenge={key:'club-room-v1-'+index,prompt,date:roomChallengeDate};const feedTab=root.querySelector('[data-room-tab="feed"]');feedTab?.click();const box=root.querySelector('#ssClubRoomPostForm textarea');if(box){box.value=prompt+' ';box.focus()}return}if(b?.dataset.listing){const listingId=b.dataset.listing;close();selectedListing=listingId;await go('details');return}});
 root.querySelector('#ssClubRoomPostForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!current()||e.currentTarget.querySelector('button').disabled)return;if(!user){openAuth('Entre para publicar no Club.');return}const form=e.currentTarget,button=form.querySelector('button'),input=form.elements.content,content=input.value.trim();if(!content)return;button.disabled=true;button.textContent=resetText('Publicando…','Posting…','Publicando…');try{const r=await sb.from('posts').insert({author_id:user.id,club_id:clubId,content,visibility:'public',hashtags:[],tagged_user_ids:[]}).select('id,author_id,club_id,content,media_url,location,hashtags,created_at,profiles!posts_author_id_fkey(full_name,username,avatar_url)').single();if(!current())return;if(r.error)throw r.error;const created={...r.data,likes:0,liked:false,comments:[],media:[]};posts=[created,...(posts||[])];if(activeRoomChallenge&&content.includes(activeRoomChallenge.prompt)){try{const completion=await sb.from('swapstay_daily_challenge_completions').insert({user_id:user.id,challenge_date:activeRoomChallenge.date,challenge_key:activeRoomChallenge.key,post_id:r.data.id});if(!current())return;if(!completion.error){roomChallengeDone=true;toast('Desafio do Club concluído!')}else if(completion.error.code==='23505'){roomChallengeDone=true;toast('Seu desafio diário já foi concluído hoje.')}else console.warn('Não foi possível registrar o desafio:',completion.error)}catch{if(!current())return;console.warn('Não foi possível registrar o desafio.')}activeRoomChallenge=null}toast(resetText('Sua publicação já está no mural do Club.','Your post is on the Club board.','Tu publicación ya está en el muro del Club.'));
 if(input.value.trim()!==content){
  const refresh=root.querySelector('[data-room-refresh]');
  if(refresh)refresh.textContent=resetText('Ver atualização ↻','View update ↻','Ver actualización ↻');
  return;
 }
 input.value='';await openClubRoom(clubId,'feed',{...club,isMember:true});
 }catch(error){if(current())err(error)}
 finally{if(current()){button.disabled=false;button.textContent=resetText('Publicar no Club ↗','Post to Club ↗','Publicar en el Club ↗')}}});
 root.querySelectorAll('[data-room-comment]').forEach(form=>form.addEventListener('submit',async e=>{e.preventDefault();if(!current()||e.currentTarget.querySelector('button').disabled)return;if(!user){openAuth('Entre para comentar no Club.');return}const input=form.elements.content,content=input.value.trim();if(!content)return;const b=form.querySelector('button');b.disabled=true;try{const r=await sb.from('comments').insert({post_id:form.dataset.roomComment,author_id:user.id,content}).select('id,content,created_at').single();if(!current())return;if(r.error)throw r.error;const box=root.querySelector('[data-room-comments="'+form.dataset.roomComment+'"]');if(box){const row=document.createElement('p');row.className='ss-club-room-comment';row.textContent=content;box.appendChild(row)}const count=root.querySelector('[data-room-comment-count="'+form.dataset.roomComment+'"]');if(count){const n=Number((count.textContent.match(/\d+/)||['0'])[0])+1;count.textContent='◯ '+n+commentsLabel()}if(input.value.trim()===content)input.value='';b.disabled=false}catch(error){if(current()){err(error);b.disabled=false}}}));
 clubRoomLabels(root,club);
 const closeButton=root.querySelector('[data-room-close]');
 closeButton.focus({preventScroll:true});
 root.addEventListener('click',event=>{if(event.target===root)close()});
 root.addEventListener('keydown',event=>{
  if(!current()||event.defaultPrevented)return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return}
  if(event.key!=='Tab')return;
  const buttons=[...root.querySelectorAll('button:enabled,input:enabled,textarea:enabled,a[href]')].filter(el=>el.getClientRects().length&&!el.closest('[hidden]'));
  const first=buttons[0],last=buttons.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
 });
 if(tab==='members')void loadClubRoomMembers();
 if(tab==='offers')void loadClubRoomOffers();
 if(clubRoomChannel)sb.removeChannel(clubRoomChannel);clubRoomChannel=sb.channel('club-room-'+clubId).on('postgres_changes',{event:'INSERT',schema:'public',table:'posts',filter:'club_id=eq.'+clubId},()=>{if(!current())return;const b=root.querySelector('[data-room-refresh]');if(b)b.textContent=resetText('Novas histórias · atualizar ↻','New stories · refresh ↻','Nuevas historias · actualizar ↻')}).subscribe();
}

async function joinClubFromButton(button,memberIds){
 const clubId=button&&button.dataset.clubJoin;if(!clubId)return;
 if(!user){openAuth('Entre ou crie sua conta para participar deste Club.');return}
 const current=decisionContext();
 if(!current()||button.dataset.busy==='true')return;
 button.dataset.busy='true';button.disabled=true;const oldText=button.textContent;button.textContent='Entrando…';
 try{
  const result=await sb.from('swapstay_club_members').insert({club_id:clubId,user_id:user.id});
  if(!current())return;
  if(result.error&&result.error.code!=='23505')throw result.error;
  if(memberIds)memberIds.add(clubId);void refreshMyGroups();
  button.textContent='✓ Você participa';button.classList.add('is-joined');button.dataset.clubMember='true';button.removeAttribute('data-club-join');delete button.dataset.busy;
  for(const open of document.querySelectorAll('[data-club-discuss]')){
   if(open.dataset.clubDiscuss===clubId)open.dataset.clubMember='true';
  }
 }catch(error){if(!current())return;button.disabled=false;button.textContent=oldText;delete button.dataset.busy;err(error)}
}

async function clubsDirectoryPage(mineOnly=false){
 if(mineOnly){
  $('main').innerHTML='<div class="clubs-directory-page"><section class="card ss-mine"><h1>Meus Grupos</h1><div id="ssMyGroups" aria-live="polite">Carregando grupos…</div></section><button type="button" class="btn blue ss-soft-action" data-page="clubs">Explorar o Club</button></div>';
  return refreshMyGroups();
 }
 const main=$('main');main.innerHTML='<div class="clubs-directory-page"><header class="clubs-directory-hero"><span>SWAPSTAY CLUBS</span><h1>Encontre sua turma de viagem.</h1><p>Comunidades gratuitas para trocar experiências, tirar dúvidas, descobrir destinos e conhecer pessoas que viajam como você.</p><div class="clubs-hero-actions"><button type="button" class="btn light ss-soft-action" data-social-search>Buscar viajantes e grupos</button><button type="button" class="btn blue ss-soft-action" data-create-custom-group>＋ Criar meu grupo</button></div></header><section class="clubs-network-section" id="clubsNetworkDirectory"><h2>Clubes de férias e redes de intercâmbio</h2><p>Conheça programas e redes que podem ampliar suas possibilidades de hospedagem.</p><div class="clubs-network-loading">Carregando programas e resorts associados…</div></section></div>';
 const safe=async(promise,label)=>{try{const r=await promise;if(r.error){console.warn('Clubs: '+label,r.error);return []}return r.data||[]}catch(error){console.warn('Clubs: '+label,error);return []}};
 const mountedDirectory=main.firstElementChild,directorySession=socialSession,directoryOwner=user?.id;
 const [clubs,categories,links,members,stats]=await Promise.all([
  safe(sb.from('swapstay_clubs').select('id,slug,name,description,emoji,accent,sort_order').eq('is_active',true).order('sort_order'),'lista'),
  safe(sb.from('swapstay_club_categories').select('id,slug,family,name,icon,sort_order').eq('is_active',true).order('sort_order'),'categorias'),
  safe(sb.from('swapstay_club_category_map').select('club_id,category_id,is_primary'),'categorias dos Clubs'),
  user?safe(sb.from('swapstay_club_members').select('club_id,notification_opt_in').eq('user_id',user.id),'participações'):Promise.resolve([]),
  safe(sb.rpc('get_swapstay_club_stats'),'contagens')
 ]);
 if(!mountedDirectory.isConnected||directorySession!==socialSession||directoryOwner!==user?.id)return;
 const clubsUnavailable=!clubs.length;
 const byId=new Map(categories.map(c=>[c.id,c])),mapped=new Map();
 links.forEach(link=>{const cat=byId.get(link.category_id);if(!cat)return;const rows=mapped.get(link.club_id)||[];rows.push(Object.assign({},cat,{is_primary:link.is_primary}));mapped.set(link.club_id,rows)});
 const memberIds=new Set(members.map(m=>m.club_id)),counts=new Map(stats.map(s=>[s.club_id,Number(s.member_count)||0]));
 const activeCategoryIds=new Set(links.map(x=>x.category_id));
 const chips='<button type="button" class="active" data-club-filter="all">Todos</button>'+categories.map(c=>{const available=activeCategoryIds.has(c.id);return '<button type="button" data-club-filter="'+esc(c.slug)+'" data-club-category="'+esc(c.slug)+'" '+(available?'':'disabled title="Em breve"')+'><span>'+esc(c.icon||'✦')+'</span> '+esc(c.name)+(available?'':' <small>Em breve</small>')+'</button>'}).join('');
 const cards=clubs.map(club=>{
  const tags=mapped.get(club.id)||[],primary=tags.find(t=>t.is_primary)||tags[0],icon=primary&&primary.icon||club.emoji||'✈️',joined=memberIds.has(club.id);
  const searchText=[club.name,club.description].concat(tags.map(t=>t.name)).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return '<article class="clubs-directory-card swap-club-card" data-club-card data-search="'+esc(searchText)+'" data-categories="'+esc(tags.map(t=>t.slug).join('|'))+'" style="--club-accent:'+esc(club.accent||'#315f9d')+'"><div class="clubs-directory-card-top"><span class="clubs-directory-icon" role="img" aria-label="'+esc(primary&&primary.name||club.name)+'">'+esc(icon)+'</span><span class="clubs-directory-members" data-club-member-count>'+String(counts.get(club.id)||0)+' viajantes</span></div><small class="clubs-directory-category">'+esc(primary&&primary.name||'Comunidade de viagem')+'</small><h3>'+esc(club.name)+'</h3><p>'+esc(club.description||'Um espaço para trocar dicas e experiências de viagem.')+'</p><div class="clubs-card-tags">'+tags.slice(0,3).map(t=>'<span class="clubs-card-tag">'+esc(t.icon||'✦')+' '+esc(t.name)+'</span>').join('')+'</div><div class="clubs-directory-actions"><button type="button" class="btn '+(joined?'light':'blue')+' sm" '+(joined?'disabled':'data-club-join="'+club.id+'"')+'>'+(joined?'✓ Você participa':'Entrar grátis')+'</button><button type="button" class="clubs-open-room" data-club-discuss="'+club.id+'" data-club-name="'+esc(club.name)+'" data-club-description="'+esc(club.description||'')+'" data-club-emoji="'+esc(icon)+'" data-club-member="'+joined+'">Conhecer espaço ↗</button></div></article>';
 }).join('');
 main.innerHTML='<div class="clubs-directory-page"><header class="clubs-directory-hero"><span>SWAPSTAY CLUBS</span><h1>Encontre sua turma de viagem.</h1><p>Comunidades gratuitas para trocar experiências, tirar dúvidas, descobrir destinos e conhecer pessoas que viajam como você.</p><div class="clubs-hero-actions"><button type="button" class="btn light ss-soft-action" data-social-search>Buscar viajantes e grupos</button><button type="button" class="btn blue ss-soft-action" data-create-custom-group>＋ Criar meu grupo</button></div><div class="clubs-how-it-works"><div><b>1</b><strong>Escolha um Club</strong><small>Encontre um assunto que combina com você.</small></div><div><b>2</b><strong>Entre gratuitamente</strong><small>Sem mensalidade ou compromisso.</small></div><div><b>3</b><strong>Participe</strong><small>Converse, publique dicas e ajude viajantes.</small></div></div></header><section class="clubs-discovery-section"><h2>Qual é a sua próxima conversa?</h2><p>Pesquise pelo nome ou escolha um interesse.</p><label class="clubs-directory-search"><span>⌕</span><input id="clubCategorySearch" type="search" placeholder="Buscar praia, família, multipropriedade..." autocomplete="off"><button type="button" id="clubCategoryClear" aria-label="Limpar busca">×</button></label><div class="clubs-directory-filters">'+chips+'</div><div id="clubDirectoryStatus" class="clubs-directory-status">'+clubs.length+' Clubs disponíveis</div><div class="clubs-directory-grid" id="clubsDirectoryGrid">'+cards+'</div><div id="clubsDirectoryEmpty" class="clubs-directory-empty" hidden>Nenhum Club encontrado. Tente outro termo ou interesse.</div></section><section class="clubs-network-section" id="clubsNetworkDirectory"><h2>Clubes de férias e redes de intercâmbio</h2><p>Conheça programas e redes que podem ampliar suas possibilidades de hospedagem.</p><div class="clubs-network-loading">Carregando programas e resorts associados…</div></section></div>';
 if(user){
  const hero=main.querySelector('.clubs-directory-hero');
  hero.insertAdjacentHTML('afterend','<section class="card ss-mine"><h2>Meus Grupos</h2><div id="ssMyGroups" aria-live="polite">Carregando grupos…</div></section>');
  void refreshMyGroups();
 }
 const directory=main.querySelector('.clubs-discovery-section');
 directory.insertAdjacentHTML('beforebegin','<section class="card ss-public-directory"><h2>Grupos de viajantes</h2><input id="groupPublicFilter" class="input" type="search" maxlength="80" aria-label="Buscar grupos públicos" placeholder="Buscar grupos públicos"><div class="ss-custom-group-grid" id="ssCustomGroupResults" data-directory="public" aria-live="polite">Carregando grupos…</div></section>');
 const box=$('ssCustomGroupResults'),input=$('groupPublicFilter');
 let timer;
 const refresh=()=>loadCustomGroupSearch(input.value,Number(box.dataset.limit)||24).catch(()=>{
  if(!box.isConnected||box.signature)return;
  box.innerHTML='<button type="button" class="btn light">Tentar novamente</button>';
  box.firstChild.onclick=refresh;
 });
 input.oninput=()=>{box.currentRequest=null;box.dataset.limit='24';clearTimeout(timer);timer=setTimeout(refresh,250)};
 void refresh();
 // This table is not in the realtime publication. Refresh only while the directory is mounted and visible.
 const watch=setInterval(()=>{
  if(!box.isConnected){clearInterval(watch);return}
  if(!document.hidden&&!box.matches(':focus-within')&&!box.querySelector('[data-busy=true]')&&!$('modalroot').firstElementChild)void refresh();
 },45000);
 if(clubsUnavailable){const empty=main.querySelector('#clubsDirectoryEmpty');if(empty){empty.hidden=false;empty.textContent='Não foi possível carregar os grupos agora. O catálogo de férias continua disponível abaixo.'}}
 const applyFilters=()=>{const q=(main.querySelector('#clubCategorySearch').value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase(),active=main.querySelector('[data-club-filter].active'),filter=active&&active.dataset.clubFilter||'all';let visible=0;main.querySelectorAll('[data-club-card]').forEach(card=>{const okText=!q||card.dataset.search.includes(q),okCategory=filter==='all'||card.dataset.categories.split('|').includes(filter);card.hidden=!(okText&&okCategory);if(!card.hidden)visible++});main.querySelector('#clubDirectoryStatus').textContent=visible+' de '+clubs.length+' Clubs';main.querySelector('#clubsDirectoryEmpty').hidden=visible>0};
 main.querySelector('#clubCategorySearch').addEventListener('input',applyFilters);
 main.querySelector('#clubCategoryClear').addEventListener('click',()=>{main.querySelector('#clubCategorySearch').value='';main.querySelectorAll('[data-club-filter]').forEach(x=>x.classList.toggle('active',x.dataset.clubFilter==='all'));applyFilters()});
 main.querySelectorAll('[data-club-filter]').forEach(b=>b.addEventListener('click',()=>{main.querySelectorAll('[data-club-filter]').forEach(x=>x.classList.toggle('active',x===b));applyFilters()}));
 if(main.dataset.clubRoomHandlerBound!=='true'){main.dataset.clubRoomHandlerBound='true';main.addEventListener('click',async e=>{const create=e.target.closest('[data-create-custom-group]');if(create){createCustomGroupModal();return}const search=e.target.closest('[data-social-search]');if(search){go('socialsearch');return}const join=e.target.closest('[data-club-join]');if(join){await joinClubFromButton(join,memberIds);return}const open=e.target.closest('[data-club-discuss]');if(open){openClubRoom(open.dataset.clubDiscuss,'feed',{name:open.dataset.clubName,description:open.dataset.clubDescription,emoji:open.dataset.clubEmoji,isMember:open.dataset.clubMember==='true'}).catch(error=>{console.error('Falha ao abrir sala do Club:',error);err(error)});return}})}
 // The Clubs experience is interactive before the slower vacation-network catalog finishes loading.
 const [programs,affiliations,clubResorts]=await Promise.all([
  safe(sb.from('vacation_clubs').select('id,name,operator,program_type,exchange_network,official_url,description,home_resort_id,city,state').eq('status','active').order('name'),'programas'),
  safe(sb.from('resort_exchange_affiliations').select('resort_id,network,resort_code,source_url'),'afiliações'),
  safe(sb.from('vacation_club_resorts').select('vacation_club_id,resort_id').eq('status','active'),'resorts associados')
 ]);
 const networkSection=main.querySelector('#clubsNetworkDirectory');if(!networkSection||!box.isConnected)return;
 const resortById=new Map(resorts.map(r=>[r.id,r])),clubResortMap=new Map();
 clubResorts.forEach(x=>{const rows=clubResortMap.get(x.vacation_club_id)||[];rows.push(x.resort_id);clubResortMap.set(x.vacation_club_id,rows)});
 const programCards=programs.map(v=>{const base=resortById.get(v.home_resort_id),linked=(clubResortMap.get(v.id)||[]).map(id=>resortById.get(id)).filter(Boolean);return '<article class="clubs-network-card ss-vacation-club-card"><span class="clubs-network-icon">✦</span><small>'+esc(v.program_type||'Programa de férias')+(v.exchange_network?' · '+esc(v.exchange_network):'')+'</small><h3>'+esc(v.name)+'</h3><p>'+esc(v.description||'Programa de férias compartilhadas.')+'</p><small>'+esc([v.operator,v.city,v.state].filter(Boolean).join(' · '))+'</small>'+(base?'<small>Empreendimento-base: '+esc(base.name)+'</small>':'')+(linked.length?'<div class="ss-vacation-club-resorts"><b>'+linked.length+' empreendimentos vinculados</b><small>'+linked.slice(0,4).map(x=>esc(x.name)).join(' · ')+'</small></div>':'')+(v.official_url?'<a href="'+esc(v.official_url)+'" target="_blank" rel="noopener noreferrer">Conhecer programa ↗</a>':'')+'</article>'}).join('');
 const orderedAffiliations=[...affiliations].sort((a,b)=>{const an=resortById.get(a.resort_id)?.name||'',bn=resortById.get(b.resort_id)?.name||'';return an.localeCompare(bn,'pt-BR')});
 const rciCount=orderedAffiliations.filter(a=>a.network==='RCI').length,intervalCount=orderedAffiliations.filter(a=>a.network==='Interval International').length;
 const stateOptions=[...new Set(orderedAffiliations.map(a=>resortById.get(a.resort_id)?.state).filter(Boolean))].sort();
 const stateSelectOptions='<option value="">Todos os estados</option>'+stateOptions.map(state=>'<option value="'+esc(state)+'">'+esc(state)+'</option>').join('');
 const affiliatedCards=orderedAffiliations.map(a=>{const resort=resortById.get(a.resort_id);if(!resort)return '';const searchable=[resort.name,resort.city,resort.state,a.resort_code,a.network].filter(Boolean).join(' ').toLowerCase();return '<a class="ss-affiliated-resort" data-affiliation-network="'+esc(a.network)+'" data-affiliation-state="'+esc(resort.state||'')+'" data-affiliation-search="'+esc(searchable)+'" href="'+esc(a.source_url||(a.network==='RCI'?'https://www.rci.com/resort-directory/resort-directory/list-view':'https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil'))+'" target="_blank" rel="noopener noreferrer"><span>'+esc(a.network==='RCI'?'RCI':'INTERVAL')+'</span><b data-no-translate>'+esc(resort.name)+'</b><small>'+esc([resort.city,resort.state].filter(Boolean).join(' · '))+' · '+esc(a.resort_code||'Código não informado')+'</small></a>'}).join('');
 networkSection.innerHTML='<h2>Clubes de férias e redes de intercâmbio</h2><p>Conheça programas e redes que podem ampliar suas possibilidades de hospedagem.</p><div class="clubs-network-grid">'+programCards+'</div><div class="ss-exchange-directory"><div class="ss-exchange-links"><a href="https://www.rci.com/resort-directory/resort-directory/list-view" target="_blank" rel="noopener noreferrer">Diretório oficial RCI ↗</a><a href="https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil" target="_blank" rel="noopener noreferrer">Interval International ↗</a></div><div class="ss-affiliated-resorts"><div class="ss-affiliated-head"><b>Resorts encontrados nas redes</b><input id="ssAffiliatedResortSearch" placeholder="Buscar resort, cidade ou código…"></div><div class="ss-affiliated-filters"><button type="button" class="active" data-affiliation-filter="all">Todos</button><button type="button" data-affiliation-filter="RCI">RCI</button><button type="button" data-affiliation-filter="Interval International">Interval</button><select id="ssAffiliatedResortState" aria-label="Filtrar resorts por estado">'+stateSelectOptions+'</select></div><div class="ss-affiliated-resorts-grid">'+affiliatedCards+'</div></div><div class="clubs-network-footer">'+affiliations.length+' vínculos cadastrados: '+rciCount+' RCI e '+intervalCount+' códigos Interval, em '+stateOptions.length+' UFs. O catálogo RCI ainda é parcial; confirme elegibilidade, taxas e disponibilidade diretamente com a rede.</div></div>';
 const applyAffiliationFilters=()=>{const q=(networkSection.querySelector('#ssAffiliatedResortSearch')?.value||'').toLowerCase(),state=networkSection.querySelector('#ssAffiliatedResortState')?.value||'',active=networkSection.querySelector('[data-affiliation-filter].active')?.dataset.affiliationFilter||'all';networkSection.querySelectorAll('.ss-affiliated-resort').forEach(card=>{const matchText=!q||card.dataset.affiliationSearch.includes(q),matchState=!state||card.dataset.affiliationState===state,matchNetwork=active==='all'||card.dataset.affiliationNetwork===active;card.hidden=!(matchText&&matchState&&matchNetwork)})};
 networkSection.querySelector('#ssAffiliatedResortSearch')?.addEventListener('input',applyAffiliationFilters);
 networkSection.querySelector('#ssAffiliatedResortState')?.addEventListener('change',applyAffiliationFilters);
 networkSection.querySelectorAll('[data-affiliation-filter]').forEach(button=>button.addEventListener('click',()=>{networkSection.querySelectorAll('[data-affiliation-filter]').forEach(x=>x.classList.toggle('active',x===button));applyAffiliationFilters()}));
}

let feedRequest=0;
async function community(){
 const current=++feedRequest;
 if(page!=='community'||current!==feedRequest)return;
 const oldSearch=$('feedsearch')?.value||'', oldFilter=document.querySelector('[data-feedfilter].active')?.dataset.feedfilter||'all';
 if(!navigator.onLine){
  $('main').innerHTML='<div class="social-shell ss-social-feed"><div class="social-topline"><div><h1>Feed de viagens</h1><p>Você está sem conexão.</p></div></div><div class="empty-feed"><h3>Seu feed volta quando a internet voltar.</h3><p>Suas publicações não foram apagadas.</p><button class="btn blue" data-page="community">Tentar novamente</button><button class="btn light" data-page="clubs">Ver Clubs</button></div></div>';
  return;
 }
 if(user){try{await refreshMarket()}catch(marketError){console.warn('Marketplace indisponível temporariamente nos Clubs:',marketError)}}else{try{const publicMarket=await sb.rpc('swapstay_public_flash_swaps');if(publicMarket.error)throw publicMarket.error;market=publicMarket.data||[]}catch(marketError){console.warn('Ofertas públicas indisponíveis temporariamente nos Clubs:',marketError);market=[]}}
 const pr=await sb.from('posts').select('id,author_id,resort_id,club_id,hashtags,content,media_url,created_at,location,tagged_user_ids,profiles!posts_author_id_fkey(full_name,username,avatar_url)').order('created_at',{ascending:false}).limit(100);
 if(pr.error)console.warn('Feed de publicações indisponível; carregando o restante da comunidade:',pr.error);
 const postIds=(pr.data||[]).map(p=>p.id);
 const relatedPostIds=postIds.length?postIds:['00000000-0000-0000-0000-000000000000'];
 const [lr,cr,fr,sr,ur,nr,mr,per,ev,sv,clubQuery,memberQuery,challengeHistory,allMembersQuery,categoryQuery,categoryMapQuery]=await Promise.all([
  sb.from('post_likes').select('post_id,user_id').in('post_id',relatedPostIds),
  sb.from('comments').select('id,post_id,author_id,content,created_at,profiles!comments_author_id_fkey(full_name,username,avatar_url)').in('post_id',relatedPostIds).order('created_at'),
  user?sb.from('follows').select('following_id').eq('follower_id',user.id):Promise.resolve({data:[],error:null}),
  sb.from('stories').select('id,author_id,media_url,media_type,caption,created_at,expires_at,profiles!stories_author_id_fkey(full_name,username,avatar_url)').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(30),
  sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,has_verified_badge').neq('id',user?.id||'00000000-0000-0000-0000-000000000000').order('created_at',{ascending:false}).limit(8),
  user?sb.from('notifications').select('id,read_at').is('read_at',null).limit(20):Promise.resolve({data:[],error:null}),
  sb.from('post_media').select('id,post_id,media_url,media_type,position').in('post_id',relatedPostIds).order('position'),
  user?sb.from('user_preferences').select('preferences').eq('user_id',user.id).maybeSingle():Promise.resolve({data:null,error:null}),
  user&&window.ssMetricsAllowed?.()?sb.from('user_events').select('event_type,destination,resort_id,metadata,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(80):Promise.resolve({data:[],error:null}),
  user?sb.from('saved_posts').select('post_id').eq('user_id',user.id):Promise.resolve({data:[],error:null}),
  sb.from('swapstay_clubs').select('id,slug,name,description,emoji,accent,sort_order').eq('is_active',true).order('sort_order'),
  user?sb.from('swapstay_club_members').select('club_id,user_id,notification_opt_in').eq('user_id',user.id):{data:[],error:null},
  user?sb.from('swapstay_daily_challenge_completions').select('challenge_date').eq('user_id',user.id).gte('challenge_date',new Date(Date.now()-35*86400000).toISOString().slice(0,10)).order('challenge_date',{ascending:false}):{data:[],error:null},
  sb.rpc('get_swapstay_club_stats'),
  sb.from('swapstay_club_categories').select('id,slug,family,name,description,icon,sort_order').eq('is_active',true).order('sort_order'),
  sb.from('swapstay_club_category_map').select('club_id,category_id,is_primary')
 ]);
 if(page!=='community'||current!==feedRequest)return;
 for(const [label,result] of [['publicações',pr],['curtidas',lr],['comentários',cr],['seguidores',fr],['stories',sr],['perfis',ur],['notificações',nr],['mídias das publicações',mr],['preferências',per],['atividade',ev],['publicações salvas',sv]]){if(result.error)console.warn('Módulo social parcialmente indisponível:',label,result.error)}
 const likes=lr.data||[],comments=cr.data||[],following=fr.data||[],stories=sr.data||[],suggestions=ur.data||[],postMedia=mr.data||[],savedPostIds=new Set((sv.data||[]).map(x=>x.post_id)),unread=(nr.data||[]).length;
 const feedPreferences=per.data?.preferences||{},feedEvents=ev.data||[];
 if(clubQuery.error)console.warn('Diretório de Clubs indisponível; o feed social continuará ativo:',clubQuery.error);
 const clubs=clubQuery.data||[];
 if(categoryQuery.error)console.warn('Categorias dos Clubs indisponíveis:',categoryQuery.error);
 if(categoryMapQuery.error)console.warn('Associações de categorias indisponíveis:',categoryMapQuery.error);
 const categories=categoryQuery.data||[];
 const categoryById=new Map(categories.map(category=>[category.id,category]));
 const clubCategoriesById=new Map();
 (categoryMapQuery.data||[]).forEach(link=>{const category=categoryById.get(link.category_id);if(!category)return;const rows=clubCategoriesById.get(link.club_id)||[];rows.push({...category,is_primary:link.is_primary});clubCategoriesById.set(link.club_id,rows)});
 const clubCategoryCounts=new Map();
 clubCategoriesById.forEach(rows=>rows.forEach(category=>clubCategoryCounts.set(category.slug,(clubCategoryCounts.get(category.slug)||0)+1)));
 const clubFamilyLabels=[['destination_style','Estilos de destino'],['company_moment','Companhia e momento'],['budget_profile','Perfil de consumo'],['experiences','Experiências e interesses'],['swapstay_ecosystem','Universo SwapStay']];
 const clubDiscoveryMarkup='<div class="swap-club-discovery"><div class="swap-club-discovery-top"><label for="clubCategorySearch">Encontre sua turma <span>Busque por estilo, companhia ou interesse.</span></label><div class="swap-club-search-wrap"><span>⌕</span><input id="clubCategorySearch" type="search" placeholder="Ex.: praia, família, aventura, economia..." autocomplete="off"><button type="button" id="clubCategoryClear" aria-label="Limpar busca">×</button></div></div><div class="swap-club-family-filters"><button type="button" class="active" data-club-family="all">Todos os interesses</button>'+clubFamilyLabels.map(([key,label])=>'<button type="button" data-club-family="'+key+'">'+label+'</button>').join('')+'</div><div class="swap-club-category-chips" aria-label="Categorias de viagem">'+categories.map(category=>{const count=clubCategoryCounts.get(category.slug)||0;return '<button type="button" data-club-category="'+category.slug+'" data-category-family="'+category.family+'" '+(count?'':'disabled title="Ainda sem Club associado"')+'><span>'+esc(category.icon)+'</span>'+esc(category.name)+'<small>'+(count?count:'Em breve')+'</small></button>'}).join('')+'</div><p id="clubCategoryStatus" class="swap-club-category-status" aria-live="polite">'+clubs.length+' Clubs para descobrir · '+categories.length+' categorias de viagem</p><p id="clubCategoryEmpty" class="swap-club-category-empty" hidden>Nenhum Club encontrado com esses filtros. Experimente outro interesse.</p></div>';
 let clubOffers=[];
 try{const clubOffersResult=await sb.rpc('swapstay_public_club_offer_feed',{p_limit:60});if(!clubOffersResult.error)clubOffers=clubOffersResult.data||[]}catch(clubOfferError){console.warn('Ofertas compatíveis dos Clubs indisponíveis:',clubOfferError)}
 const clubOffersById=new Map();
 clubOffers.forEach(offer=>{const rows=clubOffersById.get(offer.club_id)||[];rows.push(offer);clubOffersById.set(offer.club_id,rows)});
 try{localStorage.setItem('swapstay:clubs:v1',JSON.stringify({savedAt:Date.now(),clubs:clubs.map(c=>({id:c.id,slug:c.slug,name:c.name,description:c.description,emoji:c.emoji,accent:c.accent})),offers:clubOffers}))}catch(cacheError){}
 if(memberQuery.error)console.warn('Lista de Clubs do usuário indisponível:',memberQuery.error);
 const myClubIds=new Set((memberQuery.data||[]).map(x=>x.club_id));
 const todayLocal=new Date();const challengeDate=[todayLocal.getFullYear(),String(todayLocal.getMonth()+1).padStart(2,'0'),String(todayLocal.getDate()).padStart(2,'0')].join('-');
 if(challengeHistory.error)console.warn('Progresso do desafio indisponível:',challengeHistory.error);
 const challengeDates=new Set((challengeHistory.data||[]).map(x=>String(x.challenge_date).slice(0,10)));
 const challengeDone=challengeDates.has(challengeDate);
 let challengeStreak=0;const streakCursor=new Date(todayLocal.getFullYear(),todayLocal.getMonth(),todayLocal.getDate());
 if(!challengeDone)streakCursor.setDate(streakCursor.getDate()-1);
 while(challengeDates.has([streakCursor.getFullYear(),String(streakCursor.getMonth()+1).padStart(2,'0'),String(streakCursor.getDate()).padStart(2,'0')].join('-'))){challengeStreak++;streakCursor.setDate(streakCursor.getDate()-1)}

 if(allMembersQuery.error)console.warn('Estatísticas dos Clubs indisponíveis:',allMembersQuery.error);
 const clubCounts=new Map((allMembersQuery.data||[]).map(x=>[x.club_id,Number(x.member_count)||0]));
 const dailyPrompts=['Qual lugar te surpreendeu mais do que você esperava — e por quê?','Praia ou montanha: qual destino você escolheria para uma viagem de última hora?','Compartilhe uma dica que economizou tempo ou dinheiro na sua última viagem.','Qual resort ou hospedagem você indicaria para uma viagem em família?','Que destino está no topo da sua lista de sonhos para este ano?','Qual comida local você ainda lembra com saudade?','Conte um perrengue de viagem que hoje virou uma boa história.'];
 const localNow=new Date();const dayKey=Math.floor(Date.UTC(localNow.getFullYear(),localNow.getMonth(),localNow.getDate())/86400000);
 const dailyPrompt=dailyPrompts[((dayKey%7)+7)%7];

 const prefDest=(Array.isArray(feedPreferences.destinations)?feedPreferences.destinations:[]).map(x=>String(x).toLowerCase()),prefInterests=(Array.isArray(feedPreferences.interests)?feedPreferences.interests:[]).map(x=>String(x).toLowerCase()),prefResorts=(Array.isArray(feedPreferences.resorts)?feedPreferences.resorts:[]).map(x=>String(x).toLowerCase());
 const affinity=new Map();feedEvents.forEach(e=>{const weight=({view_resort:2,view_listing:2,search:3,post_view:1,post_view_5s:4,post_like:5,post_save:7,post_comment:6,post_share:6,follow:5}[e.event_type]||0);if(weight&&e.destination){const key=String(e.destination).toLowerCase();affinity.set(key,(affinity.get(key)||0)+weight)}});
 const followedIds=new Set(following.map(x=>x.following_id));const recentAuthors=new Map();feedEvents.forEach(e=>{const author=e.metadata?.author_id;if(author&&e.event_type.startsWith('post_'))recentAuthors.set(author,(recentAuthors.get(author)||0)+1)});
 const rankFeedPost=p=>{const resortName=resorts.find(r=>r.id===p.resort_id)?.name||'';const text=[p.content,p.location,resortName,p.profiles?.full_name,p.profiles?.username,...(p.hashtags||[])].filter(Boolean).join(' ').toLowerCase();let score=0,reason='';if(followedIds.has(p.author_id)){score+=24;reason='Perfil que você segue'}if(recentAuthors.has(p.author_id)){score+=Math.min(15,recentAuthors.get(p.author_id)*3);reason=reason||'Criador que desperta seu interesse'}if(p.author_id===user?.id)score-=8;for(const term of [...prefDest,...prefInterests,...prefResorts])if(term&&text.includes(term)){score+=12;reason=reason||'Combina com seus interesses'}if(p.resort_id&&prefResorts.includes(String(p.resort_id).toLowerCase())){score+=18;reason='Resort de seu interesse'}for(const [term,weight] of affinity)if(term&&text.includes(term)){score+=Math.min(18,weight*1.5);reason=reason||'Baseado no que você acompanha'}score+=Math.min(12,p.likes*0.35+p.comments.length*0.8);const ageHours=Math.max(0,(Date.now()-new Date(p.created_at).getTime())/36e5);score+=Math.max(0,12-ageHours/6);score+=((String(p.id).charCodeAt(0)||0)%7)*0.15;return {score,reason:reason||'Novidade para descobrir'}};
 if(page!=='community'||current!==feedRequest)return;
 const mediaByPost=new Map(),likesByPost=new Map(),likedByPost=new Set(),commentsByPost=new Map();postMedia.forEach(item=>{const rows=mediaByPost.get(item.post_id)||[];rows.push(item);mediaByPost.set(item.post_id,rows)});likes.forEach(item=>{likesByPost.set(item.post_id,(likesByPost.get(item.post_id)||0)+1);if(user&&item.user_id===user.id)likedByPost.add(item.post_id)});comments.forEach(item=>{const rows=commentsByPost.get(item.post_id)||[];rows.push(item);commentsByPost.set(item.post_id,rows)});posts=(pr.data||[]).map(p=>{const media=(mediaByPost.get(p.id)||[]).sort((a,b)=>a.position-b.position);return {...p,media:media.length?media:p.media_url?[{media_url:p.media_url,media_type:'image',position:0}]:[],likes:likesByPost.get(p.id)||0,liked:likedByPost.has(p.id),following:following.some(f=>f.following_id===p.author_id),comments:commentsByPost.get(p.id)||[],saved:savedPostIds.has(p.id)}}).map(p=>({...p,...rankFeedPost(p)})).sort((a,b)=>b.score-a.score);
 let chatRows=[];
 if(user){const c=await sb.rpc('my_conversations');if(!c.error)chatRows=(c.data||[]).slice(0,5)}
 if(user&&'IntersectionObserver'in window){const seen=new Set();const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){const id=entry.target.dataset.postid;if(!id||seen.has(id))return;seen.add(id);const p=posts.find(x=>x.id===id);track('post_view',p?.location,p?.resort_id,{post_id:id,author_id:p?.author_id});setTimeout(()=>{if(document.body.contains(entry.target)&&entry.target.getBoundingClientRect().top<innerHeight&&entry.target.getBoundingClientRect().bottom>0)track('post_view_5s',p?.location,p?.resort_id,{post_id:id,author_id:p?.author_id})},5000);observer.unobserve(entry.target)}}),{threshold:.55});setTimeout(()=>$('socialposts')?.querySelectorAll('[data-postid]').forEach(el=>observer.observe(el)),0)}
 const storyAuthors=stories.slice().reverse().filter((st,i,arr)=>arr.findIndex(x=>x.author_id===st.author_id)===i);const ownStory=storyAuthors.find(st=>st.author_id===user?.id);const storyMarkup=(ownStory?'<button class="story-bubble own-story" data-story="'+ownStory.id+'" title="Ver meu story"><span>'+(profile?.avatar_url?'<img src="'+esc(profile?.avatar_url||'')+'" alt="">':'<i>'+esc((profile?.full_name||'V')[0])+'</i>')+'</span><small>Seu story</small></button>':'')+storyAuthors.filter(st=>st.author_id!==user?.id).map(st=>'<button class="story-bubble" data-story="'+st.id+'" title="'+esc(st.profiles?.full_name||'Viajante')+'"><span>'+(st.profiles?.avatar_url?'<img src="'+esc(st.profiles.avatar_url)+'" alt="">':'<i>'+esc((st.profiles?.full_name||'V')[0])+'</i>')+'</span><small>'+esc((st.profiles?.full_name||'Viajante').split(' ')[0])+'</small></button>').join('');
 const peopleMarkup=suggestions.map(p=>{const isFollowing=following.some(f=>f.following_id===p.id);return '<div class="suggestion-person"><button type="button" class="suggestion-profile-link" data-publicprofile="'+p.id+'" aria-label="Abrir perfil de '+esc(p.full_name||'Viajante')+'"><span class="mini-person">'+(p.avatar_url?'<img loading="lazy" src="'+esc(p.avatar_url)+'" alt="">':esc((p.full_name||'V')[0]))+'</span><span class="suggestion-info"><b>'+esc(p.full_name||'Viajante')+(p.has_verified_badge?' ✓':'')+'</b><small>@'+esc(p.username||'viajante')+(p.city?' · '+esc(p.city):'')+'</small></span></button>'+(user?'<button type="button" class="btn follow-mini '+(isFollowing?'is-following':'is-not-following')+'" data-follow="'+p.id+'" data-following="'+isFollowing+'" aria-pressed="'+isFollowing+'">'+(isFollowing?'Seguindo':'Seguir')+'</button>':'<button type="button" class="btn follow-mini" data-authopen>Seguir</button>')+'</div>'}).join('');
 const chatMarkup=chatRows.map(c=>'<button class="mini-chat" data-openchat="'+c.conversation_id+'"><span class="mini-person">'+(c.other_user_avatar?'<img loading="lazy" src="'+esc(c.other_user_avatar)+'" alt="">':esc((c.other_user_name||'U')[0]))+'</span><span class="suggestion-info"><b>'+esc(c.other_user_name||'Viajante')+'</b><small>'+esc(c.last_message||'Comece uma conversa')+'</small></span><span class="chat-arrow">›</span></button>').join('');
 const destinationPulse = [...new Set([...posts.map(p=>p.location).filter(Boolean),...market.map(l=>[l.city,l.state].filter(Boolean).join(' · ')||l.location||l.resort_name).filter(Boolean)])].slice(0,8);
 const contributorMap = new Map();
 posts.forEach(p=>{if(!p.profiles?.full_name)return;const key=p.author_id;const row=contributorMap.get(key)||{name:p.profiles.full_name,username:p.profiles.username,avatar:p.profiles.avatar_url,points:0,posts:0};row.points+=Number(p.likes||0)*2+(p.comments?.length||0)*3;row.posts++;contributorMap.set(key,row)});
 const topContributors=[...contributorMap.values()].sort((a,b)=>b.points-a.points).slice(0,3);
 const contextualOffersMarkup = post => {
  if(!market.length)return '';
  const postText=[post.location,post.content,resorts.find(r=>r.id===post.resort_id)?.name].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR');
  const related=market.filter(l=>(post.resort_id&&l.resort_id===post.resort_id)||(postText&&[l.resort_name,l.city,l.state,l.location].filter(Boolean).some(v=>postText.includes(String(v).toLocaleLowerCase('pt-BR'))))).slice(0,2);
  if(!related.length)return '';
  return '<section class="club-context-offers"><div><span>✦ OPORTUNIDADES RELACIONADAS</span><b>Talvez combine com esta publicação</b></div><div class="club-context-offer-list">'+related.map(l=>'<button type="button" data-listing="'+esc(l.listing_id)+'"><span>'+(l.cover_url?'<img loading="lazy" src="'+esc(l.cover_url)+'" alt="">':'✧')+'</span><strong>'+esc(l.title||l.resort_name||'Ver oportunidade')+'</strong><small>'+esc([l.resort_name,l.city,l.state].filter(Boolean).join(' · ')||l.location||'Detalhes no anúncio')+'</small><em>Ver oferta ↗</em></button>').join('')+'</div></section>';
 };

 const flashMarkup = market.length ? market.slice(0,3).map(l=>'<article class="clubs-flash-card"><div class="clubs-flash-photo">'+(l.cover_url?'<img loading="lazy" src="'+esc(l.cover_url)+'" alt="Foto de '+esc(l.resort_name||l.title)+'">':'<span>✦</span>')+'</div><div class="clubs-flash-info"><span class="clubs-live-tag">● OPORTUNIDADE ATIVA</span><b>'+esc(l.title||l.resort_name||'Semana disponível')+'</b><small>'+esc([l.resort_name,l.city,l.state].filter(Boolean).join(' · ')||l.location||'Destino a confirmar')+'</small><small>'+(l.available_from&&l.available_to?date(l.available_from)+' – '+date(l.available_to):'Período informado no anúncio')+'</small><button type="button" class="btn blue sm" data-listing="'+esc(l.listing_id)+'">Ver oportunidade ↗</button></div></article>').join('') : '<div class="clubs-empty-state">'+(user?'Nenhuma vaga relâmpago ativa agora. Quando um cotista publicar uma oportunidade, ela aparece aqui.':'Entre na comunidade para acompanhar as oportunidades ativas do marketplace.')+'</div>';
 const pulseMarkup='<section class="clubs-command-center"><div class="clubs-command-head"><div><span class="eyebrow">SWAPSTAY · LIVE COMMUNITY</span><h2>O mundo está se encontrando.</h2><p>Conversas, oportunidades e viajantes em movimento — em um só lugar.</p></div><div class="clubs-live-indicator"><i></i> PULSO DA COMUNIDADE</div></div><div class="clubs-pulse-stats"><div><b>'+clubs.length+'</b><span>Clubs ativos</span></div><div><b>'+[...clubCounts.values()].reduce((a,b)=>a+b,0)+'</b><span>Participações</span></div><div><b>'+posts.length+'</b><span>Histórias e conversas</span></div><div><b>'+market.length+'</b><span>Ofertas visíveis</span></div></div><div class="clubs-command-grid"><section class="clubs-radar"><div class="clubs-module-heading"><div><span>✧ MAPA GLOBAL SWAPSTAY</span><h3>Destinos em movimento</h3></div><small>Catálogo + comunidade</small></div><p class="clubs-map-status" id="clubs-map-status">Preparando o mapa de destinos…</p><div id="clubs-world-map" role="region" aria-label="Mapa global de destinos do SwapStay"></div><div class="clubs-map-legend"><span><i></i> Destinos no catálogo</span><span><i class="has-offers"></i> Destinos com ofertas ativas</span></div><div id="clubs-map-list" class="clubs-map-list" aria-label="Lista acessível de destinos"></div>'+(destinationPulse.length?'<div class="clubs-destination-pills" style="margin-top:10px">'+destinationPulse.map((place,i)=>'<button type="button" data-destination-filter="'+esc(place)+'"><span>'+['🌊','🏔️','🌴','✈️'][i%4]+'</span>'+esc(place)+'</button>').join('')+'</div>':'<div class="clubs-empty-state" style="margin-top:10px">As conversas e experiências públicas aparecerão no radar conforme a comunidade compartilhar destinos.</div>')+'</section>><section class="clubs-leaderboard"><div class="clubs-module-heading"><div><span>✦ RECONHECIMENTO DA COMUNIDADE</span><h3>Contribuições em destaque</h3></div><small>Por curtidas e comentários</small></div>'+(topContributors.length?'<div class="clubs-top-people">'+topContributors.map((p,i)=>'<div class="clubs-top-person"><span class="clubs-rank">'+(i+1)+'</span>'+(p.avatar?'<img src="'+esc(p.avatar)+'" alt="">':'<i>'+esc((p.name||'V')[0])+'</i>')+'<div><b>'+esc(p.name)+'</b><small>@'+esc(p.username||'viajante')+' · '+p.posts+' publicação(ões)</small></div><strong>'+p.points+' pts</strong></div>').join('')+'</div>':'<div class="clubs-empty-state">As contribuições mais úteis ganham destaque aqui. Compartilhe uma dica para inaugurar o ranking.</div>')+'</section></div><section class="clubs-flash-section"><div class="clubs-module-heading"><div><span>⚡ FLASH SWAPS</span><h3>Oportunidades que merecem atenção</h3></div><button type="button" class="btn light sm" data-page="explore">Ver marketplace ↗</button></div><div class="clubs-flash-grid">'+flashMarkup+'</div></section></section>';
 const directoryResults=await Promise.allSettled([
  sb.from('vacation_clubs').select('id,slug,name,operator,home_resort_id,city,state,program_type,exchange_network,official_url,source_url,status,description').eq('status','active').order('name'),
  sb.from('resort_exchange_affiliations').select('resort_id,network,resort_code,affiliation_status,source_url'),
  sb.from('vacation_club_resorts').select('vacation_club_id,resort_id,relationship_type').eq('status','active')
 ]);
 const [vacationClubResult,exchangeDirectoryResult,clubResortResult]=directoryResults.map(result=>result.status==='fulfilled'?result.value:{data:[],error:result.reason});
 const vacationDirectory=vacationClubResult.error?[]:(vacationClubResult.data||[]);
 const exchangeDirectory=exchangeDirectoryResult.error?[]:(exchangeDirectoryResult.data||[]);
 const clubResortRows=clubResortResult.error?[]:(clubResortResult.data||[]);
 const clubResortMap=new Map();clubResortRows.forEach(x=>{const arr=clubResortMap.get(x.vacation_club_id)||[];arr.push(x.resort_id);clubResortMap.set(x.vacation_club_id,arr)});
 const resortById=new Map(resorts.map(r=>[r.id,r]));
 const vacationDirectoryMarkup='<section class="ss-vacation-directory"><div class="ss-vacation-directory-head"><div><span>UNIVERSO DAS FÉRIAS COMPARTILHADAS</span><h2>Clubes de férias e redes de intercâmbio</h2><p>Conheça programas de férias, empreendimentos e redes que ampliam as possibilidades de troca.</p></div><b>'+vacationDirectory.length+' programas mapeados</b></div><div class="ss-vacation-club-grid">'+vacationDirectory.map(v=>{const home=resortById.get(v.home_resort_id),related=(clubResortMap.get(v.id)||[]).map(id=>resortById.get(id)?.name).filter(Boolean);return '<article class="ss-vacation-club-card"><div class="ss-vacation-club-icon">✦</div><div class="ss-vacation-club-meta">'+esc(v.program_type)+(v.exchange_network?' · '+esc(v.exchange_network):'')+'</div><h3>'+esc(v.name)+'</h3><small>'+esc([v.operator,v.city,v.state].filter(Boolean).join(' · '))+'</small><p>'+esc(v.description||'Programa de férias compartilhadas.')+'</p>'+(home?'<small>Empreendimento-base: '+esc(home.name)+'</small>':'')+(related.length?'<div class="ss-vacation-club-resorts"><b>'+related.length+' empreendimentos vinculados</b><small>'+related.slice(0,4).map(esc).join(' · ')+(related.length>4?' · +'+(related.length-4)+' outros':'')+'</small></div>':'')+'<a href="'+esc(v.official_url)+'" target="_blank" rel="noopener noreferrer">Conhecer programa ↗</a></article>'}).join('')+'</div><div class="ss-exchange-directory"><div><b>Redes de intercâmbio</b><p>'+exchangeDirectory.length+' vínculos cadastrados nesta primeira etapa (25 RCI e 25 Interval). O diretório oficial da RCI indica 258 resorts no Brasil. Nosso catálogo ainda é parcial (45 vínculos RCI e 25 Interval) e pode não refletir todas as afiliações vigentes. Consulte as redes para confirmar elegibilidade e disponibilidade.</p></div><div class="ss-exchange-links"><a href="https://www.rci.com/resort-directory/resort-directory/list-view" target="_blank" rel="noopener noreferrer">RCI · Diretório de afiliados ↗</a><a href="https://www.intervalworld.com/web/cs?a=1502&areaCode=912&areaName=Brazil" target="_blank" rel="noopener noreferrer">Interval International · Brasil ↗</a></div></div><div class="ss-affiliated-resorts"><div class="ss-affiliated-head"><div><b>Resorts encontrados nas redes</b><small>Pesquise por nome, destino ou código de intercâmbio.</small></div><input id="ssAffiliatedResortSearch" placeholder="Buscar resort, cidade ou código…"></div><div class="ss-affiliated-filters"><button type="button" data-affiliation-filter="all" class="active">Todos</button><button type="button" data-affiliation-filter="RCI">RCI</button><button type="button" data-affiliation-filter="Interval International">Interval</button></div><div class="ss-affiliated-resorts-grid">'+exchangeDirectory.map(a=>{const resort=resortById.get(a.resort_id);if(!resort)return '';return '<a class="ss-affiliated-resort" data-affiliation-network="'+esc(a.network)+'" data-affiliation-search="'+esc([resort.name,resort.city,resort.state,a.resort_code,a.network].filter(Boolean).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())+'" href="'+esc(a.source_url)+'" target="_blank" rel="noopener noreferrer"><span>'+esc(a.network==='RCI'?'RCI':'INTERVAL')+'</span><b>'+esc(resort.name)+'</b><small>'+esc([resort.city,resort.state].filter(Boolean).join(' · '))+' · '+esc(a.resort_code||'Código não informado')+'</small></a>'}).join('')+'</div></div></section>';
 if(page!=='community'||current!==feedRequest)return;
 $('main').innerHTML='<div class="social-shell ss-social-feed"><div class="social-topline"><div><span class="eyebrow">SWAPSTAY · COMUNIDADE</span><h1>Feed de viagens</h1></div><div class="social-top-actions"><button class="icon-action" data-page="notifications" title="Notificações" aria-label="Notificações">'+navIcon('bell')+''+(unread?'<i>'+unread+'</i>':'')+'</button><button class="icon-action" data-page="chat" title="Mensagens" aria-label="Mensagens">'+navIcon('messages-square')+'</button><button class="icon-action" data-page="socialsearch" aria-label="Pesquisar viajantes" title="Pesquisar">'+navIcon('search')+'</button><button class="btn blue ss-feed-create" data-newpost>＋ Publicar</button></div></div>'+'<div class="social-columns"><section class="social-feed"><button type="button" class="ss-feed-refresh btn light block" id="feedRefreshNotice" hidden>Novidades na comunidade · Atualizar feed</button><div class="stories-panel"><div class="row"><div><b>Stories</b><div class="muted small">O que está acontecendo na comunidade</div></div><span class="pill blue">'+(sr.error?'Indisponível':stories.length+' ativos')+'</span></div><div class="stories-row">'+(user?'<button class="story-bubble add-story" data-newstory><span>＋</span><small>Novo story</small></button>':'')+(sr.error?'<button class="btn light sm" data-page="community">Stories indisponíveis · Tentar de novo</button>':storyMarkup||'<span class="muted small">Ainda não há stories hoje.</span>')+'</div></div><div class="composer card">'+(user?'<div class="feedhead"><div class="avatar">'+esc((profile?.full_name||'V')[0])+'</div><div class="who"><b>Olá, '+esc((profile?.full_name||'viajante').split(' ')[0])+'! O que vamos compartilhar?</b><div class="muted small">Publique uma dica, foto ou experiência.</div></div></div><textarea id="quickpost" class="input" rows="3" maxlength="1500" placeholder="Escreva uma legenda... use @ para marcar pessoas e # para hashtags"></textarea>'+'<label class="swap-post-club">Publicar em um Club (opcional)<select id="quickpostclub" class="input"><option value="">Feed geral da comunidade</option>'+clubs.filter(x=>myClubIds.has(x.id)).map(x=>'<option value="'+x.id+'">'+esc(x.emoji+' '+x.name)+'</option>').join('')+'</select></label>'+'<div class="formgrid" style="margin-top:9px"><input id="quickpostlocation" class="input" maxlength="120" placeholder="📍 Adicionar localização (cidade, resort ou lugar)"><input id="quickpostmentions" class="input" maxlength="500" placeholder="Marcar pessoas: @usuario, @usuario"></div><div class="muted small" style="margin-top:5px">Marque perfis pelo @ e adicione a localização da publicação.</div><div class="community-prompts" style="display:flex;gap:7px;flex-wrap:wrap;margin:10px 0"><span class="muted small" style="align-self:center">Inspire a comunidade:</span><button type="button" class="btn light sm" data-community-prompt="Uma dica que gostaria de ter recebido antes de visitar este destino:">✦ Dica de viagem</button><button type="button" class="btn light sm" data-community-prompt="Minha experiência com este resort ou semana de multipropriedade:">▦ Experiência real</button><button type="button" class="btn light sm" data-community-prompt="O lugar que ainda sonho conhecer e por quê:">♡ Meu próximo sonho</button></div><div id="postPreview" class="post-upload-preview post-preview-media"><div class="post-preview-empty">Sua prévia aparecerá aqui quando adicionar uma foto ou vídeo.</div></div><div class="composer-footer"><label class="muted small" style="cursor:pointer">＋ Fotos e vídeos <input id="quickpostfile" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple style="display:none"></label><button class="btn blue" data-publishquick>Publicar ↗</button></div>':'<div class="guest-composer"><div><b>Compartilhe suas viagens</b></div><button class="btn blue" data-authopen>Criar conta grátis</button></div>')+'</div><div class="feed-toolbar"><div><b>Feed</b><div class="muted small"></div></div><div class="feed-tabs"><button class="active" data-feedfilter="all" aria-pressed="true">Para você</button><button data-feedfilter="following" aria-pressed="false" '+(!user?'disabled':'')+'>Seguindo</button></div></div><div class="feed-search"><input class="input" id="feedsearch" placeholder="Buscar no feed"></div>'+(user?'<details class="feed-preferences"><summary>⚙ Personalizar meu feed</summary><div class="feed-preferences-grid"><label>Destinos e regiões<input class="input" id="feedprefdest" placeholder="Ex.: Fortaleza, Porto Seguro, Nordeste" value="'+esc(prefDest.join(', '))+'"></label><label>Interesses e tipos de viagem<input class="input" id="feedprefinterest" placeholder="Ex.: praia, família, luxo, parques" value="'+esc(prefInterests.join(', '))+'"></label><label>Resorts que gosto<input class="input" id="feedprefresort" placeholder="Nomes dos resorts separados por vírgula" value="'+esc(prefResorts.join(', '))+'"></label><button class="btn blue" data-saveinterests>Salvar preferências</button></div></details>':'')+'<div id="socialposts">'+(posts.map(p=>'<article class="post-card" id="post-'+p.id+'" data-posttext="'+esc([p.content,p.location,p.profiles?.full_name,p.profiles?.username,...(p.hashtags||[])].join(' ').toLowerCase())+'" data-postfollowing="'+(p.following?'true':'false')+'" data-postid="'+p.id+'" data-clubid="'+(p.club_id||'')+'"><span class="feed-reason" style="display:block;font-size:11px;font-weight:600;color:#63738b;margin:0 0 7px">✦ '+esc(p.reason||'Para você')+'</span><div class="feedhead">'+(p.profiles?.avatar_url?'<img src="'+esc(p.profiles.avatar_url)+'" alt="" class="post-avatar">':'<div class="avatar">'+esc((p.profiles?.full_name||'U')[0])+'</div>')+'<div class="who"><button type="button" class="ss-post-author" data-publicprofile="'+esc(p.author_id)+'">'+esc(p.profiles?.full_name||'Viajante')+'</button><div class="muted small">@'+esc(p.profiles?.username||'viajante')+' · '+new Date(p.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</div></div>'+(user&&p.author_id!==user.id?'<button class="btn light sm" data-follow="'+p.author_id+'" data-following="'+p.following+'">'+(p.following?'Seguindo':'＋ Seguir')+'</button>':'')+'</div>' +postMediaMarkup(p)+'<div class="post-actions"><button data-like="'+p.id+'" data-liked="'+p.liked+'" aria-pressed="'+p.liked+'" aria-label="'+(p.liked?'Descurtir':'Curtir')+' publicação" '+(!user?'data-authrequired="true"':'')+'><strong>'+(p.liked?'♥':'♡')+'</strong> '+p.likes+' curtidas</button><button data-comment="'+p.id+'" '+(!user?'data-authrequired="true"':'')+'>◯ '+p.comments.length+' comentários</button>'+(user&&p.author_id!==user.id?'<button data-messageuser="'+p.author_id+'">↗ Mensagem</button>':'')+'<button data-postsave="'+p.id+'" data-saved="'+p.saved+'" aria-pressed="'+p.saved+'">'+(p.saved?'★ Salvo':'☆ Salvar')+'</button><button data-postmenu="'+p.id+'" aria-label="Mais opções da publicação">⋯</button><button data-sharepost="'+p.id+'">↗ Compartilhar</button></div><div class="posttext">'+esc(p.content||'')+'</div>'+(p.location?'<div class="muted small" style="margin:-8px 0 12px">📍 '+esc(p.location)+'</div>':'')+'<button class="ss-post-open" data-profilepost="'+p.id+'">Ver publicação e comentários</button>'+contextualOffersMarkup(p)+(p.comments.slice(-2).map(c=>'<p class="comment-line"><b>'+esc(c.profiles?.full_name||'Viajante')+'</b> '+esc(c.content)+'</p>').join(''))+'</article>').join('')||(pr.error?'<div class="empty-feed" role="alert"><h3>Não foi possível carregar as publicações.</h3><p>Tente novamente quando a conexão estiver estável.</p><button class="btn blue" data-page="community">Recarregar feed</button></div>':'<div class="empty-feed"><div class="empty-icon">✦</div><h3>A comunidade começa com você.</h3><p>Publique a primeira história e inspire outros viajantes.</p>'+(user?'<button class="btn blue" data-newpost>＋ Fazer primeira publicação</button>':'<button class="btn blue" data-authopen>Criar conta e participar</button>')+'</div>'))+'</div><div id="feedNoMatches" class="empty-feed" hidden><h3>Nenhuma publicação encontrada.</h3><p>Altere a pesquisa ou o filtro.</p></div><button type="button" id="feedShowMore" class="btn light block" hidden>Ver mais publicações</button></section><aside class="social-aside"><div class="aside-card"><div class="aside-heading"><b>Sugestões para seguir</b><span class="muted small">Pessoas</span></div><input class="input people-search" id="peopleSearch" placeholder="Buscar viajantes...">'+(peopleMarkup||'<p class="muted small">Novos viajantes aparecerão aqui.</p>')+'<button class="text-link" data-page="explore">Descobrir destinos e pessoas ↗</button></div><div class="aside-card"><div class="aside-heading"><b>Mensagens</b><button class="text-link" data-page="chat">Ver todas</button></div>'+(chatMarkup||'<p class="muted small">'+(user?'Suas conversas aparecerão aqui.':'Entre para conversar com viajantes.')+'</p>')+'</div><div class="aside-card discover-card"><span class="eyebrow">VIAJE MAIS</span><h3>Encontre sua próxima estadia.</h3><p class="muted small">Explore oportunidades de aluguel e troca de semanas.</p><button class="btn blue block" data-page="explore">Explorar marketplace</button><div class="aside-shortcuts"><button data-page="weeks">Minhas semanas</button><button data-page="trips">Minhas viagens</button><button data-page="profile">Meu perfil</button></div></div></aside></div></div>'+'<section class="swap-clubs-panel"><div class="swap-clubs-heading"><div><span class="home-overline">SUA COMUNIDADE, SEU LUGAR</span><h2>Encontre sua turma de viagem</h2><p>Entre em conversas que continuam mesmo quando você está em casa.</p></div><span class="swap-clubs-mark">✦ CLUBS</span></div>'+clubDiscoveryMarkup+'<div class="swap-daily-card"><div class="swap-daily-icon">☀️</div><div class="swap-daily-copy"><span>DESAFIO DO DIA · '+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'})+'</span><b>'+esc(dailyPrompt)+'</b><small>Uma pergunta nova todos os dias para inspirar histórias e conexões.</small><small class="swap-challenge-progress">'+(challengeDone?'✓ Missão de hoje concluída':challengeStreak+' dia(s) seguidos de participação')+'</small></div><button class="btn blue" type="button" data-daily-challenge '+(challengeDone?'disabled':'')+'>'+(challengeDone?'Concluído ✓':'Responder ↗')+'</button></div><div class="swap-clubs-grid">'+clubs.map(club=>'<article class="swap-club-card" style="--club-accent:'+esc(club.accent||'#17549b')+'"><div class="swap-club-top"><span class="swap-club-emoji">'+esc(club.emoji||'✈')+'</span><span class="swap-club-count">'+(clubCounts.get(club.id)||0)+' membros</span></div><h3>'+esc(club.name)+'</h3><p>'+esc(club.description)+'</p>'+(()=>{const offers=clubOffersById.get(club.id)||[];return offers.length?'<div class="swap-club-offer-preview"><span class="swap-club-offer-kicker">OPORTUNIDADES COMPATÍVEIS</span>'+offers.slice(0,2).map(o=>'<button type="button" class="swap-club-offer" data-listing="'+esc(o.listing_id)+'">'+offerPhoto(o,true)+'<span><b>'+esc(o.title||o.resort_name||'Oportunidade')+'</b><small>'+esc([o.city,o.state].filter(Boolean).join(' · ')||o.location||'Ver detalhes')+'</small></span><em>↗</em></button>').join('')+'</div>':''})()+'<div class="swap-club-actions">'+(user?(myClubIds.has(club.id)?'<button type="button" class="btn light sm" data-club-leave="'+club.id+'">✓ Participando · Sair</button><button type="button" class="swap-club-discuss" data-club-notify="'+club.id+'" data-enabled="'+((memberQuery.data||[]).find(x=>x.club_id===club.id)?.notification_opt_in?'true':'false')+'">Avisos '+((memberQuery.data||[]).find(x=>x.club_id===club.id)?.notification_opt_in?'ligados':'desligados')+'</button>':'<button type="button" class="btn blue sm" data-club-join="'+club.id+'">Entrar grátis ↗</button>'):'<button type="button" class="btn blue sm" data-authopen>Participar grátis ↗</button>')+'<button type="button" class="swap-club-discuss" data-club-discuss="'+club.id+'" data-club-name="'+esc(club.name)+'" data-club-description="'+esc(club.description||'')+'" data-club-emoji="'+esc(club.emoji||'✈')+'" data-club-member="'+myClubIds.has(club.id)+'">Abrir Club ↗</button></div></article>').join('')+'</div></section>'+vacationDirectoryMarkup+pulseMarkup+'<section class="travel-hero"><div class="travel-hero-copy"><span class="travel-kicker">O MUNDO É SEU PARA COMPARTILHAR</span><h2>Não é só sobre<br>onde você vai.<br><em>É sobre o que vive.</em></h2><p>Descubra lugares especiais, encontre pessoas que amam viajar e transforme suas semanas em novas experiências.</p><div class="travel-hero-actions"><button class="btn hero-primary" data-page="explore">Encontrar minha próxima viagem <span>↗</span></button><button class="hero-secondary" data-page="weeks">Conhecer as trocas</button></div><div class="travel-proof"><span>✦</span> Alugue · Troque · Compartilhe</div></div><div class="travel-hero-art" aria-hidden="true"><div class="hero-photo hero-photo-main"></div><div class="hero-photo hero-photo-small"></div><div class="hero-stamp"><b>SS</b><small>travel<br>community</small></div><div class="hero-caption"><span>✦ DESTINOS QUE INSPIRAM</span><b>Seu próximo capítulo começa aqui.</b></div></div></section><section class="home-resort-showcase"><div class="showcase-heading"><div><span class="eyebrow">DESTINOS QUE VALEM A VIAGEM</span><h2>Inspire-se nos melhores lugares do Brasil.</h2><p class="muted">Uma seleção visual de hotéis e resorts para descobrir sua próxima experiência.</p></div><button class="btn blue" data-page="explore">Ver todos os destinos ↗</button></div><div class="showcase-grid">'+(pickBrazilRegionalResorts(resorts.filter(r=>r.is_catalog&&r.country==='Brasil')).map(r=>{const isBeach=/beach gav/i.test(r.name);const cover=isBeach?'https://media.omnibees.com/Images/52940/Property/570x428/5362537.jpg':r.cover_url;const fallback='https://media.omnibees.com/Images/52940/Property/570x428/5362532.jpg';return '<button class="showcase-resort" data-resort="'+r.id+'"><img '+(isBeach?'loading="eager" fetchpriority="high"':'loading="lazy"')+' src="'+esc(cover)+'" '+(isBeach?'onerror="this.onerror=null;this.src=\''+fallback+'\'"':'')+' alt="Foto de '+esc(r.name)+'"><span class="showcase-shade"></span><span class="showcase-copy"><small>'+esc([r.city,r.state].filter(Boolean).join(' · '))+'</small><b>'+esc(r.name)+'</b><span>Conhecer resort →</span></span></button>'}).join('')||'<div class="muted small">Os destinos em destaque serão exibidos assim que o catálogo carregar.</div>')+'</div></section>';
 const feed=$('socialposts');
 if(feed){
  feed.querySelectorAll('.post-actions').forEach(actions=>{
   const icons={'data-like':'heart','data-comment':'message-circle','data-messageuser':'messages-square','data-sharepost':'plane','data-postsave':'star'};
   for(const [attr,icon] of Object.entries(icons)){
    const button=actions.querySelector('['+attr+']');if(!button)continue;
    const label=button.textContent.replace(/^[^a-zA-Z0-9À-ÿ]+/,'');
    button.title=label;
    if(!button.hasAttribute('aria-label'))button.setAttribute('aria-label',label);
    button.innerHTML=navIcon(icon)+(attr==='data-like'||attr==='data-comment'?'<span>'+esc(label.split(' ')[0])+'</span>':'');
   }
  });
  feed.addEventListener('dblclick',event=>{
   if(!event.target.matches('img.post-media'))return;
   const button=event.target.closest('.post-card')?.querySelector('[data-like]');
   if(button&&!button.disabled&&button.dataset.liked!=='true')button.click();
  });
  feed.addEventListener('error',event=>{
   const media=event.target;
   if(!media.matches?.('.post-media'))return;
   const message=document.createElement('span');message.className='post-media ss-no-media';message.textContent='Mídia indisponível';
   media.replaceWith(message);
  },true);
 }
 renderClubsWorldMap().catch(mapError=>console.warn('Mapa Clubs:',mapError));
  const affiliationSearch=$('ssAffiliatedResortSearch');let activeAffiliationFilter='all';
  const applyAffiliationFilter=()=>{const q=(affiliationSearch?.value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();document.querySelectorAll('.ss-affiliated-resort').forEach(card=>{const networkOk=activeAffiliationFilter==='all'||card.dataset.affiliationNetwork===activeAffiliationFilter;card.hidden=!(networkOk&&(!q||card.dataset.affiliationSearch.includes(q)))});document.querySelectorAll('[data-affiliation-filter]').forEach(btn=>btn.classList.toggle('active',btn.dataset.affiliationFilter===activeAffiliationFilter))};
  affiliationSearch?.addEventListener('input',applyAffiliationFilter);document.querySelectorAll('[data-affiliation-filter]').forEach(btn=>btn.addEventListener('click',()=>{activeAffiliationFilter=btn.dataset.affiliationFilter;applyAffiliationFilter()}));
 const mentionInputs=[$('quickpost'),$('quickpostmentions')].filter(Boolean);let mentionActive=null,mentionTimer=null;const mentionLayer=document.createElement('div');mentionLayer.className='mention-suggestions';mentionLayer.id='swapMentionSuggestions';mentionLayer.hidden=true;const mentionAnchor=$('quickpostmentions')||$('quickpost');mentionAnchor?.insertAdjacentElement('afterend',mentionLayer);const hideMentions=()=>{mentionLayer.hidden=true;mentionLayer.innerHTML=''};const searchMentions=async input=>{const caret=input.selectionStart??input.value.length,before=input.value.slice(0,caret),match=before.match(/(?:^|\s)@([a-zA-Z0-9._]{1,30})$/);if(!match){hideMentions();return}const term=match[1].replace(/[^a-zA-Z0-9._]/g,'');if(!term){hideMentions();return}mentionActive=input;const result=await sb.from('profiles').select('id,full_name,username,avatar_url').ilike('username',term+'%').order('username').limit(8);if(result.error){hideMentions();return}if(mentionActive!==input)return;const rows=(result.data||[]).filter(p=>p.id!==user?.id);mentionLayer.innerHTML=rows.map(p=>'<button type="button" class="mention-suggestion" data-mentionpick="'+esc(p.username)+'">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="'+esc(p.full_name||p.username||'Foto do viajante')+'">':'<span class="mention-avatar">'+esc((p.full_name||p.username||'U')[0])+'</span>')+'<span><b>'+esc(p.full_name||p.username)+'</b><small>@'+esc(p.username)+'</small></span></button>').join('')||'<div class="mention-empty">Nenhum perfil encontrado com esse @.</div>';mentionLayer.hidden=false};mentionInputs.forEach(input=>input.addEventListener('input',()=>{clearTimeout(mentionTimer);mentionTimer=setTimeout(()=>searchMentions(input),180)}));mentionInputs.forEach(input=>input.addEventListener('keydown',e=>{if(e.key==='Escape')hideMentions()}));mentionLayer.addEventListener('click',e=>{const choice=e.target.closest('[data-mentionpick]');if(!choice||!mentionActive)return;const input=mentionActive,caret=input.selectionStart??input.value.length,before=input.value.slice(0,caret),after=input.value.slice(caret),token=before.match(/(?:^|\s)@([a-zA-Z0-9._]{1,30})$/);if(!token)return;const start=caret-token[0].length+(token[0].startsWith(' ')?1:0);input.value=input.value.slice(0,start)+'@'+choice.dataset.mentionpick+' '+after;input.focus();const pos=start+choice.dataset.mentionpick.length+2;input.setSelectionRange(pos,pos);hideMentions()});const locationInput=$('quickpostlocation');if(locationInput)attachPhotonAutocomplete(locationInput);const postCaption=$('quickpost');if(postCaption)attachEmojiPicker(postCaption);
const addStoryButton=document.querySelector('.add-story');if(addStoryButton)addStoryButton.onclick=e=>{e.preventDefault();e.stopPropagation();newStoryModal()};const publishButton=document.querySelector('.composer-footer [data-publishquick]');if(publishButton)publishButton.addEventListener('click',event=>{event.preventDefault();void handleSubmit(event,'community',publishButton)});const postFileInput=$('quickpostfile');if(postFileInput)postFileInput.onchange=()=>{const incoming=Array.from(postFileInput.files||[]);if(selectedPostFiles.length+incoming.length>10)toast('Você pode selecionar até 10 mídias por publicação.');selectedPostFiles=[...selectedPostFiles,...incoming].slice(0,10);postFileInput.value='';renderPostPreview()};

 const clubCardNodes=[...document.querySelectorAll('.swap-club-card')];
 clubCardNodes.forEach((card,index)=>{
  const club=clubs[index];if(!club)return;
  const assigned=clubCategoriesById.get(club.id)||[];
  const slugs=assigned.map(item=>item.slug),families=[...new Set(assigned.map(item=>item.family))];
  card.dataset.clubCategories=slugs.join(' ');
  card.dataset.clubFamilies=families.join(' ');
  card.dataset.clubSearch=[club.name,club.description,...assigned.map(item=>item.name)].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(assigned.length){const tags=document.createElement('div');tags.className='swap-club-category-tags';assigned.sort((a,b)=>Number(b.is_primary)-Number(a.is_primary)).forEach(item=>{const tag=document.createElement('span');tag.className='swap-club-category-tag'+(item.is_primary?' primary':'');tag.textContent=item.icon+' '+item.name;tags.appendChild(tag)});card.querySelector('h3')?.after(tags)}
 });
 let activeClubFamily='all',activeClubCategory='all';
 const applyClubCategoryFilters=()=>{
  const query=String($('clubCategorySearch')?.value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  let visible=0;
  clubCardNodes.forEach(card=>{
   const familyOk=activeClubFamily==='all'||card.dataset.clubFamilies.split(' ').includes(activeClubFamily);
   const categoryOk=activeClubCategory==='all'||card.dataset.clubCategories.split(' ').includes(activeClubCategory);
   const searchOk=!query||(card.dataset.clubSearch||'').includes(query);
   card.hidden=!(familyOk&&categoryOk&&searchOk);if(!card.hidden)visible++;
  });
  document.querySelectorAll('button[data-club-family]').forEach(button=>button.classList.toggle('active',button.dataset.clubFamily===activeClubFamily));
  document.querySelectorAll('button[data-club-category]').forEach(button=>button.classList.toggle('active',button.dataset.clubCategory===activeClubCategory));
  document.querySelectorAll('button[data-club-category]').forEach(button=>{button.hidden=activeClubFamily!=='all'&&button.dataset.categoryFamily!==activeClubFamily});
  const status=$('clubCategoryStatus');if(status)status.textContent=visible+' de '+clubs.length+' Clubs · '+categories.length+' categorias disponíveis';
  const empty=$('clubCategoryEmpty');if(empty)empty.hidden=visible!==0;
 };
 document.querySelectorAll('button[data-club-family]').forEach(button=>button.addEventListener('click',()=>{activeClubFamily=button.dataset.clubFamily;if(activeClubCategory!=='all'&&categories.find(c=>c.slug===activeClubCategory)?.family!==activeClubFamily)activeClubCategory='all';applyClubCategoryFilters()}));
 document.querySelectorAll('button[data-club-category]').forEach(button=>button.addEventListener('click',()=>{if(button.disabled)return;activeClubCategory=activeClubCategory===button.dataset.clubCategory?'all':button.dataset.clubCategory;const category=categories.find(c=>c.slug===activeClubCategory);if(category)activeClubFamily=category.family;applyClubCategoryFilters()}));
 $('clubCategorySearch')?.addEventListener('input',applyClubCategoryFilters);
 $('clubCategoryClear')?.addEventListener('click',()=>{if($('clubCategorySearch'))$('clubCategorySearch').value='';activeClubFamily='all';activeClubCategory='all';applyClubCategoryFilters()});
 applyClubCategoryFilters();
 
 document.querySelectorAll('[data-club-join]').forEach(btn=>btn.addEventListener('click',()=>joinClubFromButton(btn,myClubIds)));
 document.querySelectorAll('[data-club-notify]').forEach(btn=>btn.addEventListener('click',async()=>{if(!user)return;const next=btn.dataset.enabled!=='true';btn.disabled=true;const r=await sb.from('swapstay_club_members').update({notification_opt_in:next}).eq('club_id',btn.dataset.clubNotify).eq('user_id',user.id);if(r.error){btn.disabled=false;err(r.error);return}toast(next?'Avisos deste Club ativados.':'Avisos deste Club pausados.');await go('community')}));
 document.querySelectorAll('[data-club-leave]').forEach(btn=>btn.addEventListener('click',async()=>{if(!user)return;const r=await sb.from('swapstay_club_members').delete().eq('club_id',btn.dataset.clubLeave).eq('user_id',user.id);if(r.error){err(r.error);return}toast('Você saiu do Club. Pode voltar quando quiser.');await go('community')}));
 document.querySelectorAll('[data-club-discuss]').forEach(btn=>btn.addEventListener('click',event=>{event.stopPropagation();openClubRoom(btn.dataset.clubDiscuss,'feed',{name:btn.dataset.clubName,description:btn.dataset.clubDescription,emoji:btn.dataset.clubEmoji,isMember:myClubIds.has(btn.dataset.clubDiscuss)}).catch(error=>{console.error('Club room:',error);err(error)})}));
 document.querySelector('[data-daily-challenge]')?.addEventListener('click',()=>{const box=$('quickpost');if(!user){openAuth('Entre para responder ao desafio diário.');return}if(box){activeDailyChallenge={date:challengeDate,key:'travel-story-'+((dayKey%7)+7)%7,prompt:dailyPrompt};box.value=dailyPrompt+'\\n\\n';box.focus();box.scrollIntoView({behavior:'smooth',block:'center'})}});
 document.querySelectorAll('[data-destination-filter]').forEach(btn=>btn.addEventListener('click',()=>{const search=$('feedsearch');if(search){search.value=btn.dataset.destinationFilter||'';search.dispatchEvent(new Event('input',{bubbles:true}));$('socialposts')?.scrollIntoView({behavior:'smooth',block:'start'})}}));
 const search=$('feedsearch'),tabs=[...document.querySelectorAll('[data-feedfilter]')];let visibleLimit=12;
 if(search)search.value=oldSearch;
 tabs.forEach(tab=>{const active=tab.dataset.feedfilter===oldFilter&&(!tab.disabled);tab.classList.toggle('active',active);tab.setAttribute('aria-pressed',String(active))});
 if(!tabs.some(t=>t.classList.contains('active'))&&tabs.length){tabs[0].classList.add('active');tabs[0].setAttribute('aria-pressed','true')}
 const normalizeFeed=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const filterFeed=({reset=false}={})=>{
  if(page!=='community'||current!==feedRequest)return;if(reset)visibleLimit=12;
  const q=normalizeFeed(search?.value),filter=tabs.find(t=>t.classList.contains('active'))?.dataset.feedfilter||'all';let matches=0;
  const cards=[...document.querySelectorAll('#socialposts .post-card')];
  cards.forEach(card=>{const match=(!q||normalizeFeed(card.dataset.posttext).includes(q))&&(filter!=='following'||card.dataset.postfollowing==='true');if(match)matches++;card.hidden=!match||matches>visibleLimit;card.style.display=card.hidden?'none':''});
  const empty=$('feedNoMatches');if(empty)empty.hidden=!cards.length||matches>0;
  const more=$('feedShowMore');if(more)more.hidden=matches<=visibleLimit;
 };
 window.__swapstayFilterFeed=()=>filterFeed({reset:true});
 search?.addEventListener('input',window.__swapstayFilterFeed);
 $('feedShowMore')?.addEventListener('click',()=>{visibleLimit+=12;filterFeed()});
 $('feedRefreshNotice')?.addEventListener('click',()=>{if($('quickpost')?.value.trim()||selectedPostFiles.length){toast('Conclua sua publicação antes de atualizar o feed.');return}community().catch(err)});
 filterFeed();
 const people=$('peopleSearch');if(people)people.addEventListener('input',()=>{const q=people.value.toLowerCase();document.querySelectorAll('.suggestion-person').forEach(el=>el.style.display=el.innerText.toLowerCase().includes(q)?'':'none')});if(socialChannel)sb.removeChannel(socialChannel);socialChannel=sb.channel('swapstay-community-live').on('postgres_changes',{event:'INSERT',schema:'public',table:'posts'},()=>{if(page==='community'){if(socialRefreshTimer)clearTimeout(socialRefreshTimer);socialRefreshTimer=setTimeout(()=>{socialRefreshTimer=null;if(page==='community'){const update=$('feedRefreshNotice');if(update)update.hidden=false}},1800)}}).on('postgres_changes',{event:'INSERT',schema:'public',table:'stories'},()=>{if(page==='community'){if(socialRefreshTimer)clearTimeout(socialRefreshTimer);socialRefreshTimer=setTimeout(()=>{socialRefreshTimer=null;if(page==='community'){const update=$('feedRefreshNotice');if(update)update.hidden=false}},1800)}}).on('postgres_changes',{event:'INSERT',schema:'public',table:'comments'},()=>{if(page==='community'){if(socialRefreshTimer)clearTimeout(socialRefreshTimer);socialRefreshTimer=setTimeout(()=>{socialRefreshTimer=null;if(page==='community'){const update=$('feedRefreshNotice');if(update)update.hidden=false}},1800)}}).on('postgres_changes',{event:'*',schema:'public',table:'listings'},()=>{if(page==='community'){if(socialRefreshTimer)clearTimeout(socialRefreshTimer);socialRefreshTimer=setTimeout(()=>{socialRefreshTimer=null;if(page==='community'){const update=$('feedRefreshNotice');if(update)update.hidden=false}},1800)}}).on('postgres_changes',{event:'*',schema:'public',table:'swapstay_club_members'},()=>{if(page==='community'){if(socialRefreshTimer)clearTimeout(socialRefreshTimer);socialRefreshTimer=setTimeout(()=>{socialRefreshTimer=null;if(page==='community'){const update=$('feedRefreshNotice');if(update)update.hidden=false}},1800)}}).subscribe();
}

let storySession=null,storyRequest=0,storyTrigger=null;
function attachStoryControls(isVideo){
 const host=document.querySelector('.story-viewer'),stage=host.querySelector('.story-view-stage');
 const media=stage.querySelector('.story-view-media'),toggle=host.querySelector('[data-play-story]');
 const bar=host.querySelector('.story-progress-track i.current');
 const ctrl=new AbortController(),options={signal:ctrl.signal};
 let remaining=5500,started=0,held=false,swipe=null,paused=false,ready=false;
 const active=()=>host.isConnected&&!ctrl.signal.aborted;
 function indicator(playing){
  toggle.textContent=playing?'Ⅱ':'▶';
  toggle.setAttribute('aria-label',playing?'Pausar story':'Continuar story');
  if(!isVideo)bar.style.animationPlayState=playing?'running':'paused';
 }
 function stop(){
  if(started){remaining=Math.max(0,remaining-performance.now()+started);started=0}
  clearTimeout(storyTimer);storyTimer=null;
  if(isVideo)media.pause();
  indicator(false);
 }
 function resume(){
  if(!active()||held||paused||document.hidden||!ready)return;
  if(isVideo){media.play().catch(()=>{if(active()&&media.paused)indicator(false)});return}
  if(started)return;
  indicator(true);started=performance.now();
  storyTimer=setTimeout(()=>{if(active())storyAdvance(1)},remaining);
 }
 function setPaused(value){paused=value;if(value)stop();else resume()}
 const observer=new MutationObserver(()=>{if(!host.isConnected)dispose()});
 function dispose(){
  if(ctrl.signal.aborted)return;
  ctrl.abort();observer.disconnect();stop();
  if(storySession?.dispose===dispose)storySession=null;
 }
 storySession={dispose,setPaused};
 observer.observe($('modalroot'),{childList:true});
 toggle.onclick=()=>setPaused(isVideo?!media.paused:!paused);
 indicator(false);
 const failed=()=>{
  if(!active())return;
  stop();toggle.hidden=true;
  const message=document.createElement('p');
  message.setAttribute('role','status');message.className='story-unavailable';
  message.textContent='Mídia indisponível. Avance ou feche o story.';
  media.replaceWith(message);
 };
 media.addEventListener('error',failed,{...options,once:true});
 if(isVideo){
  ready=true;bar.style.animation='none';
  media.addEventListener('timeupdate',()=>{if(media.duration>0)bar.style.transform='scaleX('+media.currentTime/media.duration+')'},options);
  media.addEventListener('playing',()=>{paused=false;indicator(true)},options);
  media.addEventListener('pause',()=>indicator(false),options);
  media.addEventListener('ended',()=>{if(active())storyAdvance(1)},options);
  resume();
 }else{
  const loaded=()=>{ready=true;resume()};
  if(media.complete){if(media.naturalWidth)loaded();else failed()}
  else media.addEventListener('load',loaded,{...options,once:true});
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else resume()},options);
 host.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,video')||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();storyAdvance(e.key==='ArrowRight'?1:-1)}
 },options);
 host.tabIndex=-1;host.focus({preventScroll:true});
 stage.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||isVideo&&e.clientY>stage.getBoundingClientRect().bottom-60)return;
  swipe={x:e.clientX,y:e.clientY,id:e.pointerId};
  held=true;if(isVideo&&media.paused)paused=true;
  stop();
 },options);
 function release(e){
  if(!swipe||e.pointerId!==swipe.id)return;
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  swipe=null;held=false;
  if(e.type==='pointerup'&&Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.3){
   storyAdvance(dx<0?1:-1);return;
  }
  resume();
 }
 document.addEventListener('pointerup',release,options);
 document.addEventListener('pointercancel',release,options);
 host.parentElement.onclick=e=>{if(e.target===host.parentElement)closeStoryViewer()};
}

function closeStoryViewer(){storyRequest++;storySession?.dispose();storyTrigger?.focus?.({preventScroll:true});storyTrigger=null;if(storyTimer)clearTimeout(storyTimer);storyTimer=null;storyQueue=[];storyIndex=0;$('modalroot').innerHTML=''}

function storyAdvance(step){if(storyTimer)clearTimeout(storyTimer);storyTimer=null;const next=storyIndex+step;if(next<0){storyIndex=0;renderStoryViewer();return}if(next>=storyQueue.length){closeStoryViewer();return}storyIndex=next;renderStoryViewer()}

function renderStoryViewer(){storySession?.dispose();const story=storyQueue[storyIndex];if(!story){closeStoryViewer();return}if(user&&story.author_id!==user.id)sb.from('story_views').insert({story_id:story.id,viewer_id:user.id}).then(r=>{if(r.error&&r.error.code!=='23505')console.warn('Visualização indisponível')});const isVideo=story.media_type==='video';const media=isVideo?'<video class="story-view-media" src="'+esc(story.media_url)+'" autoplay controls playsinline></video>':'<img class="story-view-media" src="'+esc(story.media_url)+'" alt="Story">';const bars=storyQueue.map((x,i)=>'<span class="story-progress-track"><i class="'+(i<storyIndex?'done':i===storyIndex?'current':'')+'"></i></span>').join('');$('modalroot').innerHTML='<div class="story-viewer-backdrop"><section class="story-viewer" role="dialog" aria-label="Stories" aria-modal="true"><div class="story-progress">'+bars+'</div><header class="story-viewer-head"><div class="story-viewer-user">'+(story.profiles?.avatar_url?'<img src="'+esc(story.profiles.avatar_url)+'" alt="'+esc(story.profiles.full_name||'Foto do viajante')+'">':'<span>'+esc((story.profiles?.full_name||'V')[0])+'</span>')+'<div><b>'+esc(story.profiles?.full_name||'Viajante')+'</b><small>'+new Date(story.created_at).toLocaleTimeString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR',{hour:'2-digit',minute:'2-digit'})+'</small></div></div>'+(user&&story.author_id===user.id?'<button data-storymenu="'+story.id+'" aria-label="Opções do story" title="Opções do story">⋯</button>':'')+'<button type="button" data-play-story aria-label="Pausar story">Ⅱ</button><button data-storyclose aria-label="Fechar story">×</button></header><div class="story-view-stage">'+media+'<button class="story-hit left" data-storyprev aria-label="Story anterior"></button><button class="story-hit right" data-storynext aria-label="Próximo story"></button></div>'+(story.caption?'<div class="story-view-caption">'+esc(story.caption)+'</div>':'')+'</section></div>';const storyVideo=document.querySelector('.story-view-media');storyActions(story,isVideo?storyVideo:null);attachStoryControls(isVideo)}

async function openStory(id){
 if(!id||id==='undefined'||id==='null'){toast('Este story não está disponível. Atualize a comunidade e tente novamente.');return}
 const request=++storyRequest,trigger=document.activeElement,previous=$('modalroot').firstElementChild;
 const viewer=user?.id,route=navigationVersion,session=socialSession;
 const current=()=>request===storyRequest&&session===socialSession&&viewer===user?.id&&route===navigationVersion&&
  previous===$('modalroot').firstElementChild&&!window.__ssSignedOut;
 const columns='id,author_id,media_url,media_type,caption,created_at,expires_at,profiles!stories_author_id_fkey(full_name,username,avatar_url)';
 try{
  const first=await sb.from('stories').select(columns).eq('id',id).gt('expires_at',new Date().toISOString()).single();
  if(!current())return;
  if(first.error||!first.data)throw new Error('Este story não está mais disponível.');
  const all=await sb.from('stories').select(columns).eq('author_id',first.data.author_id).gt('expires_at',new Date().toISOString()).order('created_at');
  if(!current())return;
  if(all.error)throw all.error;
  storyTrigger=trigger;storyQueue=all.data?.length?all.data:[first.data];
  storyIndex=Math.max(0,storyQueue.findIndex(item=>item.id===id));renderStoryViewer();
 }catch(error){if(current())throw error}
}

function openPostComposerModal(){
 if(!user){openAuth('Entre na sua conta para criar uma publicação.');return}
 selectedPostFiles=[];
 modal('Criar publicação','<form id="quickPostModalForm" class="post-composer-modal"><p class="muted small">Compartilhe uma foto, vídeo ou experiência com a comunidade.</p><textarea id="quickpost" class="input" rows="5" maxlength="1500" placeholder="O que você quer compartilhar?"></textarea><label class="label" for="quickpostfile">Fotos e vídeos</label><label class="btn light block" for="quickpostfile">＋ Adicionar fotos ou vídeos</label><input id="quickpostfile" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" multiple style="display:none"><div id="postPreview" class="post-upload-preview"></div><p id="postSubmitFeedback" class="post-submit-feedback" role="alert" aria-live="polite" hidden></p><label class="label" for="quickpostlocation">Localização (opcional)</label><input id="quickpostlocation" class="input" maxlength="120" placeholder="Cidade, resort ou lugar"><div class="composer-footer"><button type="submit" class="btn blue block">Publicar</button></div></form>');
 const form=$('quickPostModalForm');if(!form)return;
 const caption=$('quickpost');if(caption)attachEmojiPicker(caption);
 const locationInput=$('quickpostlocation');if(locationInput)attachPhotonAutocomplete(locationInput);
 const fileInput=$('quickpostfile');if(fileInput)fileInput.onchange=()=>{const incoming=Array.from(fileInput.files||[]);if(selectedPostFiles.length+incoming.length>10)toast('Você pode selecionar até 10 mídias por publicação.');selectedPostFiles=[...selectedPostFiles,...incoming].slice(0,10);fileInput.value='';renderPostPreview()};
 form.onsubmit=event=>handleSubmit(event,'modal',form.querySelector('button[type="submit"]'));

}
function newStoryModal(){if(!user){openAuth('Entre para compartilhar um story.');return}modal('Compartilhar story','<form id="storyform"><p class="muted small">Sua foto ou vídeo ficará disponível por 24 horas.</p><label class="label">Foto ou vídeo</label><input class="input" type="file" name="media" accept="image/*,video/mp4,video/webm,video/quicktime" multiple required><small class="muted">Selecione até 10 fotos ou vídeos. Você poderá conferir a prévia antes de publicar.</small><div id="storyMediaPreview" class="post-upload-preview"></div><label class="label" for="storyPlace">Localização (opcional)</label><input class="input" id="storyPlace" name="storyPlace" placeholder="Cidade, praia, hotel…" maxlength="120" autocomplete="off"><small id="storyPlaceHint" role="status">O local aparecerá na legenda.</small><label class="label">Legenda (opcional)</label><textarea class="input" name="caption" maxlength="240" rows="2" placeholder="Conte esse momento..."></textarea><button class="btn blue block" type="submit">Publicar story</button></form>');const form=$('storyform');if(form){
 const place=form.elements.storyPlace,caption=form.elements.caption;
 attachPhotonAutocomplete(place);
 const previewPlace=()=>{const label=place.value.trim();$('storyPlaceHint').textContent=label?'📍 '+label+' · '+storyCaption(form).length+'/240':'O local aparecerá na legenda.'};
 for(const node of [place,caption]){node.addEventListener('input',previewPlace);node.addEventListener('change',previewPlace)}
 attachEmojiPicker(form.elements.caption);form.elements.media.onchange=()=>{const files=Array.from(form.elements.media.files||[]);if(files.length>10){toast('Você pode selecionar até 10 mídias por sequência de stories.');form.elements.media.value='';$('storyMediaPreview').innerHTML='';return}const preview=$('storyMediaPreview');if(preview)preview.innerHTML=files.map(file=>{const url=URL.createObjectURL(file);return '<div class="upload-thumb">'+(file.type.startsWith('video/')?'<video src="'+url+'" muted playsinline></video>':'<img src="'+url+'" alt="Prévia do story">')+'<small>'+esc(file.name.length>18?file.name.slice(0,15)+'…':file.name)+'</small></div>'}).join('')};form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button[type="submit"]');if(button?.disabled)return;if(button){button.disabled=true;button.textContent='Publicando…'}try{await createStory()}catch(ex){err(ex)}finally{if(button?.isConnected){button.disabled=false;button.textContent='Publicar story'}}}}}

function storyCaption(form){
 const place=form.elements.storyPlace.value.trim();
 return [form.elements.caption.value.trim(),place?'📍 '+place:''].filter(Boolean).join('\n');
}
// Keep the initiating account fixed across the separate Storage and database requests.
function mediaOwner(){
 const id=user?.id,session=socialSession;
 return {id,active:()=>!!id&&user?.id===id&&socialSession===session&&!window.__ssSignedOut};
}
async function createStory(){
 const owner=mediaOwner(),current=decisionContext(),form=$('storyform');
 if(!owner.active())throw new Error('Entre na sua conta para publicar stories.');
 if(!form)throw new Error('Abra novamente a janela de story.');
 const files=Array.from(form.elements.media.files||[]),caption=storyCaption(form);
 if(caption.length>240){$('storyPlaceHint').textContent='Reduza a legenda ou o local para até 240 caracteres.';return}
 if(!files.length)throw new Error('Escolha ao menos uma foto ou vídeo.');
 if(files.length>10)throw new Error('Escolha no máximo 10 arquivos por sequência de stories.');
 const allowed=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'];
 for(const file of files){
  if(!allowed.includes(file.type))throw new Error('Formato não permitido: '+file.name);
  const video=file.type.startsWith('video/');
  if(!file.size||file.size>(video?25:12)*1024*1024)throw new Error(video?'Escolha um vídeo de até 25 MB.':'Escolha uma foto de até 12 MB.');
 }
 startLoading('Publicando seus stories…');
 const uploaded=[],rows=[];
 let committed=false;
 try{
  for(const file of files){
   const path=owner.id+'/stories/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]+/g,'_');
   const up=await uploadFileWithProgress('post-media',path,file,owner.id);
   if(!owner.active())return;
   if(up.error)throw up.error;
   uploaded.push(path);
   rows.push({author_id:owner.id,media_url:sb.storage.from('post-media').getPublicUrl(path).data.publicUrl,
    media_type:file.type.startsWith('video/')?'video':'image',caption,expires_at:new Date(Date.now()+24*60*60*1000).toISOString()});
  }
  const saved=await sb.from('stories').insert(rows);
  if(!owner.active())return;
  if(saved.error)throw new Error('Os arquivos foram enviados, mas não consegui salvar os stories: '+saved.error.message);
  committed=true;
  if(!current()||!form.isConnected)return;
  closeModal();toast(rows.length===1?'Story publicado por 24 horas!':rows.length+' stories publicados por 24 horas!');
  await go('community');
 }catch(e){
  if(owner.active()&&!committed&&uploaded.length)await sb.storage.from('post-media').remove(uploaded);
  if(current()&&form.isConnected)throw e;
 }finally{finishLoading()}
}

async function handleSubmit(event,source='community',trigger=null){
 event?.preventDefault?.();
 const form=source==='modal'?(event?.currentTarget?.tagName==='FORM'?event.currentTarget:$('quickPostModalForm')):null;
 const button=trigger||form?.querySelector('button[type="submit"]');
 const lockTarget=form||button;
 if(lockTarget?.dataset.submitting==='true'||button?.disabled)return;
 if(lockTarget)lockTarget.dataset.submitting='true';
 if(button){button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='Publicando…'}
 const feedback=$('postSubmitFeedback');
 if(feedback){feedback.hidden=true;feedback.textContent=''}
 const caption=$('quickpost');
 const files=Array.from(selectedPostFiles||[]);
 try{
  if(!user?.id)throw new Error('Sua sessão expirou. Entre novamente para publicar.');
  await publishPost(caption?.value||'',files);
 }catch(error){
  const diagnostic={source,message:error?.message||String(error),name:error?.name||null,code:error?.code||null,details:error?.details||null,hint:error?.hint||null,status:error?.status||error?.statusCode||null,statusText:error?.statusText||null,stack:error?.stack||null,mediaCount:files.length,mediaTypes:files.map(file=>file?.type||'unknown'),captionLength:String(caption?.value||'').length};
  console.error('[SwapStay][handleSubmit] Falha ao publicar postagem:',diagnostic,error);
  if(feedback){feedback.textContent=diagnostic.message;feedback.hidden=false}
  else toast('Não foi possível publicar: '+diagnostic.message);
  err(error);
 }finally{
  if(lockTarget)lockTarget.dataset.submitting='false';
  if(button?.isConnected){button.disabled=false;button.removeAttribute('aria-busy');button.textContent=source==='community'?'Publicar ↗':'Publicar'}
 }
}
async function publishPost(text,fileList){
 const owner=mediaOwner(),current=decisionContext(),composer=$('quickpost');
 const originalModal=$('modalroot').firstElementChild;
 const visible=()=>current()&&composer===$('quickpost')&&originalModal===$('modalroot').firstElementChild;
 const clubId=$('quickpostclub')?.value||null;
 const locationText=String($('quickpostlocation')?.value||'').trim().slice(0,120);
 const mentionsText=String($('quickpostmentions')?.value||'');
 const fields=['quickpost','quickpostlocation','quickpostmentions','quickpostclub'].map(id=>$(id)).filter(Boolean);
 const draft=fields.map(field=>[field,field.value]);
 const files=Array.from(fileList||[]);
 const challenge=activeDailyChallenge;
 startLoading('Publicando na comunidade…','Validando conteúdo');
 const uploaded=[];
 let createdPostId=null;
 let postWasCommitted=false;
 let stage='session';
 const returnPage=(page==='profile'||page==='settings')?page:'community';
 const cleanup=async()=>{
  if(createdPostId){
   try{const removed=await sb.from('posts').delete().eq('id',createdPostId).eq('author_id',owner.id);if(removed.error)console.warn('[SwapStay] Não foi possível reverter o post incompleto:',removed.error)}catch(cleanupError){console.warn('[SwapStay] Falha ao reverter post incompleto:',cleanupError)}
  }
  if(owner.active()&&uploaded.length){
   try{const removed=await sb.storage.from('post-media').remove(uploaded);if(removed.error)console.warn('[SwapStay] Não foi possível limpar arquivos temporários:',removed.error)}catch(cleanupError){console.warn('[SwapStay] Falha ao limpar arquivos temporários:',cleanupError)}
  }
 };
 try{
  if(!owner.active())throw new Error('Sua sessão expirou. Entre novamente para publicar.');
  stage='session';
  const sessionResult=await sb.auth.getSession();
  if(!owner.active())return;
  if(sessionResult.error)throw new Error('Não foi possível validar sua sessão: '+sessionResult.error.message);
  if(!sessionResult.data?.session?.access_token||sessionResult.data.session.user?.id!==owner.id)throw new Error('Sua sessão expirou. Entre novamente para publicar.');

  text=String(text||'').trim();
  if(!text&&!files.length)throw new Error('Escreva uma legenda ou escolha fotos e vídeos.');
  if(text.length>1500)throw new Error('A legenda pode ter no máximo 1.500 caracteres.');
  if(files.length>10)throw new Error('Escolha no máximo 10 fotos ou vídeos por publicação.');

  const allowed=['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'];
  for(const file of files){
   if(!allowed.includes(file.type))throw new Error('Formato não permitido: '+file.name);
   const limit=file.type.startsWith('video/')?25*1024*1024:15*1024*1024;
   if(file.size>limit)throw new Error(file.type.startsWith('video/')?'Cada vídeo pode ter até 25 MB.':'Cada foto pode ter até 15 MB.');
   if(!file.size)throw new Error('O arquivo '+file.name+' está vazio. Selecione-o novamente.');
  }

  stage='storage-upload';
  const mediaRows=[];
  for(let i=0;i<files.length;i++){
   const file=files[i];
   const safeName=file.name.replace(/[^a-zA-Z0-9._-]+/g,'_').slice(-100)||'media';
   const path=owner.id+'/posts/'+crypto.randomUUID()+'-'+safeName;

   updateLoading('Enviando mídia '+(i+1)+' de '+files.length,'Preparando '+file.name);
   const up=await uploadFileWithProgress('post-media',path,file,owner.id);
   if(!owner.active())return;
   if(up?.error)throw Object.assign(new Error('Não foi possível enviar '+file.name+': '+up.error.message),{code:up.error.code||null,details:up.error.details||null,hint:up.error.hint||null,status:up.status||up.error.status||null,statusText:up.error.statusText||null,response:up.response||up.error.response||null,stage:'storage-upload',fileName:file.name,backendError:up.error});
   uploaded.push(path);
   const publicUrl=sb.storage.from('post-media').getPublicUrl(path)?.data?.publicUrl;
   if(!publicUrl)throw new Error('O arquivo '+file.name+' foi enviado, mas não consegui gerar o endereço da mídia.');
   mediaRows.push({media_url:publicUrl,media_type:file.type.startsWith('video/')?'video':'image',position:i});
  }

  stage='prepare-payload';
  const hashtags=[...new Set((text.match(/#([\\wÀ-ÿ]+)/g)||[]).map(x=>x.slice(1).toLowerCase()))].slice(0,20);
  const mentionHandles=[...new Set(((mentionsText+' '+text).match(/@([a-zA-Z0-9._]{3,30})/g)||[]).map(x=>x.slice(1).toLowerCase()))];
  let taggedUserIds=[];
  if(mentionHandles.length){
   const tagged=await sb.from('profiles').select('id,username').in('username',mentionHandles);
   if(!owner.active())return;
   if(tagged.error)throw Object.assign(new Error('Não foi possível localizar os perfis marcados: '+tagged.error.message),{code:tagged.error.code,details:tagged.error.details,hint:tagged.error.hint,status:tagged.status,backendError:tagged.error});
   const found=new Set((tagged.data||[]).map(x=>String(x.username||'').toLowerCase()));
   const missing=mentionHandles.filter(handle=>!found.has(handle));
   if(missing.length)throw new Error('Não encontrei estes usuários: '+missing.map(x=>'@'+x).join(', '));
   taggedUserIds=(tagged.data||[]).filter(x=>x.id!==owner.id).map(x=>x.id);
  }

  stage='insert-post';
  updateLoading('Salvando publicação…','Gravando legenda e dados no SwapStay');
  const saved=await sb.from('posts').insert({
   author_id:owner.id,
   club_id:clubId||null,
   content:text,
   media_url:mediaRows[0]?.media_url||null,
   hashtags,
   visibility:'public',
   location:locationText||null,
   tagged_user_ids:taggedUserIds
  }).select('id,author_id,club_id,content,media_url,created_at,location,hashtags,tagged_user_ids,profiles!posts_author_id_fkey(full_name,username,avatar_url)').single();
  if(!owner.active())return;
   if(saved.error)throw Object.assign(new Error('Não foi possível salvar a publicação: '+saved.error.message),{code:saved.error.code,details:saved.error.details,hint:saved.error.hint,status:saved.status,stage:'insert-post',backendError:saved.error});
  createdPostId=saved.data.id;

  stage='insert-post-media';
  let persistedMedia=[];
  if(mediaRows.length){
   updateLoading('Finalizando publicação…','Vinculando fotos e vídeos');
   const linked=await sb.from('post_media').insert(mediaRows.map(media=>({...media,post_id:createdPostId,author_id:owner.id}))).select('id,post_id,media_url,media_type,position');
   if(!owner.active())return;
   if(linked.error)throw Object.assign(new Error('A publicação foi criada, mas houve uma falha ao vincular as mídias: '+linked.error.message),{code:linked.error.code,details:linked.error.details,hint:linked.error.hint,status:linked.status,stage:'insert-post-media',backendError:linked.error});
   persistedMedia=(linked.data||mediaRows).slice().sort((a,b)=>Number(a.position)-Number(b.position));
   if(persistedMedia.length!==mediaRows.length)throw new Error('Nem todas as mídias foram confirmadas pelo servidor. Tente publicar novamente.');
  }

  stage='update-local-state';
  const createdPost={...saved.data,media:persistedMedia,likes:0,liked:false,comments:[],saved:false,following:false};
  posts=[createdPost,...(Array.isArray(posts)?posts.filter(item=>item.id!==createdPost.id):[])];
  postWasCommitted=true;

  if(!visible())return createdPost;
  if(challenge&&challenge===activeDailyChallenge){
   if(text.includes(activeDailyChallenge.prompt)){
    const mission=await sb.from('swapstay_daily_challenge_completions').insert({user_id:owner.id,challenge_date:activeDailyChallenge.date,challenge_key:activeDailyChallenge.key,post_id:createdPostId});
    if(!owner.active())return;
    if(mission.error&&mission.error.code!=='23505')console.warn('[SwapStay] Publicação concluída, mas a missão diária não foi registrada:',mission.error);
    else if(visible()&&!mission.error)toast('Desafio diário concluído! Sua participação ficou registrada.');
   }
   if(!visible())return createdPost;
   if(challenge===activeDailyChallenge)activeDailyChallenge=null;
  }

  // A successful request only owns its original text and File instances.
  const edited=draft.some(([field,value])=>field.value!==value);
  for(const [field,value] of draft)if(field.value===value)field.value='';
  selectedPostFiles=selectedPostFiles.filter(file=>!files.includes(file));
  renderPostPreview();
  toast(resetText('Publicação enviada com sucesso!','Post published!','¡Publicación enviada!'));
  if(edited||selectedPostFiles.length)return createdPost;
  if(document.querySelector('#modalroot .modal'))closeModal();
  await go(returnPage);
  return createdPost;
 }catch(error){
  if(!owner.active())return;
  console.error('[SwapStay][publishPost] Falha no fluxo de publicação:',{
   stage,message:error?.message||String(error),name:error?.name||null,code:error?.code||null,
   details:error?.details||null,hint:error?.hint||null,status:error?.status||error?.statusCode||null,
   statusText:error?.statusText||null,stack:error?.stack||null,uploadedCount:uploaded.length,
   createdPostId,postWasCommitted
  },error);
  if(!postWasCommitted)await cleanup();
  if(visible())throw error;
 }finally{
  finishLoading();
 }
}

async function likePost(id,liked){
 if(!user){openAuth('Entre ou crie uma conta para curtir publicações.');return}
 const current=decisionContext(),owner=user.id;
 if(!id||!current())return;
 return runCriticalActionOnce('post-like:'+socialSession+':'+id,async()=>{
  try{
   const r=liked?await sb.from('post_likes').delete().eq('post_id',id).eq('user_id',owner)
    :await sb.from('post_likes').insert({post_id:id,user_id:owner});
   if(!current())return;
   if(r.error&&(liked||r.error.code!=='23505'))throw r.error;
   const post=posts.find(p=>p.id===id);
   if(!liked&&!r.error)void track('post_like',post?.location,post?.resort_id,{post_id:id,author_id:post?.author_id});
   if(!post)return;
   const delta=post.liked===!liked?0:liked?-1:1;
   post.liked=!liked;
   post.like_count=post.likes_count=post.likes=Math.max(0,Number(post.likes||0)+delta);
   const count=post.likes+resetText(' curtidas',' likes',' Me gusta');
   document.querySelectorAll('[data-like]').forEach(btn=>{
    if(btn.dataset.like!==id)return;
    btn.dataset.liked=String(post.liked);btn.setAttribute('aria-pressed',String(post.liked));
    btn.setAttribute('aria-label',post.liked?resetText('Descurtir publicação','Unlike post','Quitar Me gusta'):resetText('Curtir publicação','Like post','Me gusta'));
    btn.title=count;
    if(btn.closest('#socialposts'))btn.innerHTML=navIcon('heart')+'<span>'+post.likes+'</span>';
    else{
     btn.innerHTML='<strong>'+(post.liked?'♥':'♡')+'</strong> <span></span>';
     const label=btn.querySelector('span');label.dataset.postLikeCount=id;label.textContent=count;
    }
   });
  }catch(error){if(current())throw error}
 });
}

function commentModal(id){if(!user){openAuth('Entre ou crie uma conta para comentar.');return}const post=posts.find(p=>p.id===id),rows=(post?.comments||[]).map(c=>'<div class="comment-expanded"><b>'+esc(c.profiles?.full_name||'Viajante')+'</b><span>'+esc(c.content)+'</span><small>'+new Date(c.created_at).toLocaleString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small></div>').join('');modal('Comentários','<div class="comment-list">'+(rows||'<p class="muted small">Ainda não há comentários. Seja o primeiro!</p>')+'</div><form id="commentform"><textarea class="input" name="content" rows="3" maxlength="500" required placeholder="Adicione um comentário..."></textarea><button type="submit" class="btn blue block">Publicar comentário</button></form>');attachEmojiPicker($('commentform').elements.content);
 const form=$('commentform'),current=decisionContext(),owner=user.id;
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!form.isConnected||!current())return;
  const input=form.elements.content,content=input.value.trim();
  if(!content)return;
  const button=form.querySelector('button[type="submit"]');
  if(button.disabled)return;
  button.disabled=true;
  try{
   const result=await sb.from('comments').insert({post_id:id,author_id:owner,content});
   if(!current()||!form.isConnected)return;
   if(result.error)throw result.error;
   toast('Comentário publicado.');
   if(input.value.trim()!==content)return;
   closeModal();await openPostDetail(id);
  }catch(error){if(current()&&form.isConnected)err(error)}
  finally{button.disabled=false}
 };
}

async function postOptionsModal(id){if(!user){openAuth('Entre para acessar as opções da publicação.');return}const current=decisionContext(),previous=$('modalroot').firstElementChild;const q=await sb.from('posts').select('id,author_id').eq('id',id).maybeSingle();if(!current()||$('modalroot').firstElementChild!==previous)return;if(q.error)throw q.error;if(!q.data){toast('Esta publicação não está disponível.');return}const own=q.data.author_id===user.id,p=posts.find(x=>x.id===id),saved=!!p?.saved;modal('Opções da publicação','<div class="social-option-list"><button class="btn light block" data-postsave="'+id+'" data-saved="'+saved+'">'+(saved?'★ Remover dos salvos':'☆ Salvar publicação')+'</button><button class="btn light block" data-sharepost="'+id+'">↗ Compartilhar publicação</button>'+(own?'<button class="btn light block" data-postedit="'+id+'">✎ Editar publicação</button><button class="btn red block" data-postdelete="'+id+'">Excluir publicação</button>':'<button class="btn light block" data-postreport="'+id+'">⚑ Denunciar publicação</button>')+'</div>')}

// Keep delayed reads and edits attached to the dialog and login that started them.
function ownerDialog(){
 const current=decisionContext(),owner=mediaOwner(),previous=$('modalroot').firstElementChild;
 const before=()=>current()&&previous===$('modalroot').firstElementChild;
 return {owner,before,active:node=>current()&&node.isConnected};
}
function ownedPostPath(value,owner,folder){
 const prefix=SUPA_URL+'/storage/v1/object/public/post-media/'+owner+'/'+folder+'/';
 if(typeof value!=='string'||!value.startsWith(prefix))return null;
 try{
  const file=decodeURIComponent(value.slice(prefix.length).split(/[?#]/)[0]);
  if(!file||file==='.'||file==='..'||/[\\/\x00-\x1f\x7f%]/.test(file))return null;
  return owner+'/'+folder+'/'+file;
 }catch{return null}
}
async function cleanupOwnMedia(owner,paths){
 if(!owner.active())return;
 const unique=[...new Set(paths.filter(Boolean))];
 if(!unique.length)return;
 try{
  const result=await sb.storage.from('post-media').remove(unique);
  if(result.error)throw result.error;
 }catch{
  // The database already accepted the change. Never roll it back on a cleanup failure.
  console.warn('Limpeza de mídia pendente.');
  return false;
 }
 return true;
}
function ownerDialogLanguage(node,story,remove=false){
 const panel=node.closest('.modal');
 panel.dataset.ownerDialog='';panel.setAttribute('data-no-translate','');
 function translate(){
  panel.querySelector('[data-close]').setAttribute('aria-label',resetText('Fechar','Close','Cerrar'));
  const heading=panel.querySelector('h2');
  if(remove){
   const title=story?resetText('Excluir story','Delete story','Eliminar historia'):resetText('Excluir publicação','Delete post','Eliminar publicación');
   heading.textContent=title;node.textContent=title;
   panel.querySelector('.row [data-close]').textContent=resetText('Cancelar','Cancel','Cancelar');
   panel.querySelector('p').textContent=story?
    resetText('Deseja excluir este story? Ele deixará de aparecer para todos.','Delete this story? It will no longer be visible to anyone.','¿Quieres eliminar esta historia? Ya no estará visible para nadie.'):
    resetText('Tem certeza que deseja excluir esta publicação? Essa ação não pode ser desfeita.','Delete this post? This action cannot be undone.','¿Quieres eliminar esta publicación? Esta acción no se puede deshacer.');
   return;
  }
  heading.textContent=story?resetText('Editar story','Edit story','Editar historia'):resetText('Editar publicação','Edit post','Editar publicación');
  const [caption,detail]=node.querySelectorAll('label');
  caption.textContent=resetText('Legenda','Caption','Descripción');
  detail.textContent=story?resetText('Trocar foto ou vídeo (opcional)','Replace photo or video (optional)','Cambiar foto o video (opcional)'):resetText('Localização','Location','Ubicación');
  if(story)node.querySelector('small').textContent=resetText('Sem novo arquivo, a mídia atual será mantida.','Leave this empty to keep your current photo or video.','Si no subes un archivo, se conservará la foto o el video actual.');
  else node.elements.location.placeholder=resetText('Cidade, resort ou lugar','City, resort or place','Ciudad, resort o lugar');
  node.querySelector('button[type=submit]').textContent=resetText('Salvar alterações','Save changes','Guardar cambios');
 }
 panel.addEventListener('ss-panel-language',translate);translate();
}
function bindOwnerEdit(dialog,form,field,read,save,next,message){
 const button=form.querySelector('button[type="submit"]');
 ownerDialogLanguage(form,field==='caption');
 attachEmojiPicker(form.elements[field]);
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!dialog.active(form)||button.disabled)return;
  const draft=read();
  const unchanged=()=>{
   if(!dialog.active(form))return false;
   const now=read();return Object.keys(draft).every(key=>draft[key]===now[key]);
  };
  button.disabled=true;
  try{
   const saved=await save(draft,unchanged);
   if(!saved||!unchanged())return;
   closeModal();toast(message());await go(next);
  }catch(error){if(dialog.active(form))err(error)}
  finally{button.disabled=false}
 };
}
async function editPostModal(id){
 const dialog=ownerDialog(),owner=dialog.owner;
 if(!id||!dialog.before())return;
 const q=await sb.from('posts').select('id,author_id,content,location').eq('id',id).eq('author_id',owner.id).single();
 if(!dialog.before())return;
 if(q.error)throw q.error;
 const p=q.data;
 if(p?.author_id!==owner.id||p.id!==id)return;
 modal('Editar publicação','<form id="editpostform"><label class="label" for="editPostCaption">Legenda</label><textarea class="input" id="editPostCaption" name="content" rows="5" maxlength="1500">'+esc(p.content||'')+'</textarea><label class="label" for="editPostLocation">Localização</label><input class="input" id="editPostLocation" name="location" maxlength="120" value="'+esc(p.location||'')+'" placeholder="Cidade, resort ou lugar"><button type="submit" class="btn blue block">Salvar alterações</button></form>');
 const form=$('editpostform');
 bindOwnerEdit(dialog,form,'content',()=>({content:form.elements.content.value.trim(),location:form.elements.location.value.trim()}),
  async({content,location})=>{
   const hashtags=[...new Set((content.match(/#([\wÀ-ÿ]+)/g)||[]).map(x=>x.slice(1).toLowerCase()))].slice(0,20);
   const r=await sb.from('posts').update({content,location:location||null,hashtags,edited_at:new Date().toISOString()})
    .eq('id',id).eq('author_id',owner.id).select('id').single();
   if(r.error)throw r.error;
   return r.data?.id===id;
  },'community',()=>resetText('Publicação atualizada.','Post updated.','Publicación actualizada.'));
}
function deletePostModal(id){return deleteOwnPostModal(id)}
function storyOptionsModal(id){
 const story=storyQueue.find(x=>x.id===id);
 if(!story||!user||story.author_id!==user.id)return;
 modal('Opções do story','<div class="social-option-list"><button class="btn light block" data-storyedit="'+story.id+'">✎ Editar story</button><button class="btn red block" data-storydeleteconfirm="'+story.id+'">Excluir story</button></div>');
}
async function editStoryModal(id){
 const dialog=ownerDialog(),owner=dialog.owner;
 if(!id||!dialog.before())return;
 const r=await sb.from('stories').select('id,author_id,media_url,media_type,caption').eq('id',id).eq('author_id',owner.id).single();
 if(!dialog.before())return;
 if(r.error)throw r.error;
 const st=r.data;
 if(st?.author_id!==owner.id||st.id!==id)return;
 modal('Editar story','<form id="editstoryform"><label class="label" for="editStoryCaption">Legenda</label><textarea class="input" name="caption" id="editStoryCaption" maxlength="240" rows="3">'+esc(st.caption||'')+'</textarea><label class="label" for="editStoryMedia">Trocar foto ou vídeo (opcional)</label><input class="input" id="editStoryMedia" name="media" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"><small class="muted small">Sem novo arquivo, a mídia atual será mantida.</small><button type="submit" class="btn blue block">Salvar alterações</button></form>');
 const form=$('editstoryform');
 bindOwnerEdit(dialog,form,'caption',()=>({caption:form.elements.caption.value.trim(),file:form.elements.media.files[0]}),
  async({caption,file},unchanged)=>{
   let media_url=st.media_url,media_type=st.media_type,newPath=null;
   if(file){
    const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}[file.type];
    if(!extension)throw new Error(resetText('Formato de mídia não permitido.','Unsupported media format.','Formato de archivo no permitido.'));
    media_type=file.type.startsWith('video/')?'video':'image';
    if(file.size>(media_type==='video'?25:12)*1024*1024)throw new Error(resetText('O arquivo excede o limite permitido.','The file is too large.','El archivo es demasiado grande.'));
    newPath=owner.id+'/stories/'+crypto.randomUUID()+'.'+extension;
    const up=await uploadFileWithProgress('post-media',newPath,file,owner.id);
    if(!owner.active())return;
    if(up.error)throw up.error;
    if(!unchanged()){await cleanupOwnMedia(owner,[newPath]);return}
    media_url=sb.storage.from('post-media').getPublicUrl(newPath).data.publicUrl;
   }
   const upd=await sb.from('stories').update({caption,media_url,media_type})
    .eq('id',id).eq('author_id',owner.id).select('id').single();
   if(!owner.active())return;
   if(upd.error){
    // A transport failure can leave the outcome unknown. Keep the new file in that case.
    if(newPath&&upd.status>=400&&upd.status<500)await cleanupOwnMedia(owner,[newPath]);
    throw upd.error;
   }
   if(upd.data?.id!==id)return;
   if(file)await cleanupOwnMedia(owner,[ownedPostPath(st.media_url,owner.id,'stories')]);
   return true;
  },'profile',()=>resetText('Story atualizado.','Story updated.','Historia actualizada.'));
}
function confirmOwnerRemoval(dialog,table,id,urls,viewer=false){
 const story=table==='stories',owner=dialog.owner;
 if(!dialog.before())return;
 const buttonId=viewer?'confirmDeleteStory':story?'confirmDeleteOwnStory':'confirmDeleteOwnPost';
 const title=story?'Excluir story':'Excluir publicação';
 modal(title,'<p></p><div class="row"><button class="btn light" data-close>Cancelar</button><button class="btn red" id="'+buttonId+'">'+title+'</button></div>');
 const button=$(buttonId);
 ownerDialogLanguage(button,story,true);
 button.onclick=async()=>{
  if(!dialog.active(button)||button.disabled)return;
  button.disabled=true;
  try{
   const result=await sb.from(table).delete().eq('id',id).eq('author_id',owner.id).select('id').maybeSingle();
   if(!owner.active())return;
   if(result.error)throw result.error;
   if(result.data?.id!==id)throw new Error(resetText('Não foi possível confirmar a exclusão. Atualize a página.','Deletion could not be confirmed. Refresh the page.','No se pudo confirmar la eliminación. Actualiza la página.'));
   const cleaned=await cleanupOwnMedia(owner,urls.map(url=>ownedPostPath(url,owner.id,table)));
   if(!dialog.active(button))return;
   toast(cleaned===false?resetText('Conteúdo excluído. A limpeza da mídia está pendente.','Deleted. Media cleanup is pending.','El contenido se eliminó. Falta limpiar los archivos.'):
    story?resetText('Story excluído.','Story deleted.','Historia eliminada.'):resetText('Publicação excluída.','Post deleted.','Publicación eliminada.'));
   if(viewer){
    const index=storyQueue.findIndex(item=>item.id===id&&item.author_id===owner.id);
    if(index>=0)storyQueue.splice(index,1);
    if(!storyQueue.length)closeStoryViewer();
    else{storyIndex=Math.min(storyIndex,storyQueue.length-1);renderStoryViewer()}
   }else{closeModal();await go('profile')}
  }catch(error){if(dialog.active(button))err(error)}
  finally{button.disabled=false}
 };
}
function confirmDeleteStory(){
 const story=storyQueue[storyIndex],dialog=ownerDialog();
 if(!story||story.author_id!==dialog.owner.id)return;
 if(storyTimer)clearTimeout(storyTimer);storyTimer=null;
 confirmOwnerRemoval(dialog,'stories',story.id,[story.media_url],true);
}
async function deleteOwnPostModal(id){
 const dialog=ownerDialog(),owner=dialog.owner;
 if(!id||!dialog.before())return;
 const [postRes,mediaRes]=await Promise.all([
  sb.from('posts').select('id,author_id,media_url').eq('id',id).eq('author_id',owner.id).single(),
  sb.from('post_media').select('media_url').eq('post_id',id).eq('author_id',owner.id)
 ]);
 if(!dialog.before())return;
 if(postRes.error)throw postRes.error;
 if(mediaRes.error)throw mediaRes.error;
 if(postRes.data?.author_id!==owner.id||postRes.data.id!==id)return;
 confirmOwnerRemoval(dialog,'posts',id,[postRes.data.media_url,...(mediaRes.data||[]).map(m=>m.media_url)]);
}
async function deleteOwnStory(id){
 const dialog=ownerDialog(),owner=dialog.owner;
 if(!id||!dialog.before())return;
 const r=await sb.from('stories').select('id,author_id,media_url').eq('id',id).eq('author_id',owner.id).single();
 if(!dialog.before())return;
 if(r.error)throw r.error;
 if(r.data?.author_id!==owner.id||r.data.id!==id)return;
 confirmOwnerRemoval(dialog,'stories',id,[r.data.media_url]);
}

async function sharePost(id){const post=posts.find(p=>p.id===id);const url='https://swapstay.com.br/?post='+encodeURIComponent(id)+'#post-'+encodeURIComponent(id);try{if(navigator.share){await navigator.share({title:'SwapStay — publicação',url});await track('post_share',post?.location,post?.resort_id,{post_id:id,author_id:post?.author_id})}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);await track('post_share',post?.location,post?.resort_id,{post_id:id,author_id:post?.author_id});toast('Link da publicação copiado.')}else toast('Copie o endereço da página para compartilhar.')}catch(ex){if(ex.name!=='AbortError')err(ex)}}

async function openPostDetail(id){
 if(!id)return;
 const modalRoot=$('modalroot'),viewer=user?.id,session=socialSession,route=navigationVersion;
 let loading;
 function current(){
  if(!loading?.isConnected)return false;
  if(session===socialSession&&viewer===user?.id&&route===navigationVersion&&!window.__ssSignedOut)return true;
  closeModal();return false;
 }
 try{
  if(modalRoot)modalRoot.innerHTML='<div class="modal-backdrop" data-backdrop><section class="modal post-detail-modal" role="dialog" aria-modal="true" aria-label="Publicação"><div class="modal-body"><p class="muted">Carregando publicação…</p></div></section></div>';
  loading=modalRoot?.firstElementChild;
  const postResult=await sb.from('posts').select('id,author_id,resort_id,club_id,hashtags,content,media_url,created_at,location,tagged_user_ids,profiles!posts_author_id_fkey(full_name,username,avatar_url)').eq('id',id).maybeSingle();
  if(!current())return;
  if(postResult.error)throw postResult.error;
  if(!postResult.data){closeModal();toast('Esta publicação não está disponível.');return}

  const [mediaResult,likesResult,userLikeResult,commentsResult,savedResult]=await Promise.all([
   sb.from('post_media').select('id,post_id,media_url,media_type,position').eq('post_id',id).order('position',{ascending:true}),
   sb.from('post_likes').select('user_id',{count:'exact',head:true}).eq('post_id',id),
   viewer?sb.from('post_likes').select('user_id').eq('post_id',id).eq('user_id',viewer).maybeSingle():Promise.resolve({data:null,error:null}),
   sb.from('comments').select('id,post_id,author_id,content,created_at,profiles!comments_author_id_fkey(full_name,username,avatar_url)').eq('post_id',id).order('created_at',{ascending:true}),
   viewer?sb.from('saved_posts').select('post_id').eq('user_id',viewer).eq('post_id',id).maybeSingle():Promise.resolve({data:null,error:null})
  ]);
  for(const [name,result] of [['mídias',mediaResult],['curtidas',likesResult],['sua curtida',userLikeResult],['comentários',commentsResult],['salvos',savedResult]])if(result?.error)throw new Error('Não foi possível carregar '+name+': '+result.error.message);

  if(!current())return;
  const storedMedia=(mediaResult.data||[]).filter(item=>item?.media_url).map((item,index)=>({...item,position:Number(item.position??index),media_type:item.media_type==='video'?'video':'image'})).sort((a,b)=>a.position-b.position);
  const fallbackMedia=postResult.data.media_url?[{media_url:postResult.data.media_url,media_type:/\\.(mp4|webm|mov)(\\?|$)/i.test(postResult.data.media_url)?'video':'image',position:0}]:[];
  const media=storedMedia.length?storedMedia:fallbackMedia;
  const comments=(commentsResult.data||[]).filter(comment=>comment&&comment.content).map(comment=>({...comment,content:String(comment.content||'').trim(),profiles:comment.profiles||{}}));
  const likesCount=Math.max(0,Number(likesResult.count)||0);
  const p={...postResult.data,content:String(postResult.data.content??''),media,likes:likesCount,likes_count:likesCount,like_count:likesCount,liked:!!userLikeResult.data,saved:!!savedResult.data,comments,comments_count:comments.length,following:false};
  const oldIndex=posts.findIndex(item=>item.id===id);
  if(oldIndex>=0)posts[oldIndex]={...posts[oldIndex],...p};else posts=[p,...(Array.isArray(posts)?posts:[])];

  const displayDate=p.created_at?new Date(p.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR'):'';
  const authorName=p.profiles?.full_name||p.profiles?.username||'Viajante';
  const avatar=p.profiles?.avatar_url?'<img class="post-avatar" src="'+esc(p.profiles.avatar_url)+'" alt="Foto de '+esc(authorName)+'" loading="eager" onerror="this.hidden=true">':'<div class="avatar">'+esc(authorName.slice(0,1).toUpperCase())+'</div>';
  const actions='<div class="post-actions"><button type="button" data-like="'+p.id+'" data-liked="'+p.liked+'" aria-label="'+(p.liked?'Descurtir':'Curtir')+' publicação"><strong>'+(p.liked?'♥':'♡')+'</strong> <span data-post-like-count="'+p.id+'">'+p.likes_count+'</span> curtidas</button><button type="button" data-comment="'+p.id+'">◯ '+p.comments_count+' comentários</button><button type="button" data-postsave="'+p.id+'" data-saved="'+p.saved+'" aria-pressed="'+p.saved+'">'+(p.saved?'★ Salvo':'☆ Salvar')+'</button><button type="button" data-sharepost="'+p.id+'">↗ Compartilhar</button><button type="button" data-postmenu="'+p.id+'">⋯ Opções</button></div>';
  const authorBlock='<div class="post-detail-side-head"><button type="button" class="post-detail-author" data-publicprofile="'+p.author_id+'">'+avatar+'</button><div class="who"><b>'+esc(authorName)+'</b><div class="muted small">@'+esc(p.profiles?.username||'viajante')+(displayDate?' · '+displayDate:'')+'</div></div></div>';
  const caption=p.content?'<p class="post-detail-caption-text">'+esc(p.content).replace(/\\n/g,'<br>')+'</p>':'<p class="post-detail-caption-text muted">Sem legenda nesta publicação.</p>';
  const location=p.location?'<small>📍 '+esc(p.location)+'</small>':'';
  const commentsBlock='<div class="post-detail-comments" aria-live="polite">'+(comments.map(comment=>{
   const name=comment.profiles?.full_name||comment.profiles?.username||'Viajante';
   const photo=comment.profiles?.avatar_url?'<img class="post-detail-comment-avatar" src="'+esc(comment.profiles.avatar_url)+'" alt="" loading="lazy" onerror="this.hidden=true">':'<span class="post-detail-comment-avatar-fallback">◉</span>';
   const date=comment.created_at?new Date(comment.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR'):'';
   return '<div class="comment-expanded">'+photo+'<div><b>'+esc(name)+'</b><span>'+esc(comment.content||'')+'</span>'+(date?'<small>'+date+'</small>':'')+'</div></div>';
  }).join('')||'<p class="muted small">Ainda não há comentários. Seja o primeiro!</p>')+'</div>';
  const body='<article class="post-card post-detail-card post-detail-layout"><div class="post-detail-visual">'+(media.length?postMediaMarkup(p):'<div class="post-detail-no-media"><span>▧</span><p>Esta publicação não possui mídia disponível.</p></div>')+'</div><section class="post-detail-sidebar">'+authorBlock+'<div class="post-detail-caption">'+caption+location+'</div>'+actions+commentsBlock+'</section></article>';
  modal('Publicação',body);
  $('modalroot')?.querySelector('.modal')?.classList.add('post-detail-modal');
  const visual=$('modalroot')?.querySelector('.post-detail-visual');
  visual?.querySelectorAll('img.post-media').forEach(img=>{
   img.loading='eager';
   img.addEventListener('error',()=>{img.classList.add('media-load-error');const message=document.createElement('p');message.className='muted small post-media-error';message.textContent='Não foi possível carregar esta imagem.';img.replaceWith(message)},{once:true});
  });
 }catch(error){if(current()){closeModal();err(error)}}
}

async function savePost(id,saved){
 if(!user){openAuth('Entre para salvar publicações.');return}
 const current=decisionContext(),owner=user.id;
 if(!id||!current())return;
 const post=posts.find(x=>x.id===id);if(!post)throw new Error('Publicação não encontrada.');
 return runCriticalActionOnce('post-save:'+socialSession+':'+id,async()=>{
  try{
   const result=saved?await sb.from('saved_posts').delete().eq('post_id',id).eq('user_id',owner)
    :await sb.from('saved_posts').insert({post_id:id,user_id:owner});
   if(!current())return;
   if(result.error&&(saved||result.error.code!=='23505'))throw result.error;
   const active=posts.find(x=>x.id===id);
   if(active)active.saved=!saved;
   if(!saved&&!result.error)void track('post_save',post.location,post.resort_id,{post_id:id,author_id:post.author_id});
   document.querySelectorAll('[data-postsave]').forEach(button=>{
    if(button.dataset.postsave!==id)return;
    button.dataset.saved=String(!saved);button.setAttribute('aria-pressed',String(!saved));
    button.title=saved?resetText('Salvar','Save','Guardar'):resetText('Remover dos salvos','Remove from saved','Quitar de guardados');
    button.setAttribute('aria-label',button.title);
    if(button.closest('#socialposts'))button.innerHTML=navIcon('star');
    else button.textContent=saved?resetText('☆ Salvar','☆ Save','☆ Guardar'):resetText('★ Salvo','★ Saved','★ Guardada');
   });
   if(saved)removeSavedCard('post',id);
   toast(saved?resetText('Publicação removida dos salvos.','Post removed from saved.','Publicación eliminada de guardados.'):resetText('Publicação salva.','Post saved.','Publicación guardada.'));
  }catch(error){if(current())throw error}
 });
}

function reportPostModal(id){
 if(!user){openAuth('Entre para denunciar uma publicação.');return}
 const reasons=[['spam','Spam ou conteúdo repetitivo'],['scam','Golpe, fraude ou tentativa de enganar'],['harassment','Assédio ou bullying'],['hate','Discurso de ódio ou discriminação'],['sexual','Conteúdo sexual ou impróprio'],['violence','Violência ou ameaça'],['misinformation','Informação falsa ou enganosa'],['privacy','Exposição de dados pessoais'],['copyright','Violação de direitos autorais'],['other','Outro motivo']];
 modal('Denunciar publicação','<form id="postReportForm"><p class="muted small">Sua denúncia é privada e será analisada pela equipe do SwapStay.</p><fieldset class="post-report-reasons"><legend>Por que deseja denunciar?</legend>'+reasons.map(([value,label])=>'<label><input type="radio" name="reason" value="'+value+'" required><span>'+label+'</span></label>').join('')+'</fieldset><label class="label" for="postReportDetails">Detalhes (opcional)</label><textarea class="input" id="postReportDetails" name="details" rows="3" maxlength="1000" placeholder="Conte um pouco mais para ajudar na análise..."></textarea><button class="btn red block" type="submit">Enviar denúncia</button></form>');
 const form=$('postReportForm'),owner=user.id,current=decisionContext();
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!current()||!form.isConnected)return;
  const button=form.querySelector('button[type=submit]'),data=new FormData(form);
  const reason=String(data.get('reason')||''),details=String(data.get('details')||'').trim();
  if(!reason||button.disabled)return;
  button.disabled=true;
  try{
   const result=await sb.from('post_reports').insert({post_id:id,reporter_id:owner,reason,details:details||null});
   if(!current()||!form.isConnected)return;
   if(result.error?.code==='23505')throw new Error('Você já denunciou esta publicação. Nossa equipe analisará a denúncia existente.');
   if(result.error)throw result.error;
   toast('Denúncia enviada. Obrigado por ajudar a manter a comunidade segura.');
   if(form.elements.reason.value===reason&&form.elements.details.value.trim()===details)closeModal();
  }catch(error){if(current()&&form.isConnected)err(error)}
  finally{button.disabled=false}
 };
}


const pendingFollows=new Set();
async function connectionIds(owner,incoming,valid){
 const col=incoming?'follower_id':'following_id',key=incoming?'following_id':'follower_id',list=[];
 for(let start=0;valid();start+=500){
  const r=await sb.from('follows').select(col).eq(key,owner).order(col).range(start,start+499);
  if(!valid())return [];
  if(r.error)throw r.error;
  for(const row of r.data)list.push(row[col]);
  if(r.data.length<500)return list;
 }
 return [];
}
async function people(ids){
 const result=[];
 for(let i=0;i<ids.length;i+=50){
  const r=await sb.from('profiles').select('id,username,full_name,avatar_url').in('id',ids.slice(i,i+50));
  if(r.error)throw r.error;
  result.push(...r.data);
 }
 return result;
}
function face(p){
 return /^https:\/\//i.test(p.avatar_url||'')?'<img class="ss-face" alt="" loading="lazy" src="'+esc(p.avatar_url)+'">':'<span class="ss-face">'+esc((p.full_name||p.username||'?')[0])+'</span>';
}
function wireConnections(owner,root){
 if(!root)return;
 const mine=owner===user?.id,viewer=user?.id,session=socialSession,route=navigationVersion;
 const active=()=>session===socialSession&&route===navigationVersion&&viewer===user?.id&&root.isConnected&&!window.__ssSignedOut;
 root.dataset.owner=owner;
 const shared=document.createElement('button');
 shared.type='button';shared.className='ss-shared';shared.hidden=true;
 root.after(shared);
 const labels=['Seguidores','Seguindo','Em comum'];
 const mutual=async valid=>{
  const [incoming,outgoing]=await Promise.all([connectionIds(owner,true,valid),connectionIds(viewer,false,valid)]);
  const following=new Set(outgoing);
  return incoming.filter(id=>following.has(id)&&id!==viewer&&id!==owner);
 };
 let version=0;
 async function summary(){
  if(!viewer||mine||!active())return;
  const current=++version,valid=()=>current===version&&active()&&shared.isConnected;
  try{
   const ids=await mutual(valid);
   if(!valid())return;
   const rows=await people(ids.slice(0,3));
   if(!valid())return;
   shared.hidden=!rows.length;
   if(!rows.length)return;
   const extra=ids.length-Math.min(2,rows.length);
   shared.innerHTML=rows.map(face).join('')+'<span>Seguido por <b>'+rows.slice(0,2).map(p=>esc(p.username?'@'+p.username:p.full_name||'Viajante')).join(', ')+'</b>'+(extra?' e mais '+extra:'')+' · '+ids.length+' em comum</span>';
  }catch{if(valid())shared.hidden=true}
 }
 root.refreshShared=summary;void summary();
 shared.onclick=()=>openList(2);
 [1,2].forEach((n)=>{
  const node=root.children[n];node.setAttribute('role','button');node.tabIndex=0;node.style.cursor='pointer';
  node.onclick=()=>openList(n-1);
  node.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();node.click()}};
 });
 function openList(initial){
  if(!active())return;
  if(!viewer){openAuth('Entre para ver as conexões.');return}
  modal('Conexões','<div class="ss-tabs">'+labels.slice(0,mine?2:3).map(t=>'<button type="button" class="btn sm">'+t+'</button>').join('')+'</div><input class="input" type="search" id="ssFind" aria-label="Buscar por nome ou @usuário" placeholder="Buscar por nome ou @usuário"><div id="ssPeople" aria-live="polite"></div>');
  const box=$('ssPeople'),input=$('ssFind'),tabs=[...document.querySelectorAll('.ss-tabs button')];
  let turn=0;
  async function show(tab){
   if(!active())return;
   const current=++turn,valid=()=>current===turn&&active()&&box.isConnected;
   box.onchangeFollow=null;
   tabs.forEach((b,i)=>{b.className='btn sm '+(i===tab?'blue':'light');b.setAttribute('aria-pressed',String(i===tab))});
   input.value='';input.oninput=null;box.textContent='Buscando viajantes…';
   try{
    const [ids,outgoing]=await Promise.all([tab===2?mutual(valid):connectionIds(owner,tab===0,valid),connectionIds(viewer,false,valid)]);
    if(!valid())return;
    const following=new Set(outgoing),rows=[];
    const norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    let limit=30;
    function render(){
     if(!valid())return;
     const q=norm(input.value).replace(/^@/,'');
     const found=rows.filter(p=>norm([p.full_name,p.username].join(' ')).includes(q));
     box.innerHTML=found.slice(0,limit).map(p=>{
      const yes=following.has(p.id);
      return '<div class="ss-person"><button type="button" data-publicprofile="'+esc(p.id)+'">'+face(p)+'<span><b>'+esc(p.full_name||p.username||'Viajante')+'</b><small>'+esc(p.username?'@'+p.username:'')+'</small></span></button>'+(p.id===viewer?'':'<button type="button" class="btn sm follow-mini '+(yes?'light':'blue')+'" data-follow="'+esc(p.id)+'" data-following="'+yes+'">'+(yes?'Seguindo':'Seguir')+'</button>')+'</div>';
     }).join('')||'<p class="muted">Nenhum viajante encontrado.</p>';
     if(found.length>limit){const more=document.createElement('button');more.className='btn light block';more.textContent='Ver mais';more.onclick=()=>{limit+=30;render()};box.append(more)}
    }
    box.onchangeFollow=(id,yes)=>{if(yes)following.add(id);else following.delete(id);if(tab===2||mine&&tab===1){const i=rows.findIndex(p=>p.id===id);if(!yes&&i>=0)rows.splice(i,1)}render()};
    box.onclick=e=>{if(e.target.closest('[data-publicprofile]'))closeModal()};
    input.oninput=()=>{limit=30;render()};
    for(let i=0;i<ids.length;i+=50){
     const batch=await people(ids.slice(i,i+50));
     if(!valid())return;
     rows.push(...batch);render();
    }
    if(!ids.length)render();
   }catch{if(valid())box.textContent='Não foi possível carregar. Toque na aba para tentar novamente.'}
  }
  tabs.forEach((b,i)=>b.onclick=()=>show(i));void show(initial);
 }
}
async function followUser(id,following){
 const owner=user?.id,session=socialSession,route=navigationVersion;
 if(window.__ssSignedOut||!id||id===owner)return false;
 if(!owner){openAuth('Entre ou crie uma conta para seguir viajantes.');return false}
 const key=JSON.stringify([session,owner,id]);
 if(pendingFollows.has(key))return false;
 const active=()=>owner===user?.id&&session===socialSession&&!window.__ssSignedOut;
 const next=!following,buttons=[...document.querySelectorAll('[data-follow]')].filter(b=>b.dataset.follow===id);
 const stats=document.querySelector('.my-profile-stats,.public-profile-stats');
 const countNode=stats?.dataset.owner===id?stats.children[1].querySelector('b'):stats?.dataset.owner===owner?stats.children[2].querySelector('b'):null;
 function show(state,delta){
  for(const btn of buttons){
   btn.dataset.following=String(state);
   btn.setAttribute('aria-pressed',String(state));
   btn.textContent=btn.classList.contains('follow-mini')?(state?'Seguindo':'Seguir'):(state?'✓ Seguindo':'+ Seguir');
   btn.classList.toggle('is-following',state);btn.classList.toggle('is-not-following',!state);
   btn.classList.toggle('light',state);btn.classList.toggle('blue',!state);
  }
  if(countNode)countNode.textContent=String(Math.max(0,(Number(countNode.textContent)||0)+delta));
 }
 pendingFollows.add(key);
 try{
  show(next,next?1:-1);
  const r=next?await sb.from('follows').insert({follower_id:owner,following_id:id}):
   await sb.from('follows').delete().eq('follower_id',owner).eq('following_id',id);
  if(!active())return false;
  if(r.error)throw r.error;
  if(next)void track('follow',null,null,{author_id:id}).catch(()=>{});
  if(route!==navigationVersion)return true;
  $('ssPeople')?.onchangeFollow?.(id,next);
  if(stats?.isConnected)void stats.refreshShared?.();
  if(!stats||stats.isConnected)toast(next?'Você começou a seguir este viajante.':'Você deixou de seguir este viajante.');
  return true;
 }catch(e){
  if(!active())return false;
  show(following,next?-1:1);
  if(route!==navigationVersion)return false;
  throw e;
 }finally{pendingFollows.delete(key)}
}

async function confirmExchangeCompletion(id){return runCriticalActionOnce('exchange-complete:'+id,async()=>{
 const viewer=user?.id,current=decisionContext();
 if(!viewer)return;
 const early=confirm=>sb.rpc('check_early_exchange',{p_request_id:id,p_confirm:confirm});
 try{
  // A missing or disabled exception must leave the normal workflow available.
  let state;
  try{const probe=await early(false);if(!probe.error)state=probe.data}catch{}
  if(!current())return;
  if(state==='ready'){
   if(!window.confirm('Confirmar a conclusão antecipada desta troca? Se os dois participantes confirmarem dentro do prazo de teste, a troca será concluída de verdade e as avaliações serão liberadas.'))return;
   const response=await early(true);
   if(response.error)throw response.error;
   if(!current())return;
   state=response.data;
   if(!['waiting','completed'].includes(state)){
    toast('A conclusão antecipada não está mais disponível. Atualize suas viagens.');
    return;
   }
  }
  if(state==='waiting'){
   toast('Você já confirmou. Falta a confirmação da outra pessoa dentro do prazo de teste.');
   return;
  }
  if(state==='completed'){
   toast('Troca concluída! As avaliações estão liberadas.');
   await go('trips');
   return;
  }
  const r=await sb.rpc('confirm_exchange_completion',{p_request_id:id});
  if(!current())return;
  if(r.error)throw r.error;
  toast(r.data?'Troca concluída! As avaliações estão liberadas.':'Sua confirmação foi registrada. A outra parte também precisa confirmar.');
  await go('trips');
 }catch(e){
  if(!current())return;
  if(['stay_not_finished_yet','offered_stay_not_finished_yet'].includes(String(e?.message||''))){
   toast('A confirmação estará disponível após o fim das datas da troca.');return;
  }
  err(e);
 }
})}

async function confirmRentalCompletion(id){return runCriticalActionOnce('rental-complete:'+id,async()=>{
 const current=decisionContext();if(!current())return;
 try{const r=await sb.rpc('confirm_rental_completion',{p_booking_id:id});if(!current())return;if(r.error)throw r.error;toast(r.data?'Estadia concluída! As avaliações estão liberadas.':'Sua confirmação foi registrada. O outro participante também precisa confirmar.');await go('trips');}
 catch(e){if(!current())return;if(String(e?.message||'')==='stay_not_finished_yet'){toast('A confirmação estará disponível após a data de saída da hospedagem.');return}err(e)}
})}

function reviewModal(listingId,reviewedUserId,reviewType){
 const owner=user?.id,current=decisionContext();
 if(!current()||!listingId||!reviewedUserId||owner===reviewedUserId||!['host','traveler'].includes(reviewType))return;
 const title=reviewType==='host'?resetText('Avaliar como anfitrião','Review the host','Valorar al anfitrión'):resetText('Avaliar como viajante','Review the traveler','Valorar al viajero');
 const submit=resetText('Publicar avaliação','Post review','Publicar valoración');
 const grades=[
  resetText('Ruim','Poor','Mala'),resetText('Regular','Fair','Regular'),resetText('Bom','Good','Buena'),
  resetText('Muito bom','Very good','Muy buena'),resetText('Excelente','Excellent','Excelente')
 ];
 modal(title,`<form id="userReviewForm" data-no-translate>
  <p class="muted">${resetText('Avalie uma hospedagem ou troca concluída.','Review a completed stay or exchange.','Valora una estancia o un intercambio que haya finalizado.')}</p>
  <label class="label" for="reviewRating">${resetText('Nota de 1 a 5 estrelas','Rating from 1 to 5 stars','Puntuación de 1 a 5 estrellas')}</label>
  <select class="input" id="reviewRating" required><option value="">${resetText('Escolha sua nota','Choose a rating','Elige una puntuación')}</option>
   ${[5,4,3,2,1].map(n=>'<option value="'+n+'">'+'★'.repeat(n)+' · '+grades[n-1]+'</option>').join('')}
  </select>
  <label class="label" for="reviewTitle">${resetText('Título','Title','Título')}</label>
  <input class="input" id="reviewTitle" minlength="3" maxlength="90" required placeholder="${resetText('Resuma sua experiência','Summarize your experience','Resume tu experiencia')}">
  <label class="label" for="reviewText">${resetText('Comentário','Comment','Comentario')}</label>
  <textarea class="input" id="reviewText" minlength="20" maxlength="2000" rows="4" required placeholder="${resetText('Conte como foi a experiência (mínimo 20 caracteres)','Describe your experience (at least 20 characters)','Cuéntanos tu experiencia (mínimo 20 caracteres)')}"></textarea>
  <button class="btn blue block" id="reviewSubmit" type="submit">${submit}</button>
 </form>`);
 const form=$('userReviewForm'),button=$('reviewSubmit');
 const active=()=>current()&&form.isConnected&&form===$('userReviewForm');
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!active()||button.disabled)return;
  const rating=Number($('reviewRating').value),title=$('reviewTitle').value.trim(),review=$('reviewText').value.trim();
  if(!Number.isInteger(rating)||rating<1||rating>5||title.length<3||title.length>90||review.length<20||review.length>2000){
   toast(resetText('Escolha a nota e escreva ao menos 3 caracteres no título e 20 no comentário.','Choose a rating and enter at least 3 characters for the title and 20 for the comment.','Elige una puntuación y escribe al menos 3 caracteres en el título y 20 en el comentario.'));
   return;
  }
  button.disabled=true;button.textContent=resetText('Publicando…','Posting…','Publicando…');
  try{
   const result=await sb.from('user_reviews').insert({listing_id:listingId,reviewer_id:owner,reviewed_user_id:reviewedUserId,review_type:reviewType,rating,title,review});
   if(!active())return;
   if(result.error)throw result.error;
   closeModal();toast(resetText('Avaliação publicada. Obrigado por compartilhar sua experiência!','Review posted. Thank you for sharing your experience!','Valoración publicada. ¡Gracias por compartir tu experiencia!'));
   await publicProfileModal(reviewedUserId);
  }catch(error){
   if(!active())return;
   toast(error?.code==='23505'||error?.message?.includes('duplicate')?
    resetText('Você já avaliou esta pessoa nesta experiência.','You already reviewed this person for this experience.','Ya valoraste a esta persona en esta experiencia.'):
    resetText('Não foi possível publicar a avaliação. Confira se a viagem foi concluída.','Could not post the review. Check that the trip is complete.','No se pudo publicar la valoración. Comprueba que el viaje haya finalizado.'));
  }finally{if(active()){button.disabled=false;button.textContent=submit}}
 });
}

let tripsVersion=0;
async function trips(){
 if(!user?.id){openAuth();return}
 const viewer=user.id,version=++tripsVersion;
 try{watchTripsRealtime()}catch{stopTripsRealtime()}
 try{
 const [br,er]=await Promise.all([sb.from('rental_bookings').select('id,listing_id,renter_id,amount,status,completed_at,created_at,start_date,end_date,listings(title,listing_type,owner_id)').order('created_at',{ascending:false}),sb.from('exchange_requests').select('id,listing_id,requester_id,offered_week_id,message,status,completed_at,created_at,listings(title,owner_id)').order('created_at',{ascending:false})]);
 if(version!==tripsVersion||user?.id!==viewer||page!=='trips')return;
 if(br.error)throw br.error;if(er.error)throw er.error;bookings=br.data||[];exchanges=er.data||[];
 const pending=bookings.filter(x=>x.status==='pending').length+exchanges.filter(x=>x.status==='pending').length;
 const exchangeCards=exchanges.map(x=>{
  const outgoing=x.requester_id===user.id;
  const counterpart=outgoing?x.listings?.owner_id:x.requester_id;
  const offered=outgoing&&x.offered_week_id?weeks.find(w=>w.id===x.offered_week_id):null;
  const statusLabel=x.completed_at?'Concluída':(({pending:'Aguardando resposta',accepted:'Aceita',rejected:'Recusada',cancelled:'Cancelada',completed:'Concluída'})[x.status]||x.status);
  const statusClass=x.status==='accepted'||x.status==='completed'?'positive':x.status==='rejected'||x.status==='cancelled'?'negative':'waiting';
  return '<article class="account-request-card"><div class="account-request-top"><div><span class="request-type exchange-label">TROCA · '+(outgoing?'ENVIADA':'RECEBIDA')+'</span><h3>'+esc(x.listings?.title||'Oferta de troca')+'</h3><small>Solicitada em '+new Date(x.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small>'+'</div><span class="request-status '+statusClass+'">'+esc(statusLabel)+'</span></div>'+(x.message?'<p class="account-request-message">'+esc(x.message)+'</p>':'')+(offered?'<p class="account-request-message"><b>Sua semana oferecida:</b> '+esc(offered.ownerships?.resorts?.name||'Resort')+' · '+date(offered.start_date)+' – '+date(offered.end_date)+'</p>':'')+(outgoing&&x.status==='pending'?'<button class="btn light sm" data-cancelexchange="'+x.id+'">Cancelar proposta</button>':'')+(!outgoing&&x.status==='pending'?(profile?.account_roles?.includes('host')?'<div class="row"><button class="btn green sm" data-respond="accepted" data-request="'+x.id+'" data-requester="'+x.requester_id+'">Aceitar</button><button class="btn red sm" data-respond="rejected" data-request="'+x.id+'" data-requester="'+x.requester_id+'">Recusar</button></div>':'<div class="notice">Ative o modo anfitrião para responder a esta proposta.<br><button class="btn light sm" data-page="profile">Ativar modo anfitrião</button></div>'):'')+(x.status==='accepted'&&counterpart?'<div class="row"><button class="btn blue sm" data-contact="'+counterpart+'">Abrir conversa</button>'+(x.completed_at?'<button class="btn light sm" data-reviewopen data-review-listing="'+x.listing_id+'" data-review-user="'+counterpart+'" data-review-type="'+(outgoing?'host':'traveler')+'">Avaliar como '+(outgoing?'anfitrião':'viajante')+'</button>':'<button class="btn green sm" data-completeexchange="'+x.id+'">Confirmar conclusão</button>')+'</div>':'')+'</article>';
 }).join('');
 $('main').innerHTML='<section class="account-page-hero"><div><span class="home-overline">SUA JORNADA SWAPSTAY</span><h1>Minhas viagens</h1><p>Acompanhe seus pedidos de aluguel e propostas de troca em um só lugar.</p></div><div class="account-hero-stat"><b>'+pending+'</b><small>pendentes</small></div></section>'+
 '<section class="account-summary-grid"><div class="account-summary"><small>Pedidos de aluguel</small><b>'+bookings.length+'</b></div><div class="account-summary"><small>Propostas de troca</small><b>'+exchanges.length+'</b></div><div class="account-summary"><small>Aguardando resposta</small><b>'+pending+'</b></div></section>'+
 '<section class="account-list-section"><div class="account-section-heading"><div><h2>Pedidos de aluguel</h2><p>Solicitações enviadas ou recebidas por você.</p></div><span class="account-count">'+bookings.length+'</span></div>'+
 (bookings.map(b=>'<article class="account-request-card"><div class="account-request-top"><div><span class="request-type">ALUGUEL</span><h3>'+esc(b.listings?.title||'Oferta de aluguel')+'</h3><small>Solicitado em '+new Date(b.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small></div><span class="request-status '+(b.status==='confirmed'||b.status==='completed'?'positive':b.status==='rejected'||b.status==='cancelled'?'negative':'waiting')+'">'+esc(({pending:'Pendente',confirmed:'Confirmado',rejected:'Recusado',cancelled:'Cancelado',completed:'Concluído'})[b.status]||b.status)+'</span></div><div class="account-request-bottom"><strong>'+money(b.amount)+'</strong>'+(b.listings?.owner_id===user.id&&b.status==='pending'?(profile?.account_roles?.includes('host')?'<div class="row"><button class="btn green sm" data-rentalrespond="confirmed" data-booking="'+b.id+'">Aceitar e conversar</button><button class="btn red sm" data-rentalrespond="rejected" data-booking="'+b.id+'">Recusar</button></div>':'<div class="notice">Ative o modo anfitrião para responder a este pedido.<br><button class="btn light sm" data-page="profile">Ativar modo anfitrião</button></div>'):'')+(b.renter_id===user.id&&b.status==='pending'?'<button class="btn light sm" data-cancelrental="'+b.id+'">Cancelar solicitação</button>':'')+(b.status==='confirmed'?'<small class="muted">Cancelamentos após confirmação precisam ser tratados com o suporte.</small>':'')+(b.status==='confirmed'?(b.listings?.owner_id===user.id?'<button class="btn green sm" data-completerental="'+b.id+'">Confirmar estadia concluída</button>':'<button class="btn green sm" data-completerental="'+b.id+'">Confirmar estadia concluída</button>'):'')+(b.status==='completed'?(b.listings?.owner_id===user.id?'<button class="btn light sm" data-reviewopen data-review-listing="'+b.listing_id+'" data-review-user="'+b.renter_id+'" data-review-type="traveler">Avaliar como viajante</button>':'<button class="btn light sm" data-reviewopen data-review-listing="'+b.listing_id+'" data-review-user="'+b.listings?.owner_id+'" data-review-type="host">Avaliar como anfitrião</button>'):'')+'</div></article>').join('')||'<div class="account-empty">Você ainda não tem pedidos de aluguel. Explore as ofertas e encontre sua próxima estadia.</div>')+'</section>'+
 '<section class="account-list-section"><div class="account-section-heading"><div><h2>Propostas de troca</h2><p>Veja o que você enviou, o que recebeu e acompanhe cada etapa.</p></div><span class="account-count">'+exchanges.length+'</span></div>'+
 (exchangeCards||'<div class="account-empty">Suas propostas de troca aparecerão aqui quando você enviar ou receber uma solicitação.</div>')+'</section>';
 }catch(error){
  if(version!==tripsVersion||user?.id!==viewer||page!=='trips')return;
  console.warn('Minhas viagens',error?.code||error?.name);
  $('main').innerHTML='<section class="card"><h1>Minhas viagens</h1><p>Não foi possível consultar suas viagens agora.</p><button class="btn blue" data-page="trips">Tentar novamente</button></section>';
 }
}

async function respondRental(id,decision){
 return runCriticalActionOnce('rental-response:'+id,async()=>{
  const owner=user?.id,current=decisionContext();
  if(!current()||!confirm(decision==='confirmed'?'Confirmar este aluguel?':'Recusar este pedido de aluguel?'))return;
  try{
   await callApi('respond_rental_booking',{booking_id:id,decision},owner);
   if(!current())return;
   toast('Resposta enviada.');await go('trips');
  }catch(e){
   if(!current())return;
   if(e.message==='account_changed'){toast('A conta mudou. Confira suas viagens antes de tentar novamente.');return}
   err(e);
  }
 });
}

function cancelTravelRequest(kind,id){
 const rental=kind==='rental';
 return runCriticalActionOnce(kind+'-cancel:'+id,async()=>{
  const current=decisionContext();
  if(!id||!current())return;
  if(!confirm(rental?'Cancelar esta solicitação de aluguel? A semana continuará disponível para outros viajantes.':'Cancelar esta proposta?'))return;
  try{
   const result=rental?await sb.rpc('cancel_rental_booking',{p_booking_id:id}):
     await sb.rpc('cancel_exchange_request',{p_request_id:id});
   if(!current())return;
   if(result.error)throw result.error;
   toast(rental?'Solicitação de aluguel cancelada.':'Proposta cancelada.');
   await go('trips');
  }catch(error){if(current())err(error)}
 });
}
async function cancelRental(id){return cancelTravelRequest('rental',id)}

async function respondExchange(id,decision,requesterId){return runCriticalActionOnce('exchange-response:'+id,async()=>{
 const current=decisionContext();if(!current())return;
 if(!confirm(decision==='accepted'?'Aceitar este pedido e liberar a conversa no Chat?':'Recusar este pedido de troca?'))return;
 try{
  const response=await sb.rpc('respond_exchange_request',{p_request_id:id,p_decision:decision});
  if(!current())return;
  if(response.error)throw response.error;
  const requestRow=Array.isArray(response.data)?response.data[0]:response.data;
  const targetRequester=requestRow?.requester_id||requesterId;
  if(decision==='accepted'&&targetRequester){
   // A função do banco já cria a conversa no aceite. Primeiro recuperamos essa conversa;
   // só tentamos criar uma nova se ela ainda não aparecer na lista.
   let conversationId=null;
   const listed=await sb.rpc('my_conversations');
   if(!current())return;
   if(!listed.error){
    const existing=(listed.data||[]).find(c=>c.other_user_id===targetRequester);
    if(existing)conversationId=existing.conversation_id;
   }
   if(!conversationId){
    const started=await sb.rpc('start_conversation',{p_other_user_id:targetRequester});
    if(!current())return;
    if(started.error)throw started.error;
    conversationId=started.data;
   }
   if(!conversationId)throw new Error('A proposta foi aceita, mas a conversa ainda não apareceu. Abra Mensagens e atualize a lista.');
   activeChat=conversationId;
   toast('Pedido aceito! Abrindo conversa…');
   await go('chatroom');return;
  }
  toast(decision==='accepted'?'Pedido aceito!':'Solicitação recusada.');
  chatTab='requests';requestTab='received';await go(page==='trips'?'trips':'chat');
 }catch(e){if(current())err(e)}
})}

async function cancelExchange(id){return cancelTravelRequest('exchange',id)}

let inboxSequence=0,roomSequence=0,startChatSequence=0,unreadSequence=0;
window.addEventListener('ss-account-change',()=>{
 inboxSequence++;roomSequence++;startChatSequence++;unreadSequence++;
 clearTimeout(chatReconnectTimer);chatReconnectTimer=null;chatReconnectAttempts=0;
 conversations=[];
});
async function chats(){
 const owner=user?.id,route=navigationVersion,version=++inboxSequence;
 const current=()=>owner&&user?.id===owner&&!window.__ssSignedOut&&page==='chat'&&route===navigationVersion&&version===inboxSequence;
 if(!current())return;
 if(requestChannel){sb.removeChannel(requestChannel);requestChannel=null;}
 const [cr,rr]=await Promise.all([
  sb.rpc('my_conversations'),
  sb.from('exchange_requests').select('id,listing_id,requester_id,offered_week_id,message,status,created_at').eq('status','pending').order('created_at',{ascending:false}).limit(100)
 ]);
 if(!current())return;
 if(cr.error)throw cr.error;
 conversations=cr.data||[];
 const chatPersonIds=[...new Set(conversations.map(c=>c.other_user_id).filter(Boolean))];
 if(chatPersonIds.length){const people=await sb.from('profiles').select('id,avatar_url').in('id',chatPersonIds);if(!current())return;if(people.error)console.warn('Chat avatars',people.error);else{const avatarMap=Object.fromEntries((people.data||[]).map(p=>[p.id,p.avatar_url]));conversations=conversations.map(c=>({...c,other_user_avatar:avatarMap[c.other_user_id]||null}));}}
 let requestLoadError=rr.error||null;
 const convIds=conversations.map(c=>c.conversation_id);
 if(convIds.length){
  const ur=await sb.from('messages').select('conversation_id').in('conversation_id',convIds).neq('sender_id',user.id).is('read_at',null);
  if(!current())return;
  if(ur.error){console.warn('Unread messages count',ur.error);unreadMessageCount=0}
  else{const counts={};(ur.data||[]).forEach(m=>counts[m.conversation_id]=(counts[m.conversation_id]||0)+1);conversations=conversations.map(c=>({...c,unread_count:counts[c.conversation_id]||0}));unreadMessageCount=Object.values(counts).reduce((a,b)=>a+b,0)}
 }else unreadMessageCount=0;
 drawNav();
 const rows=rr.error?[]:(rr.data||[]),listingIds=[...new Set(rows.map(x=>x.listing_id))];
 let listingMap={},profileMap={};
 if(listingIds.length){const x=await sb.from('listings').select('id,title,owner_id,week_id,listing_type,description,location,price,currency,image_urls,resort_id').in('id',listingIds);if(!current())return;if(x.error){requestLoadError=x.error;console.warn('Exchange request listings',x.error)}else listingMap=Object.fromEntries((x.data||[]).map(v=>[v.id,v]))}
 const participantIds=[...new Set([...rows.map(x=>x.requester_id),...Object.values(listingMap).map(x=>x.owner_id)].filter(Boolean))];
 if(participantIds.length){const x=await sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge').in('id',participantIds);if(!current())return;if(x.error){requestLoadError=requestLoadError||x.error;console.warn('Exchange request profiles',x.error)}else profileMap=Object.fromEntries((x.data||[]).map(v=>[v.id,v]))}
 const weekIds=[...new Set([...Object.values(listingMap).map(x=>x.week_id),...rows.map(x=>x.offered_week_id).filter(Boolean)])];
 let weekMap={};
 if(weekIds.length){const wr=await sb.from('weeks').select('id,start_date,end_date,status,ownerships:ownerships(unit_identifier,ownership_type,resorts:resorts(name,city,state,country))').in('id',weekIds);if(!current())return;if(wr.error){requestLoadError=requestLoadError||wr.error;console.warn('Exchange week details',wr.error)}else weekMap=Object.fromEntries((wr.data||[]).map(w=>[w.id,w]));}

 const incoming=rows.filter(x=>listingMap[x.listing_id]?.owner_id===user.id).map(x=>({...x,listing:listingMap[x.listing_id],requester:profileMap[x.requester_id],targetWeek:weekMap[listingMap[x.listing_id]?.week_id],offeredWeek:weekMap[x.offered_week_id],counterpart_id:x.requester_id}));
 const outgoing=rows.filter(x=>x.requester_id===user.id).map(x=>({...x,listing:listingMap[x.listing_id],requester:profileMap[listingMap[x.listing_id]?.owner_id],targetWeek:weekMap[listingMap[x.listing_id]?.week_id],offeredWeek:weekMap[x.offered_week_id],counterpart_id:listingMap[x.listing_id]?.owner_id}));
 const pendingCount=incoming.length;
 const requestRows=(requestTab==='received'?incoming:outgoing);
 const requestCards=requestRows.map(x=>{
  const person=x.requester||{},name=person.full_name?.trim()||'Viajante SwapStay';
  const avatar=person.avatar_url?'<img src="'+esc(person.avatar_url)+'" alt="">':'<i>'+esc(name[0]||'U')+'</i>';
  return '<article class="message-request-card"><div class="message-request-person"><span class="message-request-avatar">'+avatar+'</span><div><b>'+esc(name)+'</b><small>'+(person.username?'@'+esc(person.username)+' · ':'')+([person.city,person.state,person.country].filter(Boolean).join(', ')?esc([person.city,person.state,person.country].filter(Boolean).join(', '))+' · ':'')+(person.has_verified_badge?'✓ Perfil verificado · ':'')+new Date(x.created_at).toLocaleDateString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small></div><button class="btn light sm" data-publicprofile="'+(x.counterpart_id||x.requester_id)+'">Ver perfil</button><span class="message-request-tag">PEDIDO DE TROCA</span></div><div class="message-request-body"><b>'+esc(x.listing?.title||'Oferta de troca')+'</b><p>'+(x.message?esc(x.message):requestTab==='received'?'Enviou uma solicitação para conversar sobre sua semana.':'Você enviou uma solicitação para esta oferta.')+'</p>'+(x.targetWeek?'<div class="exchange-week-detail"><b>Semana anunciada</b><span>'+esc(x.targetWeek.ownerships?.resorts?.name||'Resort')+' · '+esc([x.targetWeek.ownerships?.resorts?.city,x.targetWeek.ownerships?.resorts?.country].filter(Boolean).join(', '))+'</span><small>'+date(x.targetWeek.start_date)+' – '+date(x.targetWeek.end_date)+(x.targetWeek.ownerships?.unit_identifier?' · Unidade '+esc(x.targetWeek.ownerships.unit_identifier):'')+'</small></div>':'')+(x.offeredWeek?'<div class="exchange-week-detail offered"><b>Semana oferecida pelo solicitante</b><span>'+esc(x.offeredWeek.ownerships?.resorts?.name||'Resort')+' · '+esc([x.offeredWeek.ownerships?.resorts?.city,x.offeredWeek.ownerships?.resorts?.country].filter(Boolean).join(', '))+'</span><small>'+date(x.offeredWeek.start_date)+' – '+date(x.offeredWeek.end_date)+(x.offeredWeek.ownerships?.unit_identifier?' · Unidade '+esc(x.offeredWeek.ownerships.unit_identifier):'')+'</small></div>':'<div class="exchange-week-detail offered"><small>O solicitante ainda não indicou uma semana própria.</small></div>')+(person.bio?'<p class="muted small">'+esc(person.bio)+'</p>':'')+'<button class="btn light sm" data-listing="'+x.listing_id+'">Ver anúncio completo</button></div>'+(requestTab==='received'?'<div class="message-request-actions"><button class="btn red sm" data-msgrequestdecline="'+x.id+'" data-requester="'+x.requester_id+'">Recusar</button><button class="btn blue sm" data-msgrequestaccept="'+x.id+'" data-requester="'+x.requester_id+'">Aceitar e conversar</button></div>':'<div class="message-request-foot"><span class="request-status waiting">Aguardando resposta</span><span>O chat será liberado quando o proprietário aceitar.</span></div>')+'</article>';
 }).join('');
 $('main').innerHTML='<section class="account-page-hero"><div><span class="home-overline">CONEXÕES SWAPSTAY</span><h1>Mensagens</h1><p>Converse com viajantes e gerencie solicitações de troca.</p></div><div class="account-hero-stat"><b>'+conversations.length+'</b><small>conversas</small></div></section>'+
 '<div class="chat-main-tabs"><button class="'+(chatTab==='messages'?'active':'')+'" data-chatmain="messages">Conversas</button><button class="'+(chatTab==='requests'?'active':'')+'" data-chatmain="requests">Solicitações '+(pendingCount?'<i>'+pendingCount+'</i>':'')+'</button></div>'+(requestLoadError&&chatTab==='requests'?'<div class="notice">Não foi possível carregar todos os detalhes das solicitações. Suas conversas continuam disponíveis. Atualize a tela para tentar novamente.</div>':'')+
 (chatTab==='messages'?'<section class="chat-list-panel"><div class="chat-list-heading"><div><h2>Suas conversas</h2><p>As conversas liberadas ficam aqui.</p></div></div>'+(conversations.map(c=>'<button class="chat-list-item '+(c.unread_count?'chat-unread':'')+'" data-openchat="'+c.conversation_id+'"><span class="chat-list-avatar">'+esc((c.other_user_name||'U')[0])+'</span><span class="chat-list-copy"><b>'+esc(c.other_user_name||'Usuário')+'</b><small>'+(c.unread_count?'<strong>'+c.unread_count+' não lida(s) · </strong>':'')+esc(c.last_message||'Inicie uma conversa')+'</small></span>'+(c.unread_count?'<i class="chat-unread-badge">'+c.unread_count+'</i>':'')+'<span class="chat-list-arrow">›</span></button>').join('')||'<div class="account-empty"><h3>Suas conversas começam aqui</h3><p>Quando uma solicitação de troca for aceita, o chat ficará disponível aqui.</p><button class="btn blue" data-page="explore">Explorar oportunidades</button></div>')+'</section>':
 '<section class="chat-list-panel"><div class="chat-request-tabs"><button class="'+(requestTab==='received'?'active':'')+'" data-chatrequesttab="received">Recebidas '+(incoming.length?'<i>'+incoming.length+'</i>':'')+'</button><button class="'+(requestTab==='sent'?'active':'')+'" data-chatrequesttab="sent">Enviadas</button></div><div class="message-request-intro"><span>'+navIcon('messages-square')+'</span><div><b>Solicitações de mensagem</b><p>Você decide quais pedidos podem iniciar uma conversa.</p></div></div>'+(requestCards||'<div class="account-empty"><h3>'+(requestTab==='received'?'Nenhum pedido por enquanto':'Nenhuma solicitação enviada')+'</h3><p>'+(requestTab==='received'?'Quando alguém solicitar uma troca, o pedido aparecerá aqui sem abrir sua conversa automaticamente.':'Os pedidos que você enviar ficarão aguardando a aprovação do proprietário.')+'</p></div>')+'</section>');
 requestChannel=sb.channel('exchange-requests-'+user.id).on('postgres_changes',{event:'*',schema:'public',table:'exchange_requests'},async payload=>{if(!current())return;const row=payload.new||{};if(payload.eventType==='INSERT'){toast('Você recebeu um novo pedido de troca.');await chats();return}if(payload.eventType==='UPDATE'&&row.requester_id===user.id){if(row.status==='accepted'){toast('Seu pedido foi aceito! Abrindo conversa…');const fresh=await sb.rpc('my_conversations');if(!current())return;const offer=await sb.from('listings').select('owner_id').eq('id',row.listing_id).maybeSingle();if(!current())return;if(!fresh.error&&!offer.error){conversations=fresh.data||[];const c=conversations.find(x=>x.other_user_id===offer.data?.owner_id);if(c){activeChat=c.conversation_id;await go('chatroom');return}}}await chats()}}).subscribe((status,error)=>{if(!current())return;if(error)console.warn('SwapStay exchange realtime',status,error);if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')toast('A atualização dos pedidos de troca está instável. Atualize Mensagens para sincronizar.');});
}

async function openChat(otherId){
 const owner=user?.id,route=navigationVersion,seq=++startChatSequence,source=page;
 const current=()=>seq===startChatSequence&&owner===user?.id&&route===navigationVersion&&source===page&&!window.__ssSignedOut;
 try{
  if(!user)throw new Error('Entre na sua conta para conversar.');
  if(!otherId)throw new Error('Não foi possível identificar a pessoa desta conversa.');
  let conversationId=null;
  const started=await sb.rpc('start_conversation',{p_other_user_id:otherId});
  if(!current())return;
  if(!started.error)conversationId=started.data;
  // Recuperação para conversas existentes caso o RPC de início tenha falha transitória.
  if(!conversationId){
   const listed=await sb.rpc('my_conversations');
   if(!current())return;
   if(!listed.error){
    const existing=(listed.data||[]).find(c=>c.other_user_id===otherId);
    if(existing)conversationId=existing.conversation_id;
   }
  }
  if(!conversationId)throw started.error||new Error('Não foi possível localizar ou iniciar esta conversa. Atualize Mensagens e tente novamente.');
  activeChat=conversationId;
  await go('chatroom');
 }catch(e){if(current())err(e)}
}

async function chatroom(){
 if(!activeChat){await go('chat');return}
 const owner=user?.id,roomId=activeChat,route=navigationVersion,version=++roomSequence;
 const current=()=>!!owner&&owner===user?.id&&route===navigationVersion&&version===roomSequence&&
   page==='chatroom'&&roomId===activeChat&&!window.__ssSignedOut;
 if(!current())return;
 const oldForm=$('sendform');
 const sameRoom=oldForm?.dataset.room===String(roomId)&&oldForm.dataset.owner===String(owner);
 if(!sameRoom){
  chatReconnectAttempts=0;
  if(oldForm){$('messageinput').disabled=true;oldForm.querySelector('button[type=submit]').disabled=true}
 }
 clearTimeout(chatReconnectTimer);chatReconnectTimer=null;
 const refreshed=await sb.rpc('my_conversations');
 if(!current())return;
 if(refreshed.error)throw refreshed.error;
 conversations=refreshed.data||[];
 const c=conversations.find(x=>x.conversation_id===roomId);
 if(!c)throw new Error('Esta conversa não está vinculada à sua conta. Volte às Mensagens e abra uma conversa disponível.');
 const title=(c.other_user_name||'Viajante').trim()||'Viajante';
 const personResult=await sb.from('profile_directory').select('full_name,avatar_url,has_verified_badge').eq('id',c.other_user_id).maybeSingle();
 if(!current())return;
 const person=personResult.error?{}:(personResult.data||{});
 const avatarMarkup=person.avatar_url?'<img src="'+esc(person.avatar_url)+'" alt="">':esc((title||'V')[0].toUpperCase());
 const r=await sb.from('messages').select('id,sender_id,content,created_at,read_at').eq('conversation_id',roomId).order('created_at',{ascending:false}).limit(30);
 if(!current())return;
 if(r.error)throw r.error;
 const messageRows=(r.data||[]).reverse();
 const marked=await sb.rpc('mark_conversation_read',{p_conversation_id:roomId});
 if(!current())return;
 if(marked.error)console.warn('Could not mark chat as read',marked.error);
 const noticeRead=await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).eq('conversation_id',roomId).eq('type','message').is('read_at',null);
 if(!current())return;
 if(noticeRead.error)console.warn('Could not mark message notifications as read',noticeRead.error);
 await refreshUnreadMessageCount().catch(e=>console.warn('Unread count',e));
 if(!current())return;
 const draft=sameRoom&&oldForm.isConnected?$('messageinput').value:'';
 $('main').innerHTML='<section class="chat-room"><header class="chat-room-header"><button class="btn light sm chat-back" data-page="chat" aria-label="Voltar às mensagens">‹</button><span class="chat-list-avatar">'+avatarMarkup+'</span><div class="chat-room-person"><b>'+esc(title)+'</b><small>'+(person.has_verified_badge?'Perfil verificado · ':'')+'Conversa privada SwapStay</small></div><button class="btn light sm chat-profile-btn" data-publicprofile="'+c.other_user_id+'">Ver perfil</button></header><div id="chatConnectionStatus" class="chat-connection-status" role="status">Conectando mensagens em tempo real…</div><div id="msglist" class="chat-message-list">'+messageRows.map(m=>'<div class="message-row '+(m.sender_id===user.id?'sent':'received')+'" data-message-id="'+esc(m.id)+'"><div class="message '+(m.sender_id===user.id?'mine':'')+'">'+esc(m.content)+'<small>'+new Date(m.created_at).toLocaleTimeString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR',{hour:'2-digit',minute:'2-digit'})+'</small></div></div>').join('')+'</div><form id="sendform" class="chat-compose"><input class="input" id="messageinput" maxlength="4000" required autocomplete="off" aria-label="Mensagem" placeholder="Digite uma mensagem…"><button class="btn blue" aria-label="Enviar mensagem" type="submit"><span>Enviar</span><b aria-hidden="true">↑</b></button></form></section>';
 const form=$('sendform');
 form.dataset.room=roomId;form.dataset.owner=owner;
 // Follow the visual viewport when the software keyboard opens or the device rotates.
 const room=form.closest('.chat-room'), viewport=window.visualViewport;
 const layoutEvents=new AbortController(), options={signal:layoutEvents.signal};
 const fitRoom=()=>{
  const bottom=document.getElementById('bottom');
  const nav=bottom?.getBoundingClientRect();
  const height=viewport?.height||window.innerHeight;
  const top=viewport?.offsetTop||0;
  const compact=window.innerWidth<=760||height<480;
  const keyboard=height<window.innerHeight-110;
  const inset=!keyboard&&nav?.height&&nav.top<top+height?Math.max(0,top+height-nav.top):0;
  room.classList.toggle('chat-compact',compact);
  room.style.setProperty('--chat-top',top+'px');
  const available=height-inset-(compact?0:Math.max(0,room.getBoundingClientRect().top-top)+16);
  room.style.setProperty('--chat-height',Math.max(0,available)+'px');
  room.classList.toggle('chat-tight',available<350);
 };
 const watchRoom=new MutationObserver(()=>{
  if(!room.isConnected){layoutEvents.abort();watchRoom.disconnect()}
 });
 watchRoom.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('resize',fitRoom,options);
 viewport?.addEventListener('resize',fitRoom,options);
 viewport?.addEventListener('scroll',fitRoom,options);
 fitRoom();
 $('messageinput').value=draft;
 const msglist=$('msglist');if(msglist)msglist.scrollTop=msglist.scrollHeight;
 attachEmojiPicker($('messageinput'));
 let sending=false;
 $('sendform').addEventListener('submit',async e=>{
  e.preventDefault();
  if(!current()||sending||!form.isConnected)return;
  const input=$('messageinput'),original=input.value,content=original.trim();
  if(!content)return;
  sending=true;
  const button=e.submitter||form.querySelector('button[type=submit]');if(button){button.disabled=true;button.setAttribute('aria-busy','true')}
  try{
   const ins=await sb.rpc('send_message',{p_conversation_id:roomId,p_content:content});
   if(!current()||!form.isConnected)return;
   if(ins.error)throw ins.error;
   if(input.value===original)input.value='';
   const list=$('msglist');if(list&&!list.querySelector('[data-message-id="'+ins.data+'"]')){list.insertAdjacentHTML('beforeend','<div class="message-row sent" data-message-id="'+esc(ins.data)+'"><div class="message mine">'+esc(content)+'<small>'+new Date().toLocaleTimeString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR',{hour:'2-digit',minute:'2-digit'})+'</small></div></div>');list.scrollTop=list.scrollHeight}
  }catch(e){if(current()&&form.isConnected)err(e)}
  finally{sending=false;if(button){button.disabled=false;button.removeAttribute('aria-busy')}}
 });
 if(chatChannel){
  const previous=chatChannel;chatChannel=null;
  await sb.removeChannel(previous).catch(()=>{});
  if(!current())return;
 }
 chatChannel=sb.channel('chat-'+roomId).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+roomId},async payload=>{
  if(!current())return;
  const m=payload.new;if(m.sender_id===user.id)return;
  const el=$('msglist');
  if(el&&page==='chatroom'&&roomId===m.conversation_id&&!el.querySelector('[data-message-id="'+m.id+'"]')){
   el.insertAdjacentHTML('beforeend','<div class="message-row received" data-message-id="'+esc(m.id)+'"><div class="message">'+esc(m.content)+'<small>'+new Date(m.created_at).toLocaleTimeString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR',{hour:'2-digit',minute:'2-digit'})+'</small></div></div>');
   el.scrollTop=el.scrollHeight;
   const read=await sb.rpc('mark_conversation_read',{p_conversation_id:roomId});
   if(!current())return;
   if(read.error)console.warn(read.error);
   await refreshUnreadMessageCount();
  }
 }).subscribe((status,error)=>{
  if(!current())return;
  if(status==='SUBSCRIBED'){chatReconnectAttempts=0;if(chatReconnectTimer){clearTimeout(chatReconnectTimer);chatReconnectTimer=null;}}
  else if(['CHANNEL_ERROR','TIMED_OUT','CLOSED'].includes(status)&&page==='chatroom'&&roomId){
   if(chatReconnectTimer)clearTimeout(chatReconnectTimer);
   if(chatReconnectAttempts<4){const delay=Math.min(1200*Math.pow(2,chatReconnectAttempts++),12000);chatReconnectTimer=setTimeout(function reconnect(){
    if(!current())return;
    if(sending){chatReconnectTimer=setTimeout(reconnect,500);return}
    chatroom().catch(e=>console.warn('Chat reconnect',e));
   },delay);}
  }
  const statusEl=$('chatConnectionStatus');
  if(statusEl){
   statusEl.textContent=status==='SUBSCRIBED'?'Conectado · mensagens em tempo real':status==='CHANNEL_ERROR'||status==='TIMED_OUT'?'Conexão instável · suas mensagens continuam salvas; atualize para sincronizar.':status==='CLOSED'?'Conexão encerrada · volte às mensagens e abra a conversa novamente.':'Conectando mensagens em tempo real…';
   statusEl.dataset.state=status==='SUBSCRIBED'?'online':'offline';
  }
  if(error)console.warn('SwapStay chat realtime',status,error);
 });

}

function pushKeyBytes(base64String){
 const padding='='.repeat((4-base64String.length%4)%4);
 const raw=atob((base64String+padding).replace(/-/g,'+').replace(/_/g,'/'));
 return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));
}

function withPushTimeout(promise,ms,message){
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(message)),ms)})]).finally(()=>clearTimeout(timer));
}

async function requestNotificationPermissionSafely(){
 if(!('Notification' in window))return 'unsupported';
 const current=Notification.permission;
 if(current!=='default')return current;
 let timer;
 try{
  return await Promise.race([
   Notification.requestPermission(),
   new Promise(resolve=>{timer=setTimeout(()=>resolve('default'),10000)})
  ]);
 }catch(error){
  console.warn('Notification permission request failed',error);
  return Notification.permission||'default';
 }finally{if(timer)clearTimeout(timer)}
}

function pushDeviceId(){
 const key='swapstay_push_device_id';
 try{let id=localStorage.getItem(key);if(!id){id=crypto.randomUUID();localStorage.setItem(key,id)}return id}
 catch(_){return crypto.randomUUID()}
}

async function registerPushDevice(payload,owner=user?.id,retry={used:false}){
 const login=()=>new Error('Sua sessão expirou. Entre novamente para ativar as notificações.');
 for(let refresh=false;;refresh=true){
  if(!owner||user?.id!==owner)throw login();
  let sessionResult;
  try{
   sessionResult=await withPushTimeout(refresh?sb.auth.refreshSession():sb.auth.getSession(),12000,'Sessão indisponível');
  }catch{throw login()}
  const session=sessionResult?.data?.session;
  if(sessionResult?.error||!session?.access_token||session.user?.id!==owner||user?.id!==owner)throw login();
  const response=await fetch(SUPA_URL+'/functions/v1/push-register',{
   method:'POST',mode:'cors',cache:'no-store',redirect:'error',
   headers:{apikey:SUPA_KEY,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
   body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)
  });
  if(user?.id!==owner)throw login();
  if(response.status===401){
   if(retry.used)throw login();
   retry.used=true;continue;
  }
  const data=await response.json().catch(()=>null);
  if(user?.id!==owner)throw login();
  if(!response.ok||!data||(payload.permission_state==='granted'&&(data.registered!==true||data.push_enabled===false))){
   const error=new Error('Falha no registro do dispositivo (HTTP '+response.status+'). Tente novamente.');
   error.replaceSubscription=[400,410].includes(response.status)&&['invalid_subscription','invalid_endpoint','endpoint_gone'].includes(data?.error);
   throw error;
  }
  return {data,error:null};
 }
}

async function syncPushSubscription(manager,key,owner,deviceId){
 let sub=await withPushTimeout(manager.getSubscription(),8000,'Não foi possível consultar a inscrição.');
 const retry={used:false};
 for(let round=0;round<2;round++){
  if(user?.id!==owner)throw new Error('A conta mudou. Entre novamente.');
  const reused=!!sub;
  if(!sub)sub=await withPushTimeout(manager.subscribe({userVisibleOnly:true,applicationServerKey:key}),12000,'Não foi possível criar a inscrição.');
  const old=sub.options?.applicationServerKey;
  let raw;
  try{raw=sub.toJSON()}catch{}
  const invalid=!raw?.endpoint||!raw.keys?.auth||!raw.keys?.p256dh||
   (sub.expirationTime!=null&&sub.expirationTime<=Date.now())||
   (old&&(old.byteLength!==key.length||key.some((byte,i)=>byte!==new Uint8Array(old)[i])));
  if(!invalid){
   try{
    return await registerPushDevice({provider:'webpush',platform:'web',device_id:deviceId,subscription:raw,reused,permission_state:'granted',user_agent:navigator.userAgent},owner,retry);
   }catch(error){if(!error.replaceSubscription||round===1)throw error}
  }
  if(user?.id!==owner||round===1||!await withPushTimeout(sub.unsubscribe(),8000,'Inscrição indisponível.'))throw new Error('Não foi possível renovar a inscrição. Tente novamente.');
  sub=null;
 }
}

let pushRegistrationTask=null;
function enablePushNotifications(){
 const owner=user?.id;
 if(pushRegistrationTask&&pushRegistrationTask.owner!==owner)return Promise.reject(new Error('A conta mudou. Tente novamente.'));
 if(!pushRegistrationTask){
  const promise=activatePush().catch(error=>{
   // Permission can succeed even when enrollment fails. Re-read this device only.
   if(owner&&owner===user?.id&&page==='notifications'){
    void refreshPushPanel(document.querySelector('.device-push'),owner);
   }
   throw error;
  }).finally(()=>{pushRegistrationTask=null});
  pushRegistrationTask={owner,promise};
 }
 return pushRegistrationTask.promise;
}
async function activatePush(){
 const owner=user?.id;
 if(!user){toast('Entre na sua conta para ativar as notificações.');return}
 if(pushEnvironment()==='install')throw new Error(pushText(...pushMessages.install));
 if(!window.isSecureContext)throw new Error('O Push exige HTTPS. Abra o SwapStay pelo endereço oficial.');
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw new Error('Este navegador não oferece suporte a notificações push. Use Chrome ou Edge atualizado; no iPhone, abra o SwapStay pela tela inicial.');
 const deviceId=pushDeviceId();
 const permission=await requestNotificationPermissionSafely();
 if(user?.id!==owner)throw new Error('A conta mudou. Entre novamente.');
 if(permission!=='granted'){
  if(page==='notifications')void refreshPushPanel(document.querySelector('.device-push'),owner);
  await registerPushDevice({provider:'webpush',platform:'web',device_id:deviceId,permission_state:permission==='denied'?'denied':'default',user_agent:navigator.userAgent},owner).catch(()=>console.warn('push permission state could not be saved'));
  if(permission==='denied')throw new Error(pushText(...pushMessages.denied));
  throw new Error(pushText('Permissão não confirmada. Tente novamente quando quiser.','Permission not confirmed. Try again when ready.','Permiso sin confirmar. Vuelve a intentarlo cuando quieras.'));
 }
 toast('Preparando este dispositivo para receber alertas…');
 await withPushTimeout(navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}),10000,'O registro do serviço de notificações demorou demais. Atualize a página e tente novamente.');
 const reg=await withPushTimeout(navigator.serviceWorker.ready,12000,'O serviço de notificações demorou demais para iniciar. Atualize a página e tente novamente.');
 if(!reg?.active)throw new Error('O serviço de notificações não ficou ativo. Recarregue a página e tente novamente.');
 const keyResponse=await fetch(SUPA_URL+'/functions/v1/push-dispatch?action=public-key',{method:'GET',headers:{apikey:SUPA_KEY},cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!keyResponse.ok){let detail='';try{detail=(await keyResponse.json()).error||''}catch(_){}throw new Error(detail||'O servidor de notificações não respondeu (HTTP '+keyResponse.status+').')}
 const keyData=await keyResponse.json();if(!keyData.publicKey)throw new Error('O servidor não disponibilizou a chave pública de notificações.');
 await syncPushSubscription(reg.pushManager,pushKeyBytes(keyData.publicKey),owner,deviceId);
 if(user?.id!==owner)throw new Error('A conta mudou. Entre novamente.');
 toast(pushText('Aparelho registrado para notificações.','Device registered for notifications.','Dispositivo registrado para notificaciones.'));
 if(page==='notifications')await refreshPushPanel(document.querySelector('.device-push'),owner);
}

async function disablePushNotifications(){
 const owner=user?.id;
 if(!owner)return;
 const reg=await navigator.serviceWorker.getRegistration('/');
 const sub=await reg?.pushManager?.getSubscription();
 if(owner!==user?.id)return;
 if(sub){
  const removed=await sb.from('push_subscriptions').delete().eq('user_id',owner).eq('endpoint',sub.endpoint);
  if(removed.error)throw removed.error;
  if(owner!==user?.id)return;
  await sub.unsubscribe().catch(()=>false);
 }
 if(owner!==user?.id)return;
 if(page==='notifications')await refreshPushPanel(document.querySelector('.device-push'),owner);
 toast(pushText('Alertas desativados neste aparelho.','Alerts disabled on this device.','Alertas desactivadas en este dispositivo.'));
}

async function refreshUnreadMessageCount(){
 const owner=user?.id,seq=++unreadSequence;
 if(!owner){unreadMessageCount=0;drawNav();return}
 const r=await sb.from('messages').select('id',{count:'exact',head:true}).neq('sender_id',owner).is('read_at',null);
 if(seq!==unreadSequence||owner!==user?.id||window.__ssSignedOut)return;
 if(r.error)throw r.error;
 unreadMessageCount=r.count||0;drawNav();
}

function notificationTypeLabel(type){
 const labels={story_like:'Curtida no story',story_comment:'Comentário no story',message:'Nova mensagem',like:'Curtida',comment:'Comentário',follow:'Novo seguidor',booking:'Reserva',rental_request:'Pedido de aluguel',rental_status:'Atualização de aluguel',exchange_request:'Pedido de troca',exchange_request_sent:'Solicitação enviada',exchange_status:'Atualização de troca',review:'Nova avaliação',review_prompt:'Conte como foi sua experiência',club_post:'Nova conversa no seu Club',listing_match:'Nova oferta para sua busca',review_reply:'Resposta à avaliação',verification:'Verificação',verification_status:'Status da verificação',new_post:'Nova publicação',group_invite:'Convite para grupo',group_join_request:'Pedido para entrar em grupo',group_join_approved:'Entrada no grupo aprovada',group_removed:'Atualização de grupo',luma_invite:'Convite da Luma'};
 return labels[type]||'Atualização do SwapStay';
}

function notificationTypeIcon(type){
 if(type==='luma_invite')return navIcon('circle-help');
 if(type==='message')return navIcon('messages-square');
 if(type==='like')return navIcon('heart');
 if(type==='follow')return navIcon('users-round');
 if(type==='comment')return navIcon('message-circle');
 if(type.startsWith('rental')||type.startsWith('exchange')||type==='booking')return navIcon('calendar-days');
 if(type.startsWith('review'))return navIcon('star');
 if(type.startsWith('verification'))return navIcon('user-round');
 if(type.startsWith('group_'))return navIcon('users-round');
 return navIcon('bell');
}

const pushText=(pt,en,es)=>({pt,en,es})[appLanguage]||pt;
const pushMessages={
 checking:['Conferindo este aparelho…','Checking this device…','Comprobando este dispositivo…'],
 install:['No iPhone ou iPad, adicione o SwapStay à Tela de Início e abra pelo ícone.','On iPhone or iPad, add SwapStay to the Home Screen, then open its icon.','En iPhone o iPad, añade SwapStay a la pantalla de inicio y abre el icono.'],
 unsupported:['Este navegador não oferece notificações push.','This browser does not support push notifications.','Este navegador no admite notificaciones push.'],
 denied:['As notificações estão bloqueadas. Libere a permissão nos ajustes do navegador ou do aparelho.','Notifications are blocked. Allow them in browser or device settings.','Las notificaciones están bloqueadas. Permítelas en los ajustes del navegador o del dispositivo.'],
 permission:['Autorize os alertas ao ativar as notificações neste aparelho.','Allow alerts when enabling notifications on this device.','Permite las alertas al activar las notificaciones en este dispositivo.'],
 missing:['Permissão concedida. Falta registrar este aparelho na sua conta.','Permission granted. Register this device with your account.','Permiso concedido. Falta registrar este dispositivo en tu cuenta.'],
 expired:['A inscrição deste aparelho venceu. Renove para voltar a receber avisos.','This device registration expired. Renew it to receive alerts again.','El registro de este dispositivo caducó. Renuévalo para recibir alertas.'],
 paused:['Os alertas push estão pausados na conta.','Push alerts are paused for your account.','Las alertas push están en pausa en tu cuenta.'],
 active:['Aparelho registrado e alertas ativados na conta.','Device registered and alerts enabled on your account.','Dispositivo registrado y alertas activadas en tu cuenta.'],
 unknown:['Não foi possível conferir este aparelho. Verifique a conexão e tente de novo.','Could not check this device. Check your connection and retry.','No se pudo comprobar este dispositivo. Revisa la conexión e inténtalo de nuevo.']
};
function pushEnvironment(){
 if(window.swapstayInstall.isIOS()&&!window.swapstayInstall.isStandalone())return 'install';
 if(!window.isSecureContext||!navigator.serviceWorker||!window.PushManager||!window.Notification)return 'unsupported';
 return Notification.permission==='granted'?null:Notification.permission==='denied'?'denied':'permission';
}
async function checkDevicePush(owner){
 const environment=pushEnvironment();
 if(environment)return environment;
 const registration=await navigator.serviceWorker.getRegistration('/');
 if(!registration?.active||!registration.pushManager)return 'missing';
 const subscription=await registration.pushManager.getSubscription();
 if(!subscription?.endpoint)return 'missing';
 if(subscription.expirationTime!=null&&subscription.expirationTime<=Date.now())return 'expired';
 if(user?.id!==owner)return 'unknown';
 const [saved,preference]=await Promise.all([
  sb.from('push_subscriptions').select('id').eq('user_id',owner).eq('endpoint',subscription.endpoint).maybeSingle(),
  sb.from('notification_preferences').select('push_enabled').eq('user_id',owner).maybeSingle()
 ]);
 if(saved.error||preference.error||owner!==user?.id)return 'unknown';
 if(!saved.data?.id)return 'missing';
 return preference.data?.push_enabled===true?'active':'paused';
}
async function testLocalDisplay(root,owner,button){
 if(!root.isConnected||owner!==user?.id||button.disabled)return;
 const result=root.querySelector('[role=status]');
 button.disabled=true;
 try{
  const registration=await withPushTimeout(navigator.serviceWorker.getRegistration('/'),4000,'unavailable');
  if(!root.isConnected||owner!==user?.id)return;
  if(pushEnvironment()||!registration?.active)throw Error('unavailable');
  await withPushTimeout(registration.showNotification('SwapStay',{
   body:pushText('Teste local de exibição neste aparelho.','Local display test on this device.','Prueba local de visualización en este dispositivo.'),
   tag:'swapstay-local-display',icon:'/icon-192.svg',data:{url:'/?openNotifications=1'}
  }),6000,'unavailable');
  if(root.isConnected&&owner===user?.id)result.textContent=pushText(
   'O navegador aceitou o teste local. Confira a central de notificações e o modo Foco. O envio pelo servidor não foi testado.',
   'Local test accepted. Check notifications and Focus mode. Server delivery was not tested.',
   'Prueba local aceptada. Revisa las notificaciones y el modo Concentración. No se probó el envío del servidor.');
 }catch{
  if(root.isConnected&&owner===user?.id)result.textContent=pushText('Não foi possível confirmar a exibição local. Confira as permissões.','Local display could not be confirmed. Check permissions.','No se pudo confirmar la visualización local. Comprueba los permisos.');
 }finally{button.disabled=false}
}
const pushReads=new WeakMap();
document.addEventListener('visibilitychange',()=>{
 if(document.hidden||page!=='notifications'||!user?.id)return;
 const root=document.querySelector('.device-push');
 // Subscriptions and account preferences can change without a permission change.
 if(root&&!pushRegistrationTask&&!root.querySelector('[aria-busy="true"]'))void refreshPushPanel(root,user.id);
});
async function refreshPushPanel(root,owner){
 if(!root||!owner||!root.isConnected||user?.id!==owner)return;
 const read={};
 pushReads.set(root,read);
 root.dataset.permission=pushEnvironment()||'granted';
 root.dataset.state='checking';
 const current=()=>pushReads.get(root)===read&&root.isConnected&&owner===user?.id&&page==='notifications';
 const status=root.querySelector('[role=status]'),actions=root.querySelector('.device-actions');
 status.textContent=pushText(...pushMessages.checking);
 actions.replaceChildren();
 let state;
 try{state=await withPushTimeout(checkDevicePush(owner),6000,'unavailable')}catch{state='unknown'}
 if(!current())return;
 const permission=pushEnvironment()||'granted';
 if(permission!==root.dataset.permission)return refreshPushPanel(root,owner);
 root.dataset.state=state;
 status.textContent=pushText(...pushMessages[state]);
 const action=(attr,label,primary=false)=>{
  const b=document.createElement('button');
  b.type='button';b.className='btn sm '+(primary?'blue':'light');b.textContent=label;b.setAttribute(attr,'');
  actions.append(b);return b;
 };
 if(state==='install')action('data-install-app',pushText('Como instalar','How to install','Cómo instalar'),true);
 if(['missing','permission','paused','expired'].includes(state)){
  const title=state==='expired'?pushText('Renovar inscrição','Renew registration','Renovar registro'):
    state==='paused'?pushText('Reativar push na conta','Resume account alerts','Reactivar alertas de la cuenta'):
    pushText('Ativar neste aparelho','Enable on this device','Activar en este dispositivo');
  action('data-enablepush',title,true);
 }
 if(state==='active'){
  const test=action('data-local-display',pushText('Testar exibição local','Test local display','Probar visualización local'),true);
  test.onclick=()=>testLocalDisplay(root,owner,test);
 }
 if(state==='active'||state==='paused')action('data-disablepush',pushText('Desativar neste aparelho','Disable on this device','Desactivar en este dispositivo'));
 if(state==='denied'||state==='unknown')action('data-recheck-push',pushText('Conferir novamente','Check again','Volver a comprobar')).onclick=()=>refreshPushPanel(root,owner);
 action('data-open-push-settings',pushText('Configurar notificações','Notification settings','Configurar notificaciones'));
}
let notificationsView=0;
async function renderNotifications(){
 const owner=user?.id,version=++notificationsView;
 const currentView=()=>owner&&owner===user?.id&&page==='notifications'&&version===notificationsView;
 if(!currentView())return;
 const r=await sb.from('notifications').select('*').eq('user_id',user.id).order('created_at',{ascending:false}).limit(100);
 if(!currentView())return;
 if(r.error)throw r.error;
 const records=r.data||[];
 const actorIds=[...new Set(records.map(n=>n.actor_id).filter(Boolean))];
 const actorMap={};
 if(actorIds.length){
  const actors=await sb.from('profiles').select('id,username,full_name,avatar_url').in('id',actorIds);
  if(actors.error)console.warn('Notification actor profiles unavailable:',actors.error);
  else for(const actor of actors.data||[])actorMap[actor.id]=actor;
 }
 if(!currentView())return;
 const followedActorIds=actorIds.length?(await sb.from('follows').select('following_id').eq('follower_id',user.id).in('following_id',actorIds)).data||[]:[];
 const alreadyFollowing=new Set(followedActorIds.map(x=>x.following_id));
 if(!currentView())return;
 notifications=records;
 const unread=notifications.filter(n=>!n.read_at).length;
 const countLabel=unread===1?pushText('não lida','unread','sin leer'):pushText('não lidas','unread','sin leer');
 const unreadSummary=unread===1?pushText('1 atualização por ler','1 unread update','1 novedad sin leer'):
  unread+pushText(' atualizações por ler',' unread updates',' novedades sin leer');
 const activityText={story_like:'curtiu seu story.',story_comment:'comentou no seu story.',follow:'começou a te seguir.',message:'te enviou uma mensagem.',like:'curtiu sua publicação.',comment:'comentou na sua publicação.',new_post:'publicou uma nova postagem.'};
 const actorMarkup=(n)=>{
  const actor=actorMap[n.actor_id];
  if(!actor)return esc(n.message||'Você tem uma nova atualização no SwapStay.');
  const username=actor.username?'@'+actor.username:(actor.full_name||'Um usuário');
  const action=activityText[n.type]||n.message||'realizou uma atividade.';
  return '<button type="button" class="notification-profile-link" data-publicprofile="'+esc(actor.id)+'" style="border:0;background:none;padding:0;color:inherit;font:inherit;text-align:left;cursor:pointer"><strong class="notification-actor-name">'+esc(username)+'</strong></button> '+esc(action);
 };
 const avatarMarkup=(n)=>{
  const actor=actorMap[n.actor_id];
  if(actor?.avatar_url)return '<button type="button" data-publicprofile="'+esc(actor.id)+'" aria-label="Abrir perfil de '+esc(actor.username||actor.full_name||'usuário')+'" style="display:flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;flex:0 0 34px!important;width:34px!important;height:34px!important;min-width:34px!important;min-height:34px!important;max-width:34px!important;max-height:34px!important;padding:0!important;border:0!important;border-radius:50%!important;overflow:hidden!important;background:none!important;cursor:pointer"><img src="'+esc(actor.avatar_url)+'" alt="" class="notification-actor-avatar" style="display:block!important;box-sizing:border-box!important;flex:0 0 34px!important;width:34px!important;height:34px!important;min-width:34px!important;min-height:34px!important;max-width:34px!important;max-height:34px!important;aspect-ratio:1/1!important;border-radius:50%!important;object-fit:cover!important;object-position:center!important" loading="lazy"></button>';
  return '<div class="notification-icon" style="display:flex!important;flex:0 0 34px!important;width:34px!important;height:34px!important;min-width:34px!important;min-height:34px!important;max-width:34px!important;max-height:34px!important;align-items:center!important;justify-content:center!important;border-radius:50%!important;overflow:hidden!important">'+notificationTypeIcon(n.type)+'</div>';
 };
 $('main').innerHTML='<section class="account-page-hero ss-notice-header"><div><span class="home-overline">CENTRAL DE ATUALIZAÇÕES</span><h1>Notificações</h1><p>Acompanhe novidades, pedidos e atividades da sua conta.</p></div><div class="account-hero-stat"><b>'+unread+'</b><small>'+countLabel+'</small></div><div class="device-push" data-no-translate><strong>'+pushText('Alertas neste aparelho','Alerts on this device','Alertas en este dispositivo')+'</strong><div role="status" aria-live="polite"></div><div class="device-actions"></div></div></section>'+
 (unread?'<div class="notifications-toolbar"><span>'+unreadSummary+'</span><button class="btn light sm" data-readall>Marcar todas como lidas</button></div>':'<div class="notifications-toolbar"><span>Você está em dia com suas notificações.</span></div>')+
 '<section class="notifications-list">'+(notifications.map(n=>'<article class="notification-card '+(n.read_at?'':'unread')+'" '+(n.conversation_id?'data-notification-chat="'+esc(n.conversation_id)+'"':'')+' style="display:flex;align-items:center;gap:12px;padding:14px 16px">'+avatarMarkup(n)+'<div class="notification-copy" style="flex:1;min-width:0"><p style="margin:0;line-height:1.4">'+actorMarkup(n)+'</p><small>'+new Date(n.created_at).toLocaleString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR')+'</small>'+(n.type==='follow'&&n.actor_id&&n.actor_id!==user.id?'<button type="button" class="btn '+(alreadyFollowing.has(n.actor_id)?'light':'blue')+' sm" style="margin-top:8px" data-follow-back="'+esc(n.actor_id)+'" '+(alreadyFollowing.has(n.actor_id)?'disabled aria-pressed="true"':'aria-pressed="false"')+'>'+(alreadyFollowing.has(n.actor_id)?'Seguindo':'Seguir de volta')+'</button>':'')+(n.conversation_id?'<button class="notification-read" data-notification-openchat="'+esc(n.conversation_id)+'">Abrir conversa</button>':'')+(n.type==='exchange_request'?'<button class="notification-read" data-notification-exchanges>Ver solicitação de troca</button>':'')+(n.type==='rental_request'?'<button class="notification-read" data-notification-rentals>Ver pedido de aluguel</button>':'')+(['group_invite','group_join_request','group_join_approved','group_removed'].includes(n.type)?'<button class="notification-read" data-page="clubs">Ver grupos</button>':'')+(n.type==='luma_invite'?'<button class="notification-read" data-notification-luma>Conversar com a Luma</button>':n.type==='review_prompt'?'<button class="notification-read" data-page="trips">Ver minha viagem e avaliar</button>':n.type==='club_post'?'<button class="notification-read" data-page="community">Abrir comunidade</button>':n.type==='listing_match'&&n.listing_id?'<button class="notification-read" data-notification-openlisting="'+esc(n.listing_id)+'">Ver oferta</button>':'')+(n.read_at?'':'<button class="notification-read" data-readnotice="'+esc(n.id)+'">Marcar como lida</button>')+'</div></article>').join('')||'<div class="account-empty"><h3>Nenhuma notificação por enquanto</h3><p>Quando houver novidades sobre suas atividades, elas aparecerão aqui.</p></div>')+'</section>';
 void refreshPushPanel(document.querySelector('.device-push'),owner);
 document.querySelectorAll('[data-follow-back]').forEach(btn=>btn.addEventListener('click',async()=>{if(btn.disabled||btn.textContent.trim()==='Seguindo')return;const id=btn.dataset.followBack;btn.disabled=true;const previous=btn.textContent;try{if(!await followUser(id,false)){btn.disabled=false;return}btn.textContent='Seguindo';btn.classList.remove('blue');btn.classList.add('light');btn.setAttribute('aria-pressed','true')}catch(e){btn.disabled=false;btn.textContent=previous;err(e)}}));
 document.querySelectorAll('[data-notification-openlisting]').forEach(btn=>btn.addEventListener('click',async()=>{selectedListing=btn.dataset.notificationOpenlisting;try{const readBtn=btn.closest('.notification-card')?.querySelector('[data-readnotice]');if(readBtn)await markRead(readBtn.dataset.readnotice);await go('details')}catch(e){err(e)}}));
 document.querySelectorAll('[data-notification-luma]').forEach(btn=>btn.addEventListener('click',async()=>{try{if(typeof aiLaunch!=='undefined'&&aiLaunch)aiLaunch.click();if(typeof aiInput!=='undefined'){setTimeout(()=>{aiInput.value='Quero conversar sobre minha próxima viagem.';aiInput.focus()},250)}const readBtn=btn.closest('.notification-card')?.querySelector('[data-readnotice]');if(readBtn)await markRead(readBtn.dataset.readnotice)}catch(e){err(e)}}));
}

async function markRead(id){const r=await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',user.id);if(r.error)throw r.error;const c=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null);if(!c.error)unreadNotificationCount=c.count||0;drawNav();await renderNotifications()}

function recoverCpfAccount(){
 modal('Recuperar conta',
  '<form id="cpfRecoveryForm"><label class="label" for="cpfRecoveryEmail">E-mail da conta que deseja recuperar</label>'+
  '<input type="email" autocomplete="email" required class="input" id="cpfRecoveryEmail" maxlength="254">'+
  '<p id="cpfRecoveryStatus" role="status" class="muted small">Use o e-mail da conta original. O CPF não será transferido.</p>'+
  '<button type="submit" class="btn blue block">Enviar link de recuperação</button></form>');
 const form=$('cpfRecoveryForm'),email=$('cpfRecoveryEmail'),feedback=$('cpfRecoveryStatus');
 const send=form.querySelector('button');
 email.focus();
 form.onsubmit=async event=>{
  event.preventDefault();
  if(send.disabled||!form.reportValidity())return;
  send.disabled=true;email.readOnly=true;feedback.textContent='Solicitando recuperação…';
  const owner=user?.id;
  let timer;
  try{
   const {error}=await Promise.race([requestPasswordReset(email.value),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),15000)})]);
   if(!form.isConnected||owner!==user?.id)return;
   if(error)throw error;
   feedback.textContent='Se houver uma conta com esse e-mail, você receberá um link. Confira também a pasta de spam.';
   send.textContent='Solicitação recebida';
   email.value='';
  }catch(error){
   if(!form.isConnected||owner!==user?.id)return;
   feedback.textContent=error?.status===429?'Aguarde alguns minutos antes de solicitar outro link.':'Não foi possível confirmar o envio. Confira sua caixa de entrada antes de tentar novamente.';
   send.disabled=false;email.readOnly=false;
  }finally{clearTimeout(timer)}
 };
}

// Search alerts have their own request lifecycle. A failed list must not lock push preferences.
function mountSavedSearches(root,owner){
 if(!root||!owner)return;
 const alive=()=>{
  if(!root.isConnected)return false;
  if(user?.id!==owner){root.replaceChildren();return false}
  return page==='settings';
 };
 const label=pushText;
 const batch=8;
 let rows=[],more=false,busy=false,confirmId=null,failed=false;
 const section=root.parentElement;
 section.querySelector('b').textContent=label('Minhas buscas salvas','My saved searches','Mis búsquedas guardadas');
 section.querySelector('p').textContent=label('Abra os resultados ou gerencie os alertas de cada busca.','Open results or manage alerts for each search.','Abre los resultados o gestiona los avisos de cada búsqueda.');
 root.innerHTML='<div class="ss-search-items"></div><div class="ss-search-status" role="status" aria-live="polite"></div><div class="ss-search-foot"></div>';
 const items=root.firstElementChild,status=items.nextElementSibling,foot=root.lastElementChild;
 const action=(name,text)=>{
  const button=document.createElement('button');
  button.type='button';button.dataset.searchAction=name;button.textContent=text;
  return button;
 };
 const lock=value=>{
  busy=value;
  root.setAttribute('aria-busy',String(value));
  for(const b of root.querySelectorAll('button')){
   const name=b.dataset.searchAction;
   b.disabled=value||(failed&&name!=='retry'&&name!=='open');
  }
 };
 const focus=(i,which)=>items.children[i]?.querySelector('[data-search-action="'+which+'"]')?.focus({preventScroll:true});
 function render(message=''){
  items.replaceChildren();foot.replaceChildren();status.textContent=message;
  for(const [index,row] of rows.entries()){
   const card=document.createElement('article');card.className='ss-saved-search';card.dataset.searchIndex=String(index);
   card.dataset.active=String(row.active===true);
   const name=document.createElement('strong');name.textContent=row.query;name.setAttribute('data-no-translate','');
   const tag=document.createElement('span');tag.className='ss-search-state';
   tag.textContent=row.active?label('Ativa','Active','Activa'):label('Pausada','Paused','Pausada');
   const top=document.createElement('div');top.className='ss-search-title';top.append(name,tag);card.append(top);
   const mode=row.listing_type==='rental'?label('Aluguel','Rental','Alquiler'):
    row.listing_type==='exchange'?label('Troca','Exchange','Intercambio'):label('Aluguel ou troca','Rental or exchange','Alquiler o intercambio');
   const meta=document.createElement('p');meta.textContent=mode;
   if(/^(0[1-9]|1[0-2])$/.test(row.month)){
    const month=new Intl.DateTimeFormat(({en:'en-US',es:'es-ES'})[appLanguage]||'pt-BR',{month:'long',timeZone:'UTC'}).format(Date.UTC(2000,Number(row.month)-1,1));
    meta.textContent+=' · '+month;
   }
   const actions=document.createElement('div');actions.className='ss-search-actions';
   if(confirmId===row.id){
    meta.textContent=label('Remover esta busca e parar seus alertas?','Remove this search and stop its alerts?','¿Eliminar esta búsqueda y detener sus avisos?');
    actions.append(action('cancel',label('Cancelar','Cancel','Cancelar')),action('confirm',label('Remover busca','Remove search','Eliminar búsqueda')));
   }else{
    actions.append(action('open',label('Ver resultados','View results','Ver resultados')),
     action('toggle',row.active?label('Pausar','Pause','Pausar'):label('Reativar','Resume','Reactivar')),
     action('remove',label('Remover','Remove','Eliminar')));
   }
   for(const button of actions.children)button.setAttribute('aria-label',button.textContent+' · '+row.query);
   card.append(meta,actions);items.append(card);
  }
  if(failed)foot.append(action('retry',label('Atualizar buscas','Refresh searches','Actualizar búsquedas')));
  else if(more)foot.append(action('more',label('Ver mais buscas','Show more searches','Ver más búsquedas')));
  if(!rows.length&&!failed){
   const empty=document.createElement('p');
   empty.textContent=label('Salve uma busca em Explorar para acompanhar novas ofertas.','Save a search in Explore to track new offers.','Guarda una búsqueda en Explorar para ver nuevas ofertas.');
   foot.append(empty,action('explore',label('Explorar destinos','Explore destinations','Explorar destinos')));
  }
 }
 async function load(append=false){
  if(!alive()||busy)return;
  const offset=append?rows.length:0;
  lock(true);status.textContent=label('Carregando buscas…','Loading searches…','Cargando búsquedas…');
  try{
   const result=await sb.from('saved_searches').select('id,query,active,month,listing_type,updated_at')
    .eq('user_id',owner).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+batch);
   if(!alive())return;
   if(result.error||!Array.isArray(result.data))throw new Error('read');
   const next=result.data.slice(0,batch);
   if(next.some(r=>!r?.id||!r.updated_at||typeof r.query!=='string'||typeof r.active!=='boolean'))throw new Error('invalid');
   rows=append?[...new Map([...rows,...next].map(row=>[row.id,row])).values()]:next;
   more=result.data.length>batch&&(!append||rows.length>offset);
   confirmId=null;failed=false;render();
   if(append)focus(offset,'open');
  }catch{
   if(!alive())return;
   failed=true;confirmId=null;render(label('Não foi possível atualizar as buscas.','Could not load searches.','No se pudieron actualizar las búsquedas.'));
  }finally{if(alive())lock(false)}
 }
 async function change(row,index,remove){
  if(!alive()||busy||failed||!row||!row.id||!row.updated_at)return;
  const next=!row.active;
  lock(true);status.textContent=label('Salvando…','Saving…','Guardando…');
  try{
   const table=sb.from('saved_searches');
   const write=remove?table.delete():table.update({active:next,updated_at:new Date().toISOString()});
   const result=await write.eq('user_id',owner).eq('id',row.id).eq('updated_at',row.updated_at)
    .select(remove?'id':'id,active,updated_at').maybeSingle();
   if(!alive())return;
   if(result.error||result.data?.id!==row.id||(!remove&&(result.data.active!==next||!result.data.updated_at)))throw new Error('unconfirmed');
   confirmId=null;
   if(remove)rows.splice(index,1);
   else Object.assign(row,result.data);
   const message=remove?label('Busca removida.','Search removed.','Búsqueda eliminada.'):
    next?label('Busca reativada.','Search resumed.','Búsqueda reactivada.'):label('Alertas desta busca pausados.','Search alerts paused.','Avisos de esta búsqueda pausados.');
   render(message);
   if(rows.length)focus(Math.min(index,rows.length-1),remove?'open':'toggle');
   else foot.querySelector('button')?.focus({preventScroll:true});
  }catch{
   if(!alive())return;
   failed=true;confirmId=null;
   render(label('Não foi possível confirmar a alteração. Atualize a lista antes de tentar de novo.','Could not confirm the change. Refresh the list before retrying.','No se confirmó el cambio. Actualiza la lista antes de volver a intentarlo.'));
   foot.querySelector('button')?.focus({preventScroll:true});
  }finally{if(alive())lock(false)}
 }
 root.addEventListener('click',async event=>{
  const button=event.target.closest('[data-search-action]');
  if(!button||busy||!alive()||!root.contains(button))return;
  const mode=button.dataset.searchAction,index=Number(button.closest('[data-search-index]')?.dataset.searchIndex),row=rows[index];
  if(mode==='more'||mode==='retry'){await load(mode==='more');return}
  if(mode==='explore'||mode==='open'&&row){
   searchText=row?.query||'';stayFilters={};
   filterType=row?.listing_type==='rental'?'Aluguel':row?.listing_type==='exchange'?'Troca':'Todos';
   await go('explore');return;
  }
  if(!row)return;
  if(failed)return;
  if(mode==='cancel'||mode==='remove'){
   confirmId=mode==='cancel'?null:row.id;render();focus(index,confirmId?'cancel':'remove');return;
  }
  if(mode==='toggle'||mode==='confirm'&&row.id===confirmId)await change(row,index,mode==='confirm');
 });
 void load();
}

let profilePageSequence=0;
async function profilePage(){
 if(!user?.id){toast('Entre novamente para carregar seu perfil.');return}
 const authenticatedUser=user,initialPage=page,version=++profilePageSequence;
 const currentPage=()=>version===profilePageSequence&&page===initialPage&&authenticatedUser.id===user?.id;
 const previous=profile?.id===authenticatedUser.id?profile:{};
 const fallbackProfile={id:authenticatedUser.id,full_name:authenticatedUser.user_metadata?.full_name||authenticatedUser.user_metadata?.name||authenticatedUser.email?.split('@')[0]||'Viajante',username:'',avatar_url:null,bio:'',city:'',state:'',country:'BR',has_verified_badge:false,account_roles:['traveler']};
 try{
  const profileResult=await sb.from('profile_directory').select('id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge,created_at,updated_at').eq('id',authenticatedUser.id).maybeSingle();
  if(!currentPage())return;
  if(profileResult.error)console.warn('[SwapStay] Perfil não pôde ser atualizado; usando os dados disponíveis:',profileResult.error);
  profile={...fallbackProfile,...previous,...(profileResult.data||{})};
 }catch(profileLoadError){if(!currentPage())return;console.warn('[SwapStay] Falha ao buscar perfil; mantendo fallback seguro:',profileLoadError);profile={...fallbackProfile,...previous}}
 const [r,d,ownPosts,ownStories,ownMedia,followers,following]=await Promise.all([
  page==='settings'?sb.from('verification_requests').select('id,status,notes,created_at').eq('user_id',authenticatedUser.id).order('created_at',{ascending:false}).limit(1):Promise.resolve({data:[],error:null}),
  page==='settings'?sb.from('documents').select('id,document_type,storage_path,status,created_at').eq('user_id',authenticatedUser.id).order('created_at',{ascending:false}):Promise.resolve({data:[],error:null}),
  sb.from('posts').select('id,content,media_url,created_at').eq('author_id',authenticatedUser.id).order('created_at',{ascending:false}),
  sb.from('stories').select('id,media_url,media_type,caption,created_at,expires_at').eq('author_id',authenticatedUser.id).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:true}),
  sb.from('post_media').select('id,post_id,media_url,media_type,position').eq('author_id',authenticatedUser.id).order('position'),
  sb.from('follows').select('follower_id',{count:'exact',head:true}).eq('following_id',authenticatedUser.id),
  sb.from('follows').select('following_id',{count:'exact',head:true}).eq('follower_id',authenticatedUser.id)
 ]);
 if(!currentPage())return;
 for(const [label,result] of [['verificação',r],['documentos',d],['publicações',ownPosts],['stories',ownStories],['mídias',ownMedia],['seguidores',followers],['seguindo',following]])if(result?.error)console.warn('[SwapStay] Falha parcial ao carregar '+label+':',result.error);
 const ver=(r?.data||[])[0]||null,docs=d?.data||[],myStories=ownStories?.data||[],myPosts=ownPosts?.data||[],myMedia=ownMedia?.data||[],followerCount=Number(followers?.count)||0,followingCount=Number(following?.count)||0;const docRows=page==='settings'?await Promise.all(docs.map(async doc=>{const signed=await sb.storage.from('verification-documents').createSignedUrl(doc.storage_path,60);return {...doc,signedUrl:signed.data?.signedUrl||null}})):[];const profileTiles=myPosts.map(p=>{const media=myMedia.filter(m=>m.post_id===p.id).sort((a,b)=>a.position-b.position);const cover=media[0]?.media_url||p.media_url;return '<div class="my-profile-post-wrap"><button class="my-profile-post" data-profilepost="'+p.id+'">'+(cover?(media[0]?.media_type==='video'?'<video src="'+esc(cover)+'#t=0.1" muted playsinline></video>':'<img src="'+esc(cover)+'" loading="lazy" alt="Minha publicação">'):'<span>'+esc((p.content||'Minha publicação').slice(0,110))+'</span>')+'<i>↗ Ver publicação</i></button><button class="my-profile-delete" data-profilepostmenu="'+p.id+'" aria-label="Opções da publicação">⋯ Opções</button></div>'}).join('');$('main').innerHTML='<section class="my-social-profile my-profile-shell"><div class="my-profile-head">'+(profile?.avatar_url?'<img class="my-profile-avatar" src="'+esc(profile.avatar_url)+'" alt="Minha foto">':'<div class="my-profile-avatar my-profile-initial">'+esc((profile?.full_name||'U')[0])+'</div>')+'<div class="my-profile-info"><div class="my-profile-title"><h1>'+esc(profile?.full_name||'Meu perfil')+'</h1><button class="btn blue sm" data-newpost>＋ Publicar</button><button class="btn light sm" data-page="settings" aria-label="Configurações">⚙</button><button class="btn blue sm" data-editprofile>✎ Editar perfil</button></div><div class="my-profile-handle">@'+esc(profile?.username||'viajante')+(profile?.has_verified_badge?'<span class="public-profile-verified" title="Perfil verificado">✓</span>':'')+'</div><div class="my-profile-stats"><span><b>'+myPosts.length+'</b><small>publicações</small></span><span><b>'+followerCount+'</b><small>seguidores</small></span><span><b>'+followingCount+'</b><small>seguindo</small></span></div><p class="my-profile-bio">'+esc(profile?.bio||'Compartilhe suas experiências de viagem.')+'</p><small class="my-profile-location">'+esc([profile?.city,profile?.state,profile?.country].filter(Boolean).join(' · '))+'</small></div></div><div class="my-profile-highlights"><button class="my-highlight add" data-newstory><span>＋</span><small>Novo story</small></button>'+(myStories.length?'<button class="my-highlight" data-story="'+myStories[0].id+'"><span class="my-highlight-ring">'+(myStories[0].media_type!=='video'&&myStories[0].media_url?'<img src="'+esc(myStories[0].media_url)+'" alt="Meu story">':(profile?.avatar_url?'<img src="'+esc(profile.avatar_url)+'" alt="'+esc(profile.full_name||'Minha foto de perfil')+'">':'<i>'+esc((profile.full_name||'U')[0])+'</i>'))+'</span><small>Meu story ('+myStories.length+')</small></button>':'')+'</div>'+'<div class="my-profile-tabs"><b>▦ Publicações</b><button data-page="community">Voltar ao feed</button></div><div class="my-profile-grid">'+(profileTiles||'<div class="empty-feed profile-empty-state"><div class="profile-empty-icon" aria-hidden="true">✦</div><span class="profile-empty-eyebrow">SUA HISTÓRIA NO SWAPSTAY</span><h3>Sua primeira publicação começa aqui</h3><p>Compartilhe uma foto, um vídeo ou uma experiência de viagem. Sua publicação ficará visível no seu perfil e poderá inspirar outros viajantes.</p><div class="profile-empty-hint"><span aria-hidden="true">📷</span><span>Você pode adicionar fotos, vídeos e uma legenda.</span></div><button class="btn blue profile-first-post" data-newpost>＋ Criar minha primeira publicação</button></div>')+'</div></section>'+head('Configurações da conta','Verificação e documentos da sua conta.')+'<div class="card"><div class="row">'+(profile.avatar_url?'<img src="'+esc(profile.avatar_url)+'" alt="Foto de perfil" style="width:58px;height:58px;border-radius:50%;object-fit:cover">':'<div class="avatar" style="width:58px;height:58px;font-size:22px">'+esc((profile.full_name||'U')[0])+'</div>')+'<div style="flex:1"><h2 style="margin:0">'+esc(profile.full_name||'Usuário')+'</h2><div class="muted small">'+esc(user.email||user.phone||'')+'</div><div class="muted small">'+esc([profile.city,profile.state,profile.country].filter(Boolean).join(', '))+'</div></div><span class="pill '+(profile?.has_verified_badge?'':'yellow')+'">'+(profile?.has_verified_badge?'Verificado':'Não verificado')+'</span></div><p>'+esc(profile.bio||'Adicione uma descrição sobre você.')+'</p><button class="btn blue block" data-editprofile>Editar perfil</button></div><div class="card" id="notificationPreferencesCard" style="border:1px solid #dfe7f1;border-radius:18px;padding:20px;margin:18px 0"><div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><span class="eyebrow">SUA EXPERIÊNCIA</span><h2 style="margin:5px 0">Central de preferências</h2><p class="muted small" style="margin:0">Você escolhe o que recebe, por onde e quando.</p></div><span class="pill">Controle do membro</span></div><form id="notificationPreferencesForm" inert aria-busy="true" style="margin-top:16px"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px"><label class="row"><input type="checkbox" name="in_app_enabled"><span><b>Alertas no SwapStay</b><small class="muted">Central de notificações dentro da plataforma.</small></span></label><label class="row"><input type="checkbox" name="match_alerts_enabled"><span><b>Oportunidades compatíveis</b><small class="muted">Novas ofertas alinhadas às buscas salvas.</small></span></label><label class="row"><input type="checkbox" name="community_digest_enabled"><span><b>Resumo da comunidade</b><small class="muted">Novidades e conversas dos Clubs.</small></span></label><label class="row"><input type="checkbox" name="luma_invites_opt_in"><span><b>Convites da Luma dentro do app</b><small class="muted">Até um convite a cada 14 dias para conversar sobre sua próxima viagem. Consentimento opcional e revogável.</small></span></label><label class="row"><input type="checkbox" name="push_enabled"><span><b>Push na conta</b><small class="muted" id="pushPreferenceStatus">Depende da permissão do navegador e de inscrição ativa.</small></span></label><label class="row"><input type="checkbox" name="email_enabled"><span><b>Alertas por e-mail</b><small class="muted">Preferência salva; envio depende da ativação do serviço de e-mail.</small></span></label></div><label class="row" style="margin-top:14px"><input type="checkbox" name="email_consent"><span><b>Autorizo receber alertas e resumos por e-mail</b><small class="muted">Consentimento separado, revogável a qualquer momento.</small></span></label><hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><label class="row"><input type="checkbox" name="quiet_hours_enabled"><span><b>Respeitar horário silencioso</b><small class="muted">Alertas externos ficam para depois desse período.</small></span></label><div class="formgrid" style="margin-top:10px"><div><label class="label">Início do silêncio</label><input class="input" type="time" name="quiet_start" value="22:00"></div><div><label class="label">Fim do silêncio</label><input class="input" type="time" name="quiet_end" value="08:00"></div><div><label class="label">Limite diário de alertas</label><select class="input" name="max_daily_alerts"><option value="3">3 por dia</option><option value="5" selected>5 por dia</option><option value="10">10 por dia</option><option value="20">20 por dia</option></select></div></div><button class="btn blue block" type="submit" style="margin-top:14px">Salvar minhas preferências</button><p class="muted small" id="notificationPreferenceFeedback" aria-live="polite"></p></form><div style="border-top:1px solid var(--line);margin-top:18px;padding-top:15px"><b>Minhas buscas salvas</b><p class="muted small">Pause ou reative alertas de uma busca sem apagá-la.</p><div id="savedSearchPreferenceList" class="muted small">Carregando suas buscas…</div></div></div><div class="card trust-card" style="border:1px solid #e4e8df;background:linear-gradient(135deg,#fbfcf8,#fff);border-radius:18px;padding:20px;margin:18px 0"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><span class="eyebrow" style="color:#b37a54">A ESSÊNCIA DO SWAPSTAY</span><b style="display:block;font-size:19px;margin-top:5px">A comunidade é gratuita. Viajar e compartilhar vem primeiro.</b></div><span class="pill">Acesso livre</span></div><p class="muted small" style="margin:11px 0 16px">Você pode descobrir destinos, publicar oportunidades, conversar e construir trocas sem assinatura obrigatória. Alguns recursos extras poderão ser contratados separadamente, sempre de forma opcional.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin:14px 0"><div style="background:#fff;border:1px solid #e8e8df;border-radius:13px;padding:14px"><b>SwapStay Trust</b><div class="muted small" style="margin-top:6px">Verificação opcional de identidade com documento, comparação facial e prova de vida por fornecedor especializado.</div><div style="font-size:12px;font-weight:850;color:#176b55;margin-top:10px">Faixa em estudo: R$ 39–59, pagamento único</div><span class="pill yellow" style="margin-top:8px">Em preparação</span></div><div style="background:#fff;border:1px solid #e8e8df;border-radius:13px;padding:14px"><b>Impulsionar anúncio</b><div class="muted small" style="margin-top:6px">Mais visibilidade para uma oportunidade, sem assinatura mensal obrigatória.</div><div style="font-size:12px;font-weight:850;color:#176b55;margin-top:10px">Referências em estudo: R$ 49/7 dias · R$ 119/15 dias</div><span class="pill yellow" style="margin-top:8px">Disponibilidade futura</span></div><div style="background:#fff;border:1px solid #e8e8df;border-radius:13px;padding:14px"><b>Troca Segura</b><div class="muted small" style="margin-top:6px">Uma camada opcional de apoio, formalização e conveniência quando as partes estiverem próximas de fechar.</div><div style="font-size:12px;font-weight:850;color:#176b55;margin-top:10px">Modelo em estudo: taxa de 5–8% ou valor fixo</div><span class="pill yellow" style="margin-top:8px">Estruturação futura</span></div></div><p class="muted small" style="margin:0">Os valores são hipóteses para validação, não ofertas ou cobranças disponíveis. Nenhum recurso pago é necessário para usar a comunidade. A verificação de identidade não garante uma transação segura; qualquer proteção, garantia ou cobertura da Troca Segura só será anunciada após estruturação jurídica e operacional.</p></div><div class="card"><b>Documentos e verificação</b><p class="muted small">Envie um documento de identidade para solicitar a análise do perfil. Comprovantes de propriedade podem ser anexados para análise adicional; o vínculo da cota ainda exige revisão específica. Os arquivos ficam em armazenamento privado.</p><div class="muted small">Solicitação atual: '+esc(ver?.status||'Não solicitada')+'</div><form id="documentform"><label class="label">Tipo de documento</label><select class="input" name="document_type" required><option value="identity">Documento de identidade</option><option value="ownership">Comprovante de propriedade</option><option value="other">Outro documento</option></select><label class="label">Arquivo (PDF, JPG, PNG ou WEBP; até 10 MB)</label><input class="input" type="file" name="document" accept=".pdf,image/jpeg,image/png,image/webp,application/pdf" required><button class="btn blue block">Enviar documento</button></form><div class="section"><h2>Documentos enviados</h2></div>'+(docRows.map(doc=>'<div class="row" style="padding:9px 0;border-top:1px solid var(--line)"><div><b>'+esc(({identity:'Documento de identidade',ownership:'Comprovante de propriedade',other:'Outro documento'})[doc.document_type]||doc.document_type)+'</b><div class="muted small">'+date(doc.created_at?.slice(0,10))+' · '+esc(doc.status)+'</div></div>'+(doc.signedUrl?'<a class="btn light sm" href="'+esc(doc.signedUrl)+'" target="_blank" rel="noopener">Abrir</a>':'<span class="muted small">Indisponível</span>')+'</div>').join('')||'<p class="muted small">Nenhum documento enviado ainda.</p>')+'<button class="btn green block" id="trustStart">Cadastrar CPF com segurança</button><p class="muted small">A verificação biométrica automática ainda não está configurada. A análise documental depende de revisão da equipe do SwapStay.</p><button class="btn light block" id="verificationRequest">Solicitar análise dos documentos</button>'+(profile?.account_roles?.includes('host')?'<p class="muted small">Modo anfitrião ativo.</p>':'<button class="btn blue block" id="activateHost">Ativar modo anfitrião</button>')+'</div><div class="card"><b>Conta</b><p class="muted small">Usuário autenticado pelo Supabase. Seus dados estão sujeitos às políticas de acesso da plataforma.</p><button class="btn red block" id="logout2">Sair da conta</button></div>';if(page==='settings'){document.querySelector('.my-social-profile')?.remove();const back=document.createElement('button');back.className='btn light sm';back.type='button';back.dataset.page='profile';back.textContent='← Voltar ao perfil';$('main').prepend(back)}else{const profileRoot=document.querySelector('.my-social-profile');if(profileRoot){let node=profileRoot.nextElementSibling;while(node){const next=node.nextElementSibling;node.remove();node=next}}}
 wireConnections(authenticatedUser.id,document.querySelector('.my-profile-stats'));
if(page==='settings'&&$('trustStart')&&profile?.cpf_registered)$('trustStart').textContent='CPF cadastrado';
if(page==='settings'&&authenticatedUser?.id){
 const label=document.createElement('label');
 label.className='ss-metrics-pref';
 const box=document.createElement('input');
 box.type='checkbox';box.id='ssMetrics';box.checked=!!window.ssMetricsAllowed?.();
 box.disabled=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1';
 label.append(box,({pt:'Compartilhar métricas de uso desta conta neste navegador',en:'Share usage metrics for this account on this browser',es:'Compartir métricas de esta cuenta en este navegador'})[appLanguage]);
 box.onchange=()=>{box.checked=!!window.ssSetMetrics?.(authenticatedUser.id,box.checked)};
 $('main').append(label);
 const securityOwner=authenticatedUser.id;
 import('./market-terms.js?v=1').then(m=>{
  if(currentPage()&&label.isConnected)m.mountMarketTerms($('main'),sb,securityOwner,appLanguage,currentPage);
 }).catch(()=>{if(currentPage())toast('Não foi possível carregar os termos.')});
 import('./traveler-security.js?v=5').then(m=>{
  if(currentPage()&&label.isConnected&&user?.id===securityOwner)m.mountSecurity($('main'),sb,securityOwner,appLanguage);
 }).catch(()=>{if(currentPage())toast('Não foi possível iniciar a central de segurança.')});
 if(supportsService('erase-account')){
 const remove=document.createElement('button');
 remove.id='eraseAccount';remove.type='button';remove.className='btn light';
 remove.textContent=({pt:'Excluir conta',en:'Delete account',es:'Eliminar cuenta'})[appLanguage]||'Excluir conta';
 remove.onclick=()=>import('./account-erasure.js?v=7').then(m=>m.showErasure(authenticatedUser.id,appLanguage)).catch(()=>toast('SwapStay • '+({pt:'Tente novamente',en:'Try again',es:'Vuelve a intentarlo'})[appLanguage]));
 $('main').append(remove);
 }
}
$('trustStart')?.addEventListener('click',()=>{
 if(profile?.cpf_registered===true){toast('Seu CPF já está cadastrado.');return}
 modal('Cadastrar CPF com segurança','<p class="muted small">O CPF é usado para vincular sua identidade à conta para trocas e aluguéis. O SwapStay valida o número e guarda apenas uma impressão criptográfica; o CPF não é armazenado em texto simples nem enviado à Luma.</p><form id="cpfRegistrationForm" data-private-form novalidate><label class="label" for="cpfNumber">CPF</label><input id="cpfNumber" aria-describedby="cpfStatus" class="input" type="text" name="cpf" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="000.000.000-00" required><p id="cpfStatus" class="small" role="status" aria-live="polite"></p><label class="row" style="align-items:flex-start;gap:10px;margin:12px 0"><input type="checkbox" name="cpfConsent" required style="margin-top:4px"><span><b>Consentimento para uso do CPF</b><small class="muted">Autorizo a validação do meu CPF e o armazenamento da impressão criptográfica vinculada à minha conta.</small></span></label><button class="btn blue block" type="submit">Cadastrar CPF</button></form>');
 const field=$('cpfNumber'),status=$('cpfStatus');
 const digits=()=>field.value.replace(/\D/g,'').slice(0,11);
 function validCPF(v){
  if(v.length!==11||/^(\d)\1+$/.test(v))return false;
  for(let n=9;n<=10;n++){
   let sum=0;for(let i=0;i<n;i++)sum+=Number(v[i])*(n+1-i);
   if((sum*10%11)%10!==Number(v[n]))return false;
  }
  return true;
 }
 field.addEventListener('paste',e=>{
  const value=e.clipboardData?.getData('text')?.replace(/\D/g,'');
  if(value?.length===11){e.preventDefault();field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}))}
 });
 field.addEventListener('input',()=>{
  const v=digits(),atEnd=field.selectionStart===field.value.length;
  const before=field.value.slice(0,field.selectionStart).replace(/\D/g,'').length;
  field.value=v.replace(/^(\d{3})(\d)/,'$1.$2').replace(/^(\d{3}\.\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{2})$/,'$1-$2');
  if(!atEnd){let i=0,left=before;while(left&&i<field.value.length)if(/\d/.test(field.value[i++]))left--;field.setSelectionRange(i,i)}
  status.textContent=v.length<11?'':validCPF(v)?'Dígitos válidos. Confira o consentimento e toque em Cadastrar CPF.':'CPF inválido. Confira os números.';
  field.setAttribute('aria-invalid',String(v.length===11&&!validCPF(v)));
 });
 $('cpfRegistrationForm')?.addEventListener('submit',async ev=>{
  ev.preventDefault();
  const form=ev.currentTarget;
  if(!validCPF(digits())){status.textContent='Informe um CPF válido com 11 dígitos.';field.focus();return}
  if(!form.elements.cpfConsent.checked){status.textContent='Confirme o consentimento para cadastrar o CPF.';form.elements.cpfConsent.focus();return}
  if(cpfSaving.has(authenticatedUser.id))return;
  status.textContent='Validando o cadastro…';
  const button=form.querySelector('button[type="submit"]');
  if(button?.disabled)return;
  cpfSaving.add(authenticatedUser.id);field.readOnly=true;form.setAttribute('aria-busy','true');
  if(button){button.disabled=true;button.textContent='Cadastrando…';}
  class RegistrationError extends Error{}
  try{
   const cpf=digits();
   const session=await sb.auth.getSession();
   if(session.error||session.data?.session?.user?.id!==authenticatedUser.id)throw new RegistrationError('Sessão inválida. Entre novamente antes de cadastrar o CPF.');
   const result=await sb.rpc('register_my_cpf_with_consent',{
    p_cpf:cpf,p_consent:form.elements.cpfConsent.checked,p_consent_version:'swapstay-cpf-v1'
   });
   const reason=result.error?.message||'';
   if(reason.includes('cpf_rate_limit')){
    const mins=Math.ceil(Number(result.error.details)/60);
    throw new RegistrationError('Limite de tentativas atingido. '+(mins>0?'Tente de novo em '+mins+' min.':'Tente mais tarde.'));
   }
   if(reason.includes('profile_not_ready'))throw new RegistrationError('Seu perfil ainda está sendo criado. Aguarde alguns segundos e tente novamente.');
   if(result.error){
    if(result.status===0||/fetch|network|timeout|offline/i.test(reason))throw new TypeError();
    if(result.error.code==='22023')throw new RegistrationError('Confira os dígitos do CPF e tente novamente.');
    if(reason.includes('cpf_already_linked'))throw new RegistrationError('O cadastro anterior foi preservado. Reabra as configurações ou procure o suporte.');
    throw new RegistrationError(result.error.code==='28000'||result.status===401?'Entre novamente e tente cadastrar o CPF.':'O servidor não confirmou o cadastro. Tente novamente.');
   }
   if(result.data===false){
    if(user?.id!==authenticatedUser.id||!form.isConnected)return;
    status.textContent='CPF já cadastrado. Deseja recuperar sua conta?';
    if(window.confirm(status.textContent))recoverCpfAccount();
    return;
   }
   if(result.data!==true)throw new RegistrationError('O servidor não confirmou o cadastro. Tente novamente.');
   if(user?.id!==authenticatedUser.id)return;
   profile={...(profile||{}),cpf_registered:true};
   if(form.isConnected)closeModal();
   if($('trustStart'))$('trustStart').textContent='CPF cadastrado';
   toast('CPF cadastrado com segurança.');
  }catch(error){
   if(user?.id!==authenticatedUser.id)return;
   status.textContent=error instanceof TypeError||!navigator.onLine?'Falha de conexão. Não foi possível confirmar o cadastro. Reconecte-se e tente novamente.':error instanceof RegistrationError?error.message:'Não foi possível confirmar o cadastro. Tente novamente.';
   toast(status.textContent);
  }finally{
   cpfSaving.delete(authenticatedUser.id);form.removeAttribute('aria-busy');field.readOnly=false;
   if(button&&button.isConnected){button.disabled=false;button.textContent='Cadastrar CPF';}
  }
 });
});
// O evento delegado em app.js abre o compositor uma única vez.
$('activateHost')?.addEventListener('click',async()=>{
 const button=$('activateHost');
 if(!button||button.disabled)return;
 button.disabled=true;
 try{
  
  const current=Array.isArray(profile?.account_roles)?profile.account_roles:['traveler'];
  const roles=[...new Set([...current,'host'])].slice(0,2);
  const result=await sb.rpc('set_my_account_roles',{p_roles:roles});
  if(result.error)throw result.error;
  if(result.data!==true)throw new Error('O banco não confirmou a ativação do modo anfitrião.');
  profile={...profile,account_roles:roles};
  toast('Modo anfitrião ativado. Você já pode cadastrar suas semanas.');
  await go('weeks');
 }catch(error){err(error)}
 finally{if($('activateHost'))$('activateHost').disabled=false;}
});
$('verificationRequest')?.addEventListener('click',verification);
const documentOwner=mediaOwner();
$('documentform')?.addEventListener('submit',async e=>{
 e.preventDefault();
 const form=e.currentTarget,file=form.elements.document.files[0],type=form.elements.document_type.value;
 const current=()=>documentOwner.active()&&currentPage()&&form.isConnected;
 if(!file||!current())return;
 if(!file.size||file.size>10485760){toast('Escolha um arquivo de até 10 MB.');return}
 const ext={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
 if(!ext){toast('Formato não permitido. Envie PDF, JPG, PNG ou WEBP.');return}
 const path=documentOwner.id+'/'+crypto.randomUUID()+'.'+ext;
 try{
  const upload=await uploadFileWithProgress('verification-documents',path,file,documentOwner.id);
  if(!documentOwner.active())return;
  if(upload.error)throw upload.error;
  const saved=await sb.from('documents').insert({user_id:documentOwner.id,document_type:type,storage_path:path});
  if(!documentOwner.active())return;
  if(saved.error){await sb.storage.from('verification-documents').remove([path]);throw saved.error}
  if(current()){toast(resetText('Documento enviado com segurança.','Document uploaded securely.','Documento enviado de forma segura.'));await go('profile')}
 }catch{
  if(current())toast(resetText('Não foi possível enviar o documento.','Could not upload the document.','No se pudo enviar el documento.'));
 }
});
$('logout2')?.addEventListener('click',signOut);
 const prefForm=$('notificationPreferencesForm');
 if(prefForm){
  let contactPreferences=null,storedPush=null;
  const currentPrefs=()=>prefForm.isConnected&&currentPage();
  mountSavedSearches($('savedSearchPreferenceList'),authenticatedUser.id);
  try{
   const [prefResult,contactResult]=await Promise.all([
    sb.from('notification_preferences').select('*').eq('user_id',user.id).maybeSingle(),
    sb.from('luma_contact_preferences').select('marketing_opt_in,allowed_channels,do_not_contact,quiet_hours,timezone').eq('user_id',user.id).maybeSingle()
   ]);
   if(!currentPrefs())return;
   if(prefResult.error)throw prefResult.error;
   if(contactResult.error)throw contactResult.error;
   contactPreferences=contactResult.data||null;
   const p=prefResult.data||{};
   storedPush={enabled:p.push_enabled===true,consent:p.push_consent_at||null};
   for(const key of ['in_app_enabled','match_alerts_enabled','community_digest_enabled','push_enabled','email_enabled','quiet_hours_enabled'])prefForm.elements[key].checked=p[key]??({in_app_enabled:true,match_alerts_enabled:true,community_digest_enabled:false,push_enabled:false,email_enabled:false,quiet_hours_enabled:true}[key]);
   prefForm.elements.email_consent.checked=!!p.email_consent_at;
   prefForm.elements.luma_invites_opt_in.checked=!!(contactPreferences?.marketing_opt_in&&!contactPreferences?.do_not_contact&&Array.isArray(contactPreferences?.allowed_channels)&&contactPreferences.allowed_channels.includes('in_app'));
   prefForm.elements.quiet_start.value=String(p.quiet_start||'22:00').slice(0,5);
   prefForm.elements.quiet_end.value=String(p.quiet_end||'08:00').slice(0,5);
   prefForm.elements.max_daily_alerts.value=String(p.max_daily_alerts||5);
   $('pushPreferenceStatus').textContent=pushText('Vale para todos os aparelhos registrados. Para configurar só este aparelho, abra Notificações.','Applies to all registered devices. Open Notifications to manage only this device.','Se aplica a todos los dispositivos registrados. Abre Notificaciones para gestionar solo este dispositivo.');
  }catch(loadError){
   if(!currentPrefs())return;
   $('notificationPreferenceFeedback').textContent='Não foi possível carregar as preferências. Reabra a página antes de salvar.';
   prefForm.removeAttribute('aria-busy');
   return;
  }
  prefForm.removeAttribute('inert');
  prefForm.removeAttribute('aria-busy');
  prefForm.addEventListener('submit',async ev=>{
   ev.preventDefault();
   if(!currentPrefs()||!storedPush)return;
   const d=new FormData(prefForm),pushAllowed=d.get('push_enabled')==='on';
   if(pushAllowed&&!storedPush.enabled){
    try{await enablePushNotifications()}
    catch(pushError){if(currentPrefs())$('notificationPreferenceFeedback').textContent=pushError.message||'Não foi possível ativar push.';return}
   }
   if(!currentPrefs())return;
   const emailConsent=d.get('email_consent')==='on',emailEnabled=d.get('email_enabled')==='on'&&emailConsent;
   if(d.get('email_enabled')==='on'&&!emailConsent){prefForm.elements.email_enabled.checked=false;toast('Marque o consentimento de e-mail para ativar essa preferência.');}
   const payload={user_id:user.id,in_app_enabled:d.get('in_app_enabled')==='on',match_alerts_enabled:d.get('match_alerts_enabled')==='on',community_digest_enabled:d.get('community_digest_enabled')==='on',push_enabled:pushAllowed,email_enabled:emailEnabled,quiet_hours_enabled:d.get('quiet_hours_enabled')==='on',quiet_start:d.get('quiet_start')||'22:00',quiet_end:d.get('quiet_end')||'08:00',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'America/Sao_Paulo',max_daily_alerts:Number(d.get('max_daily_alerts')||5),email_consent_at:emailConsent?new Date().toISOString():null,push_consent_at:pushAllowed?(storedPush.enabled?storedPush.consent:new Date().toISOString()):null,updated_at:new Date().toISOString()};
   const saved=await sb.from('notification_preferences').upsert(payload,{onConflict:'user_id'});
   if(!currentPrefs())return;
   if(saved.error){err(saved.error);return}
   storedPush={enabled:pushAllowed,consent:payload.push_consent_at};
   const inviteConsent=d.get('luma_invites_opt_in')==='on';
   if(inviteConsent&&!payload.in_app_enabled){prefForm.elements.luma_invites_opt_in.checked=false;$('notificationPreferenceFeedback').textContent='Para receber convites da Luma, ative também “Alertas no SwapStay”.';return}
   const existingChannels=contactPreferences?.marketing_opt_in&&Array.isArray(contactPreferences?.allowed_channels)?contactPreferences.allowed_channels.filter(x=>typeof x==='string'):[];
   const nextChannels=inviteConsent?[...new Set([...existingChannels,'in_app'])]:existingChannels.filter(x=>x!=='in_app');
   if(contactPreferences?.do_not_contact&&inviteConsent){prefForm.elements.luma_invites_opt_in.checked=false;$('notificationPreferenceFeedback').textContent='O contato está pausado na sua conta. Fale com o SAC se quiser rever essa configuração.';return}
   if(contactPreferences||inviteConsent){const contactPayload={user_id:user.id,marketing_opt_in:inviteConsent||!!(contactPreferences?.marketing_opt_in&&nextChannels.length),allowed_channels:nextChannels,do_not_contact:!!contactPreferences?.do_not_contact,quiet_hours:contactPreferences?.quiet_hours||{start:'20:00',end:'08:00'},timezone:payload.timezone,updated_at:new Date().toISOString()};const contactSaved=await sb.from('luma_contact_preferences').upsert(contactPayload,{onConflict:'user_id'});if(!currentPrefs())return;if(contactSaved.error){$('notificationPreferenceFeedback').textContent='Preferências gerais salvas, mas não foi possível salvar o consentimento da Luma: '+(contactSaved.error.message||'tente novamente.');return}contactPreferences=contactPayload}
   $('notificationPreferenceFeedback').textContent=inviteConsent?'Preferências salvas. A Luma poderá enviar convites dentro do app, respeitando seu horário silencioso e o limite de frequência.':'Preferências salvas. Convites da Luma ficam desativados se você não os autorizou.';
   toast('Preferências atualizadas.');
  });
 }
}

async function verification(){
 try{
  const docs=await sb.from('documents').select('id').eq('user_id',user.id).eq('document_type','identity').limit(1);
  if(docs.error)throw docs.error;
  if(!docs.data?.length){
   toast('Envie primeiro um documento de identidade para solicitar a verificação do perfil. Comprovantes de propriedade podem ser anexados separadamente.');
   return;
  }
  const existing=await sb.from('verification_requests').select('id,status').eq('user_id',user.id).eq('status','pending').limit(1);
  if(existing.error)throw existing.error;
  if(existing.data?.length){
   toast('Você já tem uma solicitação aguardando análise.');
   await go('profile');
   return;
  }
  const result=await sb.from('verification_requests').insert({
   user_id:user.id,status:'pending',verification_method:'manual_document',
   notes:'Solicitação enviada pelo aplicativo.'
  });
  if(result.error?.code==='23505'){
   toast('Você já tem uma solicitação aguardando análise.');
   await go('profile');
   return;
  }
  if(result.error)throw result.error;
  toast('Solicitação registrada. A equipe poderá analisar os documentos enviados.');
  await go('profile');
 }catch(error){err(error)}
}

async function openSwapstayNoticePopover(trigger){
 if(!user){openAuth('Entre na sua conta para acompanhar suas notificações.');return}
 const owner=user.id,session=socialSession,route=navigationVersion;
 if(swapstayNoticePopoverOpen){closeSwapstayNoticePopover();return}
 closeSwapstayNoticePopover();
 document.getElementById('swapstayNoticePopover')?.remove();
 swapstayNoticePopoverOpen=true;
 document.querySelectorAll('header [data-page="notifications"], .social-top-actions [data-page="notifications"]').forEach(button=>button.setAttribute('aria-expanded',String(button===trigger)));
 const panel=document.createElement('section');panel.id='swapstayNoticePopover';panel.className='swapstay-notice-popover';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Notificações recentes');panel.setAttribute('aria-modal','false');
 panel.innerHTML='<div class="swapstay-notice-head"><div><b>Notificações</b><small>O que está acontecendo na sua viagem</small></div><button type="button" class="swapstay-notice-close" aria-label="Fechar">×</button></div><div class="swapstay-notice-body"><div class="swapstay-notice-loading">Carregando novidades…</div></div><div class="swapstay-notice-foot"><button type="button" class="swapstay-notice-all">Ver todas as notificações</button></div>';
 if(trigger){const rect=trigger.getBoundingClientRect();panel.style.setProperty('--notice-anchor-right',Math.max(12,window.innerWidth-rect.right)+'px');panel.style.setProperty('--notice-anchor-top',Math.min(window.innerHeight-180,rect.bottom+10)+'px')}document.body.appendChild(panel);
 panel.querySelector('.swapstay-notice-close').addEventListener('click',closeSwapstayNoticePopover);
 panel.querySelector('.swapstay-notice-all').addEventListener('click',()=>{closeSwapstayNoticePopover();go('notifications')});
 const current=()=>panel.isConnected&&!panel.classList.contains('is-closing')&&owner===user?.id&&session===socialSession&&route===navigationVersion&&!window.__ssSignedOut;
 try{
  const r=await sb.from('notifications').select('id,type,message,created_at,read_at,actor_id,conversation_id,listing_id').eq('user_id',owner).order('created_at',{ascending:false}).limit(12);
  if(r.error)throw r.error;
  if(!current())return;
  const rows=r.data||[],actorIds=[...new Set(rows.map(n=>n.actor_id).filter(Boolean))],actorMap={};
  if(actorIds.length){const actors=await sb.from('profiles').select('id,username,full_name,avatar_url').in('id',actorIds);if(!actors.error)for(const actor of actors.data||[])actorMap[actor.id]=actor}
  if(!current())return;
  const followed=actorIds.length?(await sb.from('follows').select('following_id').eq('follower_id',owner).in('following_id',actorIds)).data||[]:[];
  if(!current())return;
  const followedIds=new Set(followed.map(x=>x.following_id));
  panel.querySelector('.swapstay-notice-body').innerHTML=rows.length?rows.map(n=>{
   const icon=notificationTypeIcon(n.type),actor=actorMap[n.actor_id],when=new Date(n.created_at).toLocaleString(appLanguage==='en'?'en-US':appLanguage==='es'?'es-ES':'pt-BR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
   const avatar=actor?(actor.avatar_url?'<img src="'+esc(actor.avatar_url)+'" alt="" loading="lazy" style="display:block!important;box-sizing:border-box!important;width:32px!important;height:32px!important;min-width:32px!important;min-height:32px!important;max-width:32px!important;max-height:32px!important;aspect-ratio:1/1!important;object-fit:cover!important;object-position:center!important;border-radius:50%!important;flex:0 0 32px!important">':'<span>'+esc((actor.full_name||actor.username||'V')[0].toUpperCase())+'</span>'):'<span class="swapstay-notice-icon">'+icon+'</span>';
   const copy=actor?'<b>@'+esc(actor.username||actor.full_name||'viajante')+'</b><span>'+esc(({follow:'começou a te seguir.',message:'te enviou uma mensagem.',like:'curtiu sua publicação.',comment:'comentou na sua publicação.',new_post:'publicou uma nova postagem.'})[n.type]||n.message||notificationTypeLabel(n.type))+'</span>':'<b>'+esc(notificationTypeLabel(n.type))+'</b><span>'+esc(n.message||'Você tem uma nova atualização no SwapStay.')+'</span>';
   return '<div class="swapstay-notice-row '+(n.read_at?'':'is-unread')+'"><button type="button" class="swapstay-notice-avatar" style="display:flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;width:32px!important;height:32px!important;min-width:32px!important;min-height:32px!important;max-width:32px!important;max-height:32px!important;flex:0 0 32px!important;overflow:hidden!important;border-radius:50%!important;padding:0!important;line-height:1!important" '+(actor?'data-publicprofile="'+esc(actor.id)+'" aria-label="Abrir perfil de '+esc(actor.username||actor.full_name||'usuário')+'"':'aria-hidden="true"')+'>'+avatar+'</button><button type="button" class="swapstay-notice-copy" data-pop-notice="'+esc(n.id)+'" data-pop-conversation="'+esc(n.conversation_id||'')+'" data-pop-type="'+esc(n.type||'')+'" data-pop-listing="'+esc(n.listing_id||'')+'">'+copy+'<small>'+esc(when)+'</small></button>'+(n.type==='follow'&&actor&&actor.id!==user.id?'<button type="button" class="swapstay-notice-follow" data-pop-follow="'+esc(actor.id)+'" '+(followedIds.has(actor.id)?'disabled':'')+'>'+(followedIds.has(actor.id)?'Seguindo':'Seguir de volta')+'</button>':'')+(n.read_at?'':'<i aria-label="Não lida"></i>')+'</div>';
  }).join(''):'<div class="swapstay-notice-empty"><span>✦</span><b>Tudo em dia!</b><p>Quando algo acontecer, você verá por aqui.</p></div>';
  panel.querySelectorAll('[data-pop-follow]').forEach(btn=>btn.addEventListener('click',async()=>{if(btn.disabled)return;btn.disabled=true;try{if(!current()||!await followUser(btn.dataset.popFollow,false)){btn.disabled=false;return}btn.textContent='Seguindo'}catch(error){btn.disabled=false;err(error)}}));
  panel.querySelectorAll('[data-publicprofile]').forEach(btn=>btn.addEventListener('click',async e=>{e.stopPropagation();if(!current())return;const id=btn.dataset.publicprofile;closeSwapstayNoticePopover();await publicProfileModal(id)}));
  panel.querySelectorAll('[data-pop-notice]').forEach(row=>row.addEventListener('click',async()=>{
   const id=row.dataset.popNotice,conversation=row.dataset.popConversation,type=row.dataset.popType,listing=row.dataset.popListing;
   if(!current())return;
   row.disabled=true;
   try{await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',owner);if(!current())return;const count=await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',owner).is('read_at',null);if(current()&&!count.error){unreadNotificationCount=count.count||0;drawNav()}}catch(error){console.warn('Notification read update',error)}
   if(!current())return;
   closeSwapstayNoticePopover();
   if(conversation){activeChat=conversation;await go('chatroom')}
   else if(listing){selectedListing=listing;await go('details')}
   else if(type==='exchange_request'||type==='rental_request'){await go('trips')}
   else if(type==='club_post'){await go('community')}
   else await go('notifications');
  }));
 }catch(error){
  if(!current())return;
  console.error('Notification popover failed',error);
  if(panel.isConnected)panel.querySelector('.swapstay-notice-body').innerHTML='<div class="swapstay-notice-error">Não foi possível carregar agora. <button type="button" class="swapstay-notice-retry">Tentar novamente</button></div>';
  panel.querySelector('.swapstay-notice-retry')?.addEventListener('click',()=>{closeSwapstayNoticePopover();openSwapstayNoticePopover()});
 }
}
const api={
 rememberExploreCard,beginExploreRoute,useExploreBack,captureExploreSession,resumeExploreSession,
 travelerCenterPage,
 staysPage,
 helpCenterPage,
 executivePage,
 customerDashboard,
 socialSearch,
 loadCustomGroupSearch,
 createCustomGroupModal,
 joinCustomGroup,
 openCustomGroupRoom,
 hostPropertyDetails,
 interpretTravelIntent,
 matchesTravelIntent,
 explore,
 resortDetails,
 publicProfileModal,
 openPostDetail,
 savePost,
 reportPostModal,
 editExchangePreferences,
 findExchangeMatches,
 details,
 sendListingInterest,
 rentListing,
 exchangeModal,
 sendExchange,
 renderWeeks,
 resortModal,
 ownershipModal,
 weekModal,
 publishModal,
 renderPostPreview,
 postMediaMarkup,
 movePostMedia,
 ensureClubsLeaflet,
 renderClubsWorldMap,
 closeClubRoom,
 openClubRoom,
 joinClubFromButton,
 clubsDirectoryPage,
 community,
 closeStoryViewer,
 storyAdvance,
 renderStoryViewer,
 openStory,
 openPostComposerModal,
 newStoryModal,
 createStory,
 publishPost,
 likePost,
 commentModal,
 postOptionsModal,
 editPostModal,
 deletePostModal,
 storyOptionsModal,
 editStoryModal,
 confirmDeleteStory,
 deleteOwnPostModal,
 deleteOwnStory,
 sharePost,
 followUser,
 confirmExchangeCompletion,
 confirmRentalCompletion,
 reviewModal,
 trips,
 respondRental,
 cancelRental,
 respondExchange,
 cancelExchange,
 chats,
 openChat,
 chatroom,
 pushKeyBytes,
 withPushTimeout,
 requestNotificationPermissionSafely,
 pushDeviceId,
 enablePushNotifications,
 disablePushNotifications,
 refreshUnreadMessageCount,
 notificationTypeLabel,
 notificationTypeIcon,
 renderNotifications,
 markRead,
 profilePage,
 verification,
 openSwapstayNoticePopover,
};
window.__swapstayScreens=api;
return api;
}
