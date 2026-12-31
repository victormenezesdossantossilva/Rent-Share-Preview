import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const allowed=new Set(["page_view","listing_view","resort_view","search","signup_start","signup_complete","login","favorite","exchange_request_start","exchange_request_complete","chat_open","chat_message","contact_click","listing_create","travel_service_outbound_click"]);
const OFFICIAL_ORIGIN = "https://swapstay.com.br";
const SITE_ORIGINS = new Set([OFFICIAL_ORIGIN, "https://rent-share-preview2.pages.dev"]);
Deno.serve(async(req:Request)=>{
 const origin = req.headers.get("origin") || "";
 const originAllowed = SITE_ORIGINS.has(origin);
 const cors={"Access-Control-Allow-Origin": originAllowed ? origin : OFFICIAL_ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
 const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json", "Cache-Control":"no-store"}});
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 if (!originAllowed) return reply({error:"Origin not allowed"},403);
 try{
  const url=Deno.env.get("SUPABASE_URL")||"";
  const anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"";
  const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!url||!anon||!service)return reply({error:"Analytics not configured"},503);
  const body=await req.json();
  const event=String(body?.event_name||"");
  const session=String(body?.session_id||"");
  const rawPath=String(body?.page_path||"");
  const path=/^\/(?:index(?:\.html)?|stays|explore|clubs|community|profile|trips|help|settings|socialsearch)?$/i.test(rawPath)?rawPath:"/";
  if(!allowed.has(event)||!/^[a-zA-Z0-9_-]{16,80}$/.test(session)||!rawPath.startsWith("/")||rawPath.length>240||rawPath.includes("?")||rawPath.includes("#"))return reply({error:"Invalid event"},400);
  const bearer=req.headers.get("authorization")||"";
  if(!bearer.startsWith("Bearer "))return reply({error:"Invalid session"},401);
  const auth=createClient(url,anon,{global:{headers:{Authorization:bearer}},auth:{persistSession:false}});
  const {data,error:authError}=await auth.auth.getUser();
  const userId=data?.user?.id;
  if(authError||!userId)return reply({error:"Invalid session"},401);
  const db=createClient(url,service,{auth:{persistSession:false}});
  const {count,error:limitError}=await db.from("luma_analytics_events").select("id",{count:"exact",head:true}).eq("user_id",userId).gte("created_at",new Date(Date.now()-60000).toISOString());
  if(limitError)return reply({error:"Service unavailable"},503);
  if((count||0)>=35)return reply({ok:true,limited:true},202);
  const ref=null;
  const raw=body?.metadata&&typeof body.metadata==="object"?body.metadata:{};
  const metadata:any={};
  for(const k of ["entity_type","entity_id","source","search_category","screen","service","brand"]){
   const v=raw[k];
   if(typeof v!=="string")continue;
   if(k==="entity_id"){
    if(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v))metadata[k]=v;
   }else if(/^[a-zA-Z][a-zA-Z _.-]{0,48}$/.test(v))metadata[k]=v;
  }
  // Anonymous history and consent cannot be claimed using a client-supplied ID.
  // Login tracking is separate from the visitor's personalization preferences.
  const {error}=await db.from("luma_analytics_events").insert({user_id:userId,session_id:session,event_name:event,page_path:path,referrer_host:ref,metadata});
  if(error)throw error;
  return reply({ok:true});
 }catch(e){console.error("luma-analytics");return reply({error:"Could not record analytics event"},500)}
});