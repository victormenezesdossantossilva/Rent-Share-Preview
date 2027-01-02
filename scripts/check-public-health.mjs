// Public, read-only check. No cookies, customer data, service keys or redirect following.
import {pathToFileURL} from 'node:url';
export async function checkHealth(request=fetch){
 const read=async(path,mime)=>{
  const r=await request(new URL(path,'https://swapstay.com.br'),{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(r.status!==200||!mime.test(r.headers.get('content-type')||''))throw Error('response');
  return r.text();
 };
 const html=await read('/',/text\/html/i);
 const version=html.match(/src="\/app\.js\?v=([\w-]+)"/)?.[1];
 if(!version||!html.includes('id="main"')||version!==html.match(/name="swapstay-release" content="([\w.-]+)"/)?.[1].replaceAll('.',''))throw Error('shell');
 const [app,worker]=await Promise.all(['/app.js?v='+version,'/sw.js'].map(p=>read(p,/javascript/i)));
 if(!app.includes('async function go(p)')||!app.includes('/secondary-screens.js?v='+version+"'")||!worker.includes('/app.js?v='+version+"'"))throw Error('release');
 return version;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log('Public shell healthy',await checkHealth())}
 catch{console.error('::error::SwapStay public shell unavailable or inconsistent. Check Pages and release versions.');process.exitCode=1}
}
