import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || ""; } catch { return ""; }
})();
const BASE = "https://www.clubmahindra.com/rci/resorts/World/South%20America/Brazil/";
const NETWORK = "RCI";
const SOURCE_NOTE = "Mahindra External Exchange Directory, powered by RCI. Directory listing only; dates, inventory, eligibility and availability must be confirmed directly with the exchange network.";

function decodeHtml(value: string) {
  return value.replace(/&nbsp;|&#160;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'")
    .replace(/&ndash;|&#8211;/gi,"–").replace(/&mdash;|&#8212;/gi,"—")
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)));
}
function plain(value: string) { return decodeHtml(value.replace(/<[^>]*>/g," ").replace(/\s+/g," ")).trim(); }
function key(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim(); }
function parseLocation(raw: string) {
  let value=raw.replace(/,?\s*Brazil\s*$/i,"").trim();
  const match=value.match(/^(.*?),\s*([A-Z]{2})$/i);
  if(match)return {city:match[1].trim().replace(/[.,]+$/,""),state:match[2].toUpperCase()};
  return {city:value.replace(/[.,]+$/,"").trim(),state:null as string|null};
}
async function verifySchedulerToken(token: string) {
  if(!URL||!SERVICE||token.length<32)return false;
  const response=await fetch(URL+"/rest/v1/rpc/luma_verify_scheduler_token",{
    method:"POST",headers:{apikey:SERVICE,Authorization:"Bearer "+SERVICE,"Content-Type":"application/json"},
    body:JSON.stringify({p_token:token}),signal:AbortSignal.timeout(10000)
  });
  return response.ok && await response.json().catch(()=>false)===true;
}
async function fetchPage(page: number) {
  const url=page===1?BASE:BASE+"index"+page+".html";
  const response=await fetch(url,{headers:{"user-agent":"SwapStay Resort Directory Sync/1.0","accept":"text/html"},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error("Directory page "+page+" returned HTTP "+response.status);
  const html=await response.text();
  const headings=[...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)];
  const rows:any[]=[];
  for(const heading of headings){
    const title=plain(heading[1]);
    const match=title.match(/^(.*?)\s*[–—-]\s*#\s*([A-Z0-9]+)\s*$/i);
    if(!match)continue;
    const after=html.slice((heading.index||0)+heading[0].length);
    const locationMatch=after.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i);
    if(!locationMatch)continue;
    const location=plain(locationMatch[1]);
    if(!/Brazil/i.test(location))continue;
    const parsed=parseLocation(location);
    if(!match[1].trim()||!parsed.city)continue;
    rows.push({name:match[1].trim(),code:match[2].toUpperCase(),city:parsed.city,state:parsed.state,page_url:url});
  }
  return rows;
}
Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:{"Access-Control-Allow-Origin":"https://rent-share-preview2.pages.dev","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type, x-luma-scheduler-token","Access-Control-Allow-Methods":"POST, OPTIONS"}});
  if(req.method!=="POST")return Response.json({error:"Method not allowed"},{status:405});
  try{
    const token=req.headers.get("x-luma-scheduler-token")||"";
    if(!await verifySchedulerToken(token))return Response.json({error:"Unauthorized"},{status:401});
    const db=createClient(URL,SERVICE,{auth:{persistSession:false}});
    const pages=await Promise.all(Array.from({length:12},(_,i)=>fetchPage(i+1)));
    const entries=pages.flat();
    const byCode=new Map<string,any>();
    for(const row of entries)byCode.set(row.code,row);
    const uniqueRows=[...byCode.values()];
    if(entries.length<250||pages.some(p=>p.length===0))return Response.json({error:"Directory reconciliation aborted: incomplete page extraction.",pages_fetched:pages.filter(p=>p.length>0).length,entries_parsed:entries.length},{status:502});
    const {data:existing,error:existingError}=await db.from("resorts").select("id,name,city,state,is_catalog").eq("country","BR").eq("is_catalog",true).limit(3000);
    if(existingError)throw new Error("Could not read the current Brazil resort catalog.");
    const resortMap=new Map<string,any>();
    for(const row of existing||[])resortMap.set(key(row.name)+"|"+key(row.city),row);
    const missing:any[]=[];
    for(const row of uniqueRows){
      const k=key(row.name)+"|"+key(row.city);
      if(!resortMap.has(k)&&!missing.some(x=>key(x.name)+"|"+key(x.city)===k)){
        missing.push({name:row.name,city:row.city,state:row.state,country:"BR",is_catalog:true,source_url:row.page_url,model:"Não informado",operational_status:"Não verificado"});
      }
    }
    let created:any[]=[];
    if(missing.length){
      const {data,error}=await db.from("resorts").insert(missing).select("id,name,city,state");
      if(error)throw new Error("Could not add newly discovered resort catalog entries.");
      created=data||[];
      for(const row of created)resortMap.set(key(row.name)+"|"+key(row.city),row);
    }
    const affiliations:any[]=[];
    for(const row of uniqueRows){
      const resort=resortMap.get(key(row.name)+"|"+key(row.city));
      if(!resort)continue;
      affiliations.push({resort_id:resort.id,network:NETWORK,resort_code:row.code,affiliation_status:"listed",source_url:row.page_url,verified_at:new Date().toISOString(),notes:SOURCE_NOTE});
    }
    let linked=0;
    for(let i=0;i<affiliations.length;i+=100){
      const batch=affiliations.slice(i,i+100);
      const {data,error}=await db.from("resort_exchange_affiliations").upsert(batch,{onConflict:"resort_id,network,resort_code"}).select("id");
      if(error)throw new Error("Could not link RCI directory entries to resort records.");
      linked+=(data||[]).length;
    }
    const result={ok:true,source:"Mahindra External Exchange Directory powered by RCI",pages_fetched:pages.length,entries_parsed:entries.length,unique_affiliation_codes:uniqueRows.length,unique_properties: new Set(uniqueRows.map(x=>key(x.name)+"|"+key(x.city))).size,new_resorts_created:created.length,affiliations_upserted:linked,availability_verified:false,generated_at:new Date().toISOString()};
    console.log("rci-directory-sync",result);
    return Response.json(result);
  }catch(error){
    console.error("rci-directory-sync:",error instanceof Error?error.message:"unknown");
    return Response.json({error:error instanceof Error?error.message:"Directory sync failed"},{status:500});
  }
});
