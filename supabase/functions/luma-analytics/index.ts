import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const allowed=new Set(["page_view","listing_view","resort_view","search","signup_start","signup_complete","login","favorite","exchange_request_start","exchange_request_complete","chat_open","chat_message","contact_click","listing_create","travel_service_outbound_click"]);
const OFFICIAL_ORIGIN = "https://swapstay.com.br";
const SITE_ORIGINS = new Set([OFFICIAL_ORIGIN, "https://rent-share-preview2.pages.dev"]);
Deno.serve(async(req:Request)=>{
 const origin = req.headers.get("origin") || "";
 const originAllowed = SITE_ORIGINS.has(origin);
 const cors={"Access-Control-Allow-Origin": originAllowed ? origin : OFFICIAL_ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
 const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json"}});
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
  const path=String(body?.page_path||"");
  if(!allowed.has(event)||!/^[a-zA-Z0-9_-]{16,80}$/.test(session)||!path.startsWith("/")||path.length>240||path.includes("?")||path.includes("#"))return reply({error:"Invalid event"},400);
  const db=createClient(url,service,{auth:{persistSession:false}});
  const {count}=await db.from("luma_analytics_events").select("id",{count:"exact",head:true}).eq("session_id",session).gte("created_at",new Date(Date.now()-60000).toISOString());
  if((count||0)>=35)return reply({ok:true,limited:true},202);
  let userId:string|null=null;
  const bearer=req.headers.get("authorization")||"";
  if(bearer.startsWith("Bearer ")){
   const auth=createClient(url,anon,{global:{headers:{Authorization:bearer}},auth:{persistSession:false}});
   const {data}=await auth.auth.getUser();
   userId=data.user?.id||null;
  }
  const ref=typeof body?.referrer_host==="string"?body.referrer_host.slice(0,120):null;
  const raw=body?.metadata&&typeof body.metadata==="object"?body.metadata:{};
  const metadata:any={};
  for(const k of ["entity_type","entity_id","source","search_category","screen","service","brand"]){
   const v=raw[k];
   if(typeof v==="string"&&v.length<=120&&/^[a-zA-Z0-9 _.,:-]*$/.test(v))metadata[k]=v;
  }
  if(userId){
   await db.from("luma_analytics_events").update({user_id:userId}).eq("session_id",session).is("user_id",null).gte("created_at",new Date(Date.now()-86400000).toISOString());
   if(event==="login"){
    try{
     const {data:visitor}=await db.from("luma_visitor_leads").select("id,travel_preferences,consented,consent_version,lead_stage,lead_score,lead_intent").eq("session_id",session).eq("consented",true).maybeSingle();
     if(visitor?.consented===true){
      const {data:existingConsent}=await db.from("luma_personalization_consents").select("consented,revoked_at").eq("user_id",userId).maybeSingle();
      const explicitlyDenied=!!existingConsent&&(existingConsent.consented!==true||!!existingConsent.revoked_at);
      if(!explicitlyDenied){
       const {data:existingProfile}=await db.from("luma_travel_profiles").select("travel_preferences").eq("user_id",userId).maybeSingle();
       const current=existingProfile?.travel_preferences&&typeof existingProfile.travel_preferences==="object"?existingProfile.travel_preferences:{};
       const visitorPrefs=visitor.travel_preferences&&typeof visitor.travel_preferences==="object"?visitor.travel_preferences:{};
       const merged=current.travel&&typeof current.travel==="object"?{...current,travel:{...current.travel,...visitorPrefs}}:{...current,...visitorPrefs};
       const now=new Date().toISOString();
       const {error:profileError}=await db.from("luma_travel_profiles").upsert({user_id:userId,travel_preferences:merged,consent_at:now,source:"visitor_opt_in",updated_at:now},{onConflict:"user_id"});
       if(profileError)throw profileError;
       const {error:consentError}=await db.from("luma_personalization_consents").upsert({user_id:userId,consented:true,consent_version:visitor.consent_version||"1.0",purpose:"Preferências de viagem autorizadas na conversa com Luma visitante para personalização e CRM SwapStay",accepted_at:now,revoked_at:null,updated_at:now},{onConflict:"user_id"});
       if(consentError)throw consentError;
       await db.from("luma_crm_records").upsert({user_id:userId,stage:"cliente",lead_score:Math.max(0,Math.min(100,Number(visitor.lead_score)||0)),priority:Number(visitor.lead_score)>=75?"high":"normal",contact_status:"replied",next_best_action:"Boas-vindas e orientação inicial após cadastro",last_contact_at:now,updated_at:now},{onConflict:"user_id",ignoreDuplicates:true});
       await db.from("luma_visitor_leads").delete().eq("id",visitor.id);
      }
     }
    }catch(mergeError){console.warn("Luma visitor preference transfer skipped",mergeError instanceof Error?mergeError.message:"unknown");}
   }
  }
  const {error}=await db.from("luma_analytics_events").insert({user_id:userId,session_id:session,event_name:event,page_path:path,referrer_host:ref,metadata});
  if(error)throw error;
  return reply({ok:true});
 }catch(e){console.error("luma-analytics",e);return reply({error:"Could not record analytics event"},500)}
});