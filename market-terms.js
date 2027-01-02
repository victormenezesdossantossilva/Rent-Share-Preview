// Only the service can supply an active version. This screen never enables a transaction.
export function mountMarketTerms(root,db,owner,lang,valid){
 const t=(pt,en,es)=>({pt,en,es}[lang]||pt);
 const el=tag=>document.createElement(tag);
 const panel=el('details'),title=el('summary'),status=el('p'),content=el('div');
 panel.className='card';panel.setAttribute('data-no-translate','');
 title.textContent=t('Termos de reservas e trocas','Booking and exchange terms','Condiciones de reservas e intercambios');
 status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 panel.append(title,status,content);root.append(panel);
 let revision=0;
 const clear=()=>{revision++;content.replaceChildren();status.textContent=''};
 const active=key=>panel.isConnected&&panel.open&&key===revision&&valid();
 const current=async key=>{
  if(!active(key))return false;
  const result=await db.auth.getSession();
  return active(key)&&!result.error&&result.data?.session?.user?.id===owner;
 };
 function dispose(){
  clear();panel.remove();observer.disconnect();
  window.removeEventListener('ss-account-change',dispose);
 }
 const observer=new MutationObserver(()=>{if(!panel.isConnected)dispose()});
 observer.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('ss-account-change',dispose);
 const unavailable=()=>t('Nenhuma versão disponível para aceite.','No version is available for acceptance.','No hay una versión disponible para aceptar.');
 const retry=()=>t('Não foi possível confirmar. Feche e abra esta seção para atualizar.','Could not confirm. Close and reopen this section to refresh.','No se pudo confirmar. Cierra y abre esta sección para actualizar.');
 const accepted=(v,date)=>{
  const time=new Date(date);
  if(!Number.isFinite(time.getTime()))throw Error('time');
  status.textContent=t('Aceite registrado','Acceptance recorded','Aceptación registrada')+' · '+v+' · '+time.toLocaleString(({pt:'pt-BR',en:'en',es:'es'})[lang]||'pt-BR');
 };
 async function load(key){
  try{
   if(!await current(key))return;
   const {data,error}=await db.rpc('my_market_terms');
   if(!await current(key))return;
   if(error)throw Error('terms');
   if(!data){status.textContent=unavailable();return}
   if(data.subject!==owner||['version','terms','cancellation','responsibilities'].some(k=>typeof data[k]!=='string'||!data[k].trim()))throw Error('terms');
   const version=data.version;
   status.textContent=t('Versão','Version','Versión')+' '+version;
   for(const [label,field] of [[t('Termos de uso','Terms of use','Términos de uso'),'terms'],
     [t('Cancelamento','Cancellation','Cancelación'),'cancellation'],
     [t('Responsabilidades','Responsibilities','Responsabilidades'),'responsibilities']]){
    const h=el('h3'),p=el('p');h.textContent=label;p.textContent=data[field];
    p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';content.append(h,p);
   }
   if(data.accepted){accepted(version,data.accepted);return}
   const form=el('form'),label=el('label'),box=el('input'),submit=el('button');
   box.type='checkbox';box.required=true;
   label.append(box,' '+t('Li e aceito a versão','I have read and accept version','He leído y acepto la versión')+' '+version);
   submit.className='btn blue';submit.type='submit';submit.disabled=true;
   submit.textContent=t('Confirmar aceite','Confirm acceptance','Confirmar aceptación');
   let busy=false;
   box.onchange=()=>{submit.disabled=!box.checked||busy};
   form.append(label,submit);form.style.cssText='display:grid;gap:12px';content.append(form);
   form.onsubmit=async e=>{
    e.preventDefault();
    if(!active(key)||busy||!box.checked)return;
    busy=true;box.disabled=submit.disabled=true;
    try{
     if(!await current(key)){if(active(key))dispose();return}
     const result=await db.rpc('confirm_market_terms',{p_version:version,p_expected_owner:owner});
     if(!await current(key)){if(active(key))dispose();return}
     if(result.error||!result.data)throw Error('terms');
     accepted(version,result.data);form.remove();
    }catch{if(active(key)){clear();status.textContent=retry()}}
   };
  }catch{if(active(key)){clear();status.textContent=retry()}}
 }
 panel.ontoggle=()=>{clear();if(panel.open)void load(revision)};
 return panel;
}

export function attachWeekChecks(area,db,owner,lang,valid){
 const t=(pt,en,es)=>({pt,en,es}[lang]||pt);
 for(const trigger of area.querySelectorAll('[data-publishweek]')){
  const week=trigger.dataset.publishweek,root=trigger.closest('.week-period-card')?.querySelector('.week-period-info');
  if(!week||!root||root.querySelector('[data-week-rights]'))continue;
  const check=document.createElement('button'),status=document.createElement('small');
  check.type='button';check.className='btn light sm';check.setAttribute('data-week-rights','');
  check.textContent=t('Consultar validação','Check verification','Consultar verificación');
  status.setAttribute('role','status');status.style.display='block';root.append(check,status);
  const current=()=>valid()&&root.isConnected&&check.isConnected;
  check.onclick=async()=>{
   if(!current()||check.disabled)return;
   check.disabled=true;status.textContent='';
   try{
    const {data,error}=await db.rpc('my_week_readiness',{p_week:week});
    if(!current())return;
    if(error||data?.week!==week||data?.subject!==owner||typeof data.cleared!=='boolean')throw Error('week');
    status.textContent=data.cleared?t('Direitos validados para estas datas.','Rights verified for these dates.','Derechos verificados para estas fechas.'):
     t('Validação pendente. Consulte o suporte.','Verification pending. Contact support.','Verificación pendiente. Contacta con soporte.');
   }catch{
    if(current())status.textContent=t('Não foi possível conferir agora.','Unable to check right now.','No se pudo comprobar ahora.');
   }finally{check.disabled=false}
  };
 }
}
