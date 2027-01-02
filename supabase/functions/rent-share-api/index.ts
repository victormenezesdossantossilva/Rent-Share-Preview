import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { quotedRental } from "./quote.mjs";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Content-Type":"application/json"};
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:corsHeaders});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:corsHeaders});
 const auth=req.headers.get("Authorization"); if(!auth?.startsWith("Bearer ")) return json({error:"authentication_required"},401);
 const supabase=createClient(Deno.env.get("SUPABASE_URL")??"",Deno.env.get("SUPABASE_PUBLISHABLE_KEY")??Deno.env.get("SUPABASE_ANON_KEY")??"",{global:{headers:{Authorization:auth}}});
 const token=auth.replace(/^Bearer\s+/i,""); const {data:{user},error:ue}=await supabase.auth.getUser(token); if(ue||!user) return json({error:"invalid_session"},401);
 const url=new URL(req.url),op=url.searchParams.get("op")??(req.method==="GET"?"me":"");
 const {data:allowed,error:re}=await supabase.rpc("check_api_rate_limit",{p_user_id:user.id,p_action:op||"unknown",p_limit:60,p_window_seconds:60});
 if(re||allowed!==true) return json({error:"rate_limited"},429);
 try{
  if(op==="health") return json({ok:true,service:"rent-share-api",user_id:user.id});
  if(op==="me"){const {data,error}=await supabase.from("profile_directory").select("id,full_name,username,avatar_url,bio,city,state,country,has_verified_badge,created_at").eq("id",user.id).single();if(error)return json({error:"profile_error"},500);return json({profile:data});}
  if(op==="recommendations"){const {data,error}=await supabase.rpc("recommendation_scores",{p_user_id:user.id});if(error)return json({error:"recommendation_error"},500);return json({recommendations:data??[]});}
  if(op==="send_exchange_request"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();const {data,error}=await supabase.rpc("send_exchange_request",{p_listing_id:b.listing_id,p_offered_week_id:b.offered_week_id??null,p_message:b.message??null});if(error)return json({error:error.message},400);return json({request:data});}
  if(op==="respond_exchange_request"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();if(!["accepted","rejected"].includes(b.decision))return json({error:"invalid_decision"},400);const {data,error}=await supabase.rpc("respond_exchange_request",{p_request_id:b.request_id,p_decision:b.decision});if(error)return json({error:error.message},400);return json({request:data});}
  if(op==="cancel_exchange_request"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();const {data,error}=await supabase.rpc("cancel_exchange_request",{p_request_id:b.request_id});if(error)return json({error:error.message},400);return json({request:data});}
  if(op==="respond_rental_booking"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();if(!["confirmed","rejected"].includes(b.decision))return json({error:"invalid_decision"},400);const {data,error}=await supabase.rpc("respond_rental_booking",{p_booking_id:b.booking_id,p_decision:b.decision});if(error)return json({error:error.message},400);return json({booking:data});}
  if(op==="set_week_status"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();if(!["available","reserved"].includes(b.status))return json({error:"invalid_week_status"},400);const {data,error}=await supabase.rpc("set_week_status",{p_week_id:b.week_id,p_status:b.status});if(error)return json({error:error.message},400);return json({week:data});}
  if(op==="rent_listing_quoted")return await quotedRental(req,user,supabase,json);
  if(op==="rent_listing"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();const {data,error}=await supabase.rpc("create_rental_booking",{p_listing_id:b.listing_id});if(error)return json({error:error.message},400);return json({booking:data});}
  if(op==="start_chat"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();const {data,error}=await supabase.rpc("start_conversation",{p_other_user_id:b.user_id});if(error)return json({error:error.message},400);return json({conversation_id:data});}
  if(op==="touch_chat"){if(req.method!=="POST")return json({error:"method_not_allowed"},405);const b=await req.json();const {error}=await supabase.rpc("touch_conversation",{p_conversation_id:b.conversation_id});if(error)return json({error:error.message},400);return json({ok:true});}
  return json({error:"unknown_operation"},404);
 }catch{return json({error:"internal_error"},500)}
});