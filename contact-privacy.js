const labels=lang=>(pt,en,es)=>({pt,en,es}[lang]||pt);
const button=()=>{
 const el=document.createElement('button');
 el.className='btn light';el.type='button';el.setAttribute('data-no-translate','');return el;
};
function contactApi(root,db,owner,lang,valid){
 const t=labels(lang),alive=()=>!!owner&&root.isConnected&&valid();
 const current=async()=>{
  if(!alive())return false;
  const response=await db.auth.getSession();
  return alive()&&!response?.error&&response?.data?.session?.user?.id===owner;
 };
 const call=async(name,params)=>{
  if(!await current())throw Error('session');
  const r=await db.rpc(name,params);
  if(!await current()||r.error)throw Error('contact');
  return r.data;
 };
 const preference=async(id,block=null)=>{
  if(!id||id===owner)throw Error('contact');
  const value=await call('my_contact_preference',{p_member:id,p_block:block,p_expected_owner:owner});
  if(typeof value!=='boolean'||(block!==null&&value!==block))throw Error('contact');
  return value;
 };
 const confirmChange=block=>confirm(block?t(
  'Bloquear novas mensagens privadas, novas conexões e pedidos de troca entre vocês? O histórico, as viagens e o conteúdo público permanecem.',
  'Block new private messages, follows and exchange requests between you? History, trips and public content remain.',
  '¿Bloquear nuevos mensajes privados, seguimientos y solicitudes de intercambio entre ustedes? Se conservan el historial, los viajes y el contenido público.'):
  t('Remover seu bloqueio deste contato?','Remove your block on this contact?','¿Quitar tu bloqueo de este contacto?'));
 return {t,alive,call,preference,confirmChange};
}
export function mountContact(root,db,owner,id,lang,valid){
 if(!id||owner===id)return;
 const {t,alive,preference,confirmChange}=contactApi(root,db,owner,lang,valid);
 const toggle=button();root.append(toggle);
 let blocked=null,busy=false;
 async function change(readOnly){
  if(busy||!alive())return;
  if(!readOnly&&blocked!==null&&!confirmChange(!blocked))return;
  busy=true;toggle.disabled=true;toggle.textContent=t('Consultando…','Checking…','Consultando…');
  try{
   const value=await preference(id,readOnly||blocked===null?null:!blocked);
   if(!alive())return;
   blocked=value;
   toggle.textContent=value?t('Desbloquear','Unblock','Desbloquear'):t('Bloquear contato','Block contact','Bloquear contacto');
   const message=root.querySelector('[data-contact]'),follow=root.querySelector('[data-follow]');
   if(message)message.hidden=value;
   if(follow&&follow.dataset.following!=='true')follow.hidden=value;
  }catch{
   blocked=null;
   if(alive())toggle.textContent=t('Rever bloqueio','Check block status','Revisar bloqueo');
  }finally{busy=false;toggle.disabled=false}
 }
 toggle.onclick=()=>change(false);void change(true);
}
export async function showBlocked(root,db,owner,lang,valid){
 const {t,alive,call,preference,confirmChange}=contactApi(root,db,owner,lang,valid);
 const list=document.createElement('ul'),status=document.createElement('p'),more=button();
 status.setAttribute('role','status');more.textContent=t('Ver mais','Show more','Ver más');
 more.hidden=true;root.replaceChildren(list,status,more);
 let after=null,pending=false;
 const current=()=>alive()&&list.isConnected;
 const empty=()=>{status.textContent=list.children.length?'':t('Nenhum contato bloqueado.','No blocked contacts.','No hay contactos bloqueados.')};
 const fail=()=>{if(current())status.textContent=t('Não foi possível concluir. Tente novamente.','Could not complete. Try again.','No se pudo completar. Inténtalo de nuevo.')};
 async function load(){
  if(pending||!current())return;
  pending=true;more.disabled=true;
  try{
   const rows=await call('my_blocked_contacts',{p_after:after});
   if(!current())return;
   if(!Array.isArray(rows)||rows.some(r=>!r.member_id||r.member_id===owner))throw Error('list');
   for(const r of rows.slice(0,25)){
    const li=document.createElement('li'),remove=button();
    li.style.cssText='margin-block:10px;overflow-wrap:anywhere';
    li.textContent=(r.username?'@'+r.username:r.full_name||t('Viajante','Traveler','Viajero'))+' ';
    remove.textContent=t('Desbloquear','Unblock','Desbloquear');
    remove.onclick=async()=>{
     if(!current()||remove.disabled||!confirmChange(false))return;
     remove.disabled=true;
     try{
      await preference(r.member_id,false);
      if(current()){li.remove();empty()}
     }catch{fail()}finally{remove.disabled=false}
    };
    li.append(remove);list.append(li);after=r.member_id;
   }
   more.hidden=rows.length<=25;empty();
  }catch{fail()}finally{pending=false;more.disabled=false}
 }
 more.onclick=load;await load();
}
