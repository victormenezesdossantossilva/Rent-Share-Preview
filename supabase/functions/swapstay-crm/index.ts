import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? (() => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default ?? ""; } catch { return ""; }
})();
const ALLOWED = new Set(["https://swapstay.com.br", "https://rent-share-preview2.pages.dev"]);
function cors(origin: string | null) {
  const allow = origin && (ALLOWED.has(origin) || /^https:\/\/[a-z0-9-]+\.rent-share-preview2\.pages\.dev$/.test(origin)) ? origin : "https://rent-share-preview2.pages.dev";
  return {"Access-Control-Allow-Origin":allow,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
}
function reply(data: unknown, status=200, origin: string|null=null) {
  return new Response(JSON.stringify(data),{status,headers:{...cors(origin),"Content-Type":"application/json","Cache-Control":"no-store"}});
}
async function db(path: string) {
  const r=await fetch(SUPABASE_URL+"/rest/v1/"+path,{headers:{apikey:SERVICE_KEY,Authorization:"Bearer "+SERVICE_KEY}});
  const t=await r.text(); let d:any=[]; try{d=t?JSON.parse(t):[]}catch{d=[]}
  if(!r.ok) throw new Error("CRM database query failed: "+r.status);
  return d;
}
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("Origin");
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors(origin)});
 if(req.method!=="POST") return reply({error:"Method not allowed"},405,origin);
 try{
  const auth=req.headers.get("Authorization")??"";
  if(!auth.startsWith("Bearer ")) return reply({error:"Faça login para acessar o CRM."},401,origin);
  const verified=await fetch(SUPABASE_URL+"/auth/v1/user",{headers:{apikey:ANON_KEY,Authorization:auth}});
  if(!verified.ok) return reply({error:"Sua sessão expirou. Entre novamente."},401,origin);
  const user=await verified.json();
  const admins=await db("luma_crm_admins?select=user_id&user_id=eq."+encodeURIComponent(String(user?.id||""))+"&limit=1");
  if(!Array.isArray(admins)||!admins.some((x:any)=>x.user_id===user.id)) return reply({error:"Acesso restrito à administração do SwapStay."},403,origin);
  const body=await req.json().catch(()=>({}));
  if(body?.action!=="list") return reply({error:"Ação inválida."},400,origin);
  const [profiles,travel,conversations,consents,contacts]=await Promise.all([
   db("profiles?select=id,full_name,username,phone,city,state,country,created_at,onboarding_completed&order=created_at.desc&limit=1000"),
   db("luma_travel_profiles?select=user_id,travel_preferences,consent_at,source,updated_at&limit=1000"),
   db("swapstay_ai_conversations?select=user_id,updated_at&order=updated_at.desc&limit=5000"),
   db("luma_personalization_consents?select=user_id,consented,revoked_at&consented=eq.true&revoked_at=is.null&limit=1000"),
   db("luma_contact_preferences?select=user_id,marketing_opt_in,do_not_contact&limit=1000")
  ]);
  const travelById=new Map((travel??[]).map((x:any)=>[x.user_id,x]));
  const consented=new Set((consents??[]).map((x:any)=>x.user_id));
  const contactById=new Map((contacts??[]).map((x:any)=>[x.user_id,x]));
  const lastById=new Map<string,string>();
  const counts=new Map<string,number>();
  for(const c of conversations??[]){counts.set(c.user_id,(counts.get(c.user_id)??0)+1);if(!lastById.has(c.user_id))lastById.set(c.user_id,c.updated_at)}
  const rows=(profiles??[]).map((p:any)=>{
   const allowed=consented.has(p.id);
   const t:any=allowed?travelById.get(p.id):null;
   const contact:any=contactById.get(p.id);
   const canContact=contact?.marketing_opt_in===true&&contact?.do_not_contact!==true;
   return {...p,phone:canContact?p.phone:null,travel_preferences:t?.travel_preferences??{},personalization_consent:allowed,marketing_opt_in:canContact,travel_profile_updated_at:t?.updated_at??null,conversation_count:counts.get(p.id)??0,last_conversation_at:lastById.get(p.id)??null};
  });
  return reply({customers:rows,generated_at:new Date().toISOString()},200,origin);
 }catch(e){console.error("swapstay-crm",e instanceof Error?e.message:"unknown");return reply({error:"Não foi possível carregar o CRM agora."},500,origin)}
});