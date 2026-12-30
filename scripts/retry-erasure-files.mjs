// Operator-only. No HTTP endpoint, automatic scheduling, account deletion or blanket scan.
// The service RPC authorizes each batch against a committed erasure and current ownership.
import {pathToFileURL} from 'node:url';
import {cleanFiles} from '../supabase/functions/erase-account/handler.mjs';

export async function retryErasure(env, argv, createClient) {
  const ref=env.SWAPSTAY_ERASURE_PROJECT;
  const key=env.SUPABASE_SECRET_KEY||env.SUPABASE_SERVICE_ROLE_KEY;
  const subject=env.SWAPSTAY_ERASURE_SUBJECT;
  if(argv.length!==1 || argv[0]!=='--apply' || !key || !/^[a-z0-9]{20}$/.test(ref||'') ||
     !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(subject||''))return 'configuration';
  const origin='https://'+ref+'.supabase.co';
  if(env.SUPABASE_URL!==origin)return 'configuration';
  try {
    const admin=createClient(origin,key,{
      auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
      global:{fetch:(request,init)=>fetch(request,{...init,redirect:'error',signal:AbortSignal.timeout(15000)})}
    });
    return await cleanFiles(admin,subject)?'complete':'pending';
  }catch{return 'pending'}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try {
    const {createClient}=await import('@supabase/supabase-js');
    const state=await retryErasure(process.env,process.argv.slice(2),createClient);
    console.log('Erasure file retry',state);
    process.exitCode=state==='complete'?0:state==='configuration'?2:1;
  }catch{
    console.error('Erasure file retry unavailable');
    process.exitCode=1;
  }
}
