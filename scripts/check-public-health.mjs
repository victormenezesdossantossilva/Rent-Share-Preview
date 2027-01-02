import {pathToFileURL} from 'node:url';
import '../public-health.js';
export const {checkHealth}=globalThis.SwapStayHealth;
export async function runHealth(check=()=>checkHealth(fetch,undefined,true),alert=console.error,sleep=ms=>new Promise(done=>setTimeout(done,ms))){
 for(let attempt=1;attempt<=3;attempt++){
  try{return await check()}
  catch{if(attempt<3)await sleep(15000)}
 }
 alert('::error::SwapStay public shell unavailable or inconsistent. Check Pages and release versions.');
 return null;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const version=await runHealth();
 if(version)console.log('Public shell healthy',version);
 else process.exitCode=1;
}
