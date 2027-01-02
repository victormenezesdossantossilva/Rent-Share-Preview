// Only member-owned text and preferences. Never store the response in browser storage.
const sections=['profile','notifications','consent','searches','posts','comments','sent','listings','rentals','exchanges'];
const MAX_BYTES=16*1024*1024;
const MAX_REQUESTS=1000;
export async function collectMemberData(db,owner,active,progress=()=>{}){
 const result={format:'swapstay-member-v1',started_at:new Date().toISOString()};
 let bytes=0,remaining=MAX_REQUESTS;
 const current=async()=>{
  if(!owner||!await active())throw Error('session');
 };
 for(const section of sections){
  const chunks=[];
  let next=null;
  do{
   await current();
   if(remaining--<=0)throw Error('size');
   const res=await db.rpc('my_export_page',{p_section:section,p_after:next});
   await current();
   const data=res?.data;
   if(res?.error||data?.subject!==owner||data.section!==section||!Array.isArray(data.items)||data.items.length>50||
    (data.next!==null&&(!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/.test(data.next)||
      (next&&data.next<=next)||data.items.length!==50)))throw Error('page');
   if(section==='profile'&&data.items.length!==1)throw Error('profile');
   bytes+=new Blob([JSON.stringify(data.items)]).size;
   if(bytes>MAX_BYTES)throw Error('size');
   chunks.push(...data.items);
   next=data.next;
  }while(next);
  result[section]=chunks;
  progress(sections.indexOf(section)+1,sections.length);
 }
 await current();
 const file=new Blob([JSON.stringify({...result,finished_at:new Date().toISOString()})],{type:'application/json'});
 if(file.size>MAX_BYTES)throw Error('size');
 return file;
}
export async function downloadMemberData(db,owner,active,status,text){
 const file=await collectMemberData(db,owner,active,(n,total)=>{
  status.textContent=text('Preparando a cópia','Preparing your copy','Preparando la copia')+' · '+n+'/'+total;
 });
 if(!await active())return;
 const link=document.createElement('a'),url=URL.createObjectURL(file);
 link.href=url;link.download='swapstay-'+new Date().toISOString().slice(0,10)+'.json';
 link.rel='noopener';link.hidden=true;document.body.append(link);
 try{
  link.click();
  status.textContent=text('Download solicitado. Guarde o arquivo em local privado.','Download requested. Keep this file private.','Descarga solicitada. Guarda el archivo en un lugar privado.');
 }finally{
  link.remove();
  const cleanup=()=>{URL.revokeObjectURL(url);clearTimeout(timer);window.removeEventListener('ss-account-change',cleanup);window.removeEventListener('pagehide',cleanup)};
  const timer=setTimeout(cleanup,30000);
  window.addEventListener('ss-account-change',cleanup);
  window.addEventListener('pagehide',cleanup);
 }
}
