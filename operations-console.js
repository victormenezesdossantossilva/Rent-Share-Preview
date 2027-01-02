export function bindOperations(root,db,owner,allowed=()=>true){
 const names={rentals:'Novas reservas',exchanges:'Novas trocas',verified_badge:'Exibição do Verificado',maintenance:'Pausar reservas, trocas e selo'};
 const list=root.querySelector('[data-switches]'),status=root.querySelector('[role=status]'),log=root.querySelector('ol');
 let busy=false,closed=false;
 const clear=()=>{list.replaceChildren();log.replaceChildren()};
 let subscription;
 const dispose=()=>{
  if(closed)return;
  closed=true;clear();root.hidden=true;status.textContent='';
  root.ontoggle=null;root.querySelector('[data-refresh]').onclick=null;
  subscription?.unsubscribe();
 };
 subscription=db.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'||session?.user?.id!==owner)dispose();
 })?.data?.subscription;
 if(closed){subscription?.unsubscribe();return dispose}
 async function refresh(change={}){
  if(closed||busy||!root.isConnected||!allowed())return;
  busy=true;clear();status.textContent='Conferindo permissões…';
  try{
   const {data,error}=await db.rpc('release_console',change);
   if(closed||!root.isConnected||!allowed())return;
   if(error||!data?.flags)throw error;
   for(const [key,name] of Object.entries(names)){
    const value=data.flags[key];
    if(typeof value!=='boolean')continue;
    const button=document.createElement('button');
    button.className='crm-tab';button.type='button';
    button.textContent=name+' · '+(value?'Ativo':'Inativo');
    button.setAttribute('aria-pressed',String(value));
    button.onclick=()=>{
     if(confirm((value?'Desativar':'Ativar')+' — '+name+'?'))refresh({p_feature:key,p_enabled:!value,p_expected:value});
    };
    list.append(button);
   }
   for(const row of data.history||[]){
    const li=document.createElement('li');
    li.textContent=new Date(row.changed_at).toLocaleString('pt-BR')+' · '+names[row.feature]+' · '+(row.enabled?'Ativado':'Desativado');
    log.append(li);
   }
   status.textContent=data.flags.maintenance?'Pausa geral ativa. As opções individuais serão aplicadas quando a pausa terminar.':'Controles atualizados. Cancelamentos continuam disponíveis.';
  }catch(error){
   if(closed||!root.isConnected||!allowed())return;
   status.textContent=({second_factor_required:'Confirme o segundo fator antes de alterar a configuração.',market_terms_required:'Publique os termos aprovados antes de liberar o serviço.',refresh_required:'Outro administrador alterou esta opção. Atualize antes de tentar novamente.'})[error?.message]||'Acesso indisponível. Confira a sessão e atualize.';
  }finally{busy=false}
 }
 root.ontoggle=()=>{if(root.open)refresh()};
 root.querySelector('[data-refresh]').onclick=()=>refresh();
 return dispose;
}
