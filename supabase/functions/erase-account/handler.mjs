// Authentication is checked before decoding any token claims. No user-selected subject.
const buckets=['post-media','listing-images','verification-documents'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export async function cleanFiles(admin,subject){
 if(!uuid.test(subject))return false;
 let previous=new Set();
 for(let i=0;i<=10;i++){
  const {data,error}=await admin.rpc('erasure_files',{deleted_subject:subject});
  if(error||!Array.isArray(data)||data.length>100)return false;
  if(!data.length)return true;
  if(i===10)return false;
  const batch=new Set();
  for(const item of data){
   if(!item||typeof item!=='object')return false;
   const {bucket_id,name}=item;
   if(!buckets.includes(bucket_id)||typeof name!=='string'||!name.startsWith(subject+'/')||
      !/^[a-zA-Z0-9_. /-]+$/.test(name)||name.split('/').some(p=>['','.','..'].includes(p)))return false;
   const key=bucket_id+'/'+name;
   if(batch.has(key)||previous.has(key))return false;
   batch.add(key);
  }
  previous=batch;
  for(const id of buckets){
   const paths=data.filter(f=>f.bucket_id===id).map(f=>f.name);
   if(paths.length&&(await admin.storage.from(id).remove(paths)).error)return false;
  }
 }
 return false;
}
export function makeHandler(admin,allowedOrigin){
 return async req=>{
  const headers={'content-type':'application/json','cache-control':'no-store','vary':'Origin',
    'access-control-allow-origin':allowedOrigin,'access-control-allow-headers':'authorization,apikey,content-type',
    'access-control-allow-methods':'POST,OPTIONS'};
  const send=(status,code)=>new Response(JSON.stringify({code}),{status,headers});
  if(!allowedOrigin||req.headers.get('origin')!==allowedOrigin)return send(403,'origin');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return send(405,'method');
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return send(415,'type');
  const token=req.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]+)$/)?.[1];
  if(!token)return send(401,'reauth');
  const body=await req.json().catch(()=>null);
  if(body?.confirm!=='EXCLUIR'||Object.keys(body).length!==1)return send(400,'confirmation');
  try{
   const {data,error}=await admin.auth.getUser(token);
   const id=data?.user?.id;
   if(error||!id||!uuid.test(id))return send(401,'reauth');
   const claims=JSON.parse(atob(token.split('.')[1].replaceAll('-','+').replaceAll('_','/')));
   const now=Math.floor(Date.now()/1000);
   if(claims.sub!==id||claims.role!=='authenticated'||!uuid.test(claims.session_id)||!(claims.exp>now)||
     !claims.amr?.some(m=>m.method==='password'&&Number.isInteger(m.timestamp)&&m.timestamp<=now&&now-m.timestamp<=120))
     return send(401,'reauth');
   if(data.user.factors?.some(f=>f.status==='verified')&&claims.aal!=='aal2')return send(401,'reauth');
   const check=await admin.rpc('erasure_prepare',{subject:id,login_session:claims.session_id});
   if(check.error)return send(503,'unavailable');
   if(check.data==='files_review')return send(202,'files_review');
   if(check.data!=='ready')return send(409,['groups','reauth'].includes(check.data)?check.data:'review');
   if((await admin.auth.admin.signOut(token,'global')).error)return send(503,'unavailable');
   if((await admin.auth.admin.deleteUser(id,false)).error)return send(409,'review');
   const done=await cleanFiles(admin,id).catch(()=>false);
   return done?send(200,'erased'):send(202,'files_pending');
  }catch{return send(503,'unavailable')}
 };
}
