import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const ORIGIN="https://rent-share-preview2.pages.dev";
const cors={"Access-Control-Allow-Origin":ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(d:unknown,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{...cors,"Content-Type":"application/json"}});
const isoDay=(d:Date)=>d.toISOString().slice(0,10);
async function readAllRows(makeQuery:()=>any){
 const rows:any[]=[];
 for(let page=0;page<100;page++){
  const result=await makeQuery().range(page*1000,page*1000+999);
  if(result.error)return {data:null,error:result.error,count:result.count??null};
  const batch=result.data||[];rows.push(...batch);
  if(batch.length<1000)return {data:rows,error:null,count:result.count??null};
 }
 return {data:rows,error:null,count:null};
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 if(req.headers.get("origin")!==ORIGIN)return reply({error:"Origin not allowed"},403);
 try{
  const url=Deno.env.get("SUPABASE_URL")||"",anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
  if(!url||!anon||!service)return reply({error:"Dashboard not configured"},503);
  const bearer=req.headers.get("authorization")||"";
  if(!bearer.startsWith("Bearer "))return reply({error:"Authentication required"},401);
  const auth=createClient(url,anon,{global:{headers:{Authorization:bearer}},auth:{persistSession:false}});
  const {data:authData,error:authError}=await auth.auth.getUser();
  if(authError||!authData.user)return reply({error:"Invalid session"},401);
  const {data:admin}=await auth.from("luma_crm_admins").select("user_id").eq("user_id",authData.user.id).maybeSingle();
  if(!admin)return reply({error:"CRM administrator access required"},403);
  const db=createClient(url,service,{auth:{persistSession:false}});
  const requestBody=await req.json().catch(()=>({}));
  if(requestBody?.action==="registrations"){
   const registrations:any[]=[];
   for(let page=1;page<=100;page++){
    const {data:userData,error:userError}=await db.auth.admin.listUsers({page,perPage:1000});
    if(userError)throw new Error("Could not load registration emails.");
    const batch=userData.users||[];
    registrations.push(...batch.map((u:any)=>({id:u.id,email:u.email||null,email_confirmed_at:u.email_confirmed_at||null,auth_created_at:u.created_at||null})));
    if(batch.length<1000)break;
   }
   return reply({ok:true,registrations,generated_at:new Date().toISOString()});
  }
  if(requestBody?.action==="client_activity"){
   const target=String(requestBody.user_id||"");
   if(!/^[0-9a-f-]{36}$/i.test(target))return reply({error:"Invalid client identifier"},400);
   const {data:personalizationConsent}=await db.from("luma_personalization_consents").select("consented,revoked_at").eq("user_id",target).maybeSingle();
   if(personalizationConsent?.consented!==true||personalizationConsent?.revoked_at)return reply({error:"Este viajante não autorizou o uso de preferências pela Luma."},403);
   const [profile,analytics,legacy,crmActivity]=await Promise.all([
    db.from("profiles").select("full_name,username").eq("id",target).maybeSingle(),
    db.from("luma_analytics_events").select("event_name,page_path,metadata,created_at").eq("user_id",target).order("created_at",{ascending:false}).limit(60),
    db.from("user_events").select("event_type,destination,resort_id,metadata,created_at").eq("user_id",target).order("created_at",{ascending:false}).limit(60),
    db.from("luma_crm_activities").select("activity_type,channel,direction,subject,body,outcome,occurred_at,created_by").eq("user_id",target).order("occurred_at",{ascending:false}).limit(60)
   ]);
   if(profile.error||analytics.error||legacy.error||crmActivity.error)throw new Error("Could not load client activity.");
   const timeline=[
    ...(analytics.data||[]).map((x:any)=>({at:x.created_at,type:x.event_name,detail:x.page_path,source:"site",metadata:x.metadata||{}})),
    ...(legacy.data||[]).map((x:any)=>({at:x.created_at,type:x.event_type,detail:x.destination||"Atividade na plataforma",source:"product",metadata:x.metadata||{}})),
    ...(crmActivity.data||[]).map((x:any)=>({at:x.occurred_at,type:x.activity_type,detail:x.subject||x.body||x.outcome||"Atividade de relacionamento",source:"crm",channel:x.channel,direction:x.direction,created_by:x.created_by}))
   ].sort((a,b)=>new Date(b.at).getTime()-new Date(a.at).getTime()).slice(0,100);
   return reply({ok:true,profile:profile.data||{},timeline});
  }
  if(requestBody?.action==="visitor_leads"){
   const {data:visitorLeads,error:visitorError}=await readAllRows(()=>db.from("luma_visitor_leads").select("id,travel_preferences,consented,consent_version,consented_at,first_seen_at,last_interaction_at,lead_stage,lead_score,lead_intent,last_intent_at").eq("consented",true).order("last_interaction_at",{ascending:false}).order("id",{ascending:true}));
   if(visitorError)throw new Error("Could not load consented visitor preferences.");
   const items=(visitorLeads||[]).map((x:any)=>({id:x.id,preferences:x.travel_preferences||{},stage:x.lead_stage||"explorando",score:x.lead_score||0,intent:x.lead_intent||"general_discovery",last_intent_at:x.last_intent_at,consented_at:x.consented_at,consent_version:x.consent_version,first_seen_at:x.first_seen_at,last_interaction_at:x.last_interaction_at}));
   return reply({ok:true,total:items.length,visitors:items});
  }
  if(requestBody?.action==="update_support_case"){
   const caseId=String(requestBody.case_id||"");
   const status=String(requestBody.status||"");
   const note=typeof requestBody.resolution_note==="string"?requestBody.resolution_note.trim().slice(0,2000):null;
   if(!/^[0-9a-f-]{36}$/i.test(caseId)||!["open","in_progress","waiting_user","resolved","closed"].includes(status))return reply({error:"Invalid support case update"},400);
   const patch:any={status,updated_at:new Date().toISOString()};
   if(note!==null)patch.resolution_note=note;
   patch.resolved_at=["resolved","closed"].includes(status)?new Date().toISOString():null;
   const {data:updated,error:updateError}=await db.from("luma_support_cases").update(patch).eq("id",caseId).select("id,status,priority,updated_at,resolved_at,resolution_note").maybeSingle();
   if(updateError)throw new Error("Could not update support case.");
   if(!updated)return reply({error:"Support case not found"},404);
   return reply({ok:true,case:updated});
  }
  if(requestBody?.action==="outreach_summary"){
   const since=new Date(Date.now()-30*24*60*60*1000).toISOString();
   const [sent,contacts,prefs,last]=await Promise.all([
    db.from("notifications").select("id",{count:"exact",head:true}).eq("type","luma_invite").gte("created_at",since),
    readAllRows(()=>db.from("luma_contact_preferences").select("user_id,marketing_opt_in,allowed_channels,do_not_contact")),
    readAllRows(()=>db.from("notification_preferences").select("user_id,in_app_enabled")),
    db.from("notifications").select("created_at").eq("type","luma_invite").order("created_at",{ascending:false}).limit(1).maybeSingle()
   ]);
   if(sent.error||contacts.error||prefs.error||last.error)throw new Error("Could not load Luma outreach metrics.");
   const prefMap=new Map((prefs.data||[]).map((x:any)=>[x.user_id,x.in_app_enabled]));
   const eligible=(contacts.data||[]).filter((x:any)=>x.marketing_opt_in&&!x.do_not_contact&&Array.isArray(x.allowed_channels)&&x.allowed_channels.includes("in_app")&&prefMap.get(x.user_id)===true).length;
   const optedIn=(contacts.data||[]).filter((x:any)=>x.marketing_opt_in&&!x.do_not_contact&&Array.isArray(x.allowed_channels)&&x.allowed_channels.includes("in_app")).length;
   return reply({ok:true,sent_30d:sent.count||0,eligible_in_app:eligible,opted_in_in_app:optedIn,last_sent_at:last.data?.created_at||null,frequency_cap_days:14});
  }
  if(requestBody?.action==="catalog_summary"){
   const [resortsCount,rci,interval]=await Promise.all([
    db.from("resorts").select("id",{count:"exact",head:true}).eq("country","BR").eq("is_catalog",true),
    readAllRows(()=>db.from("resort_exchange_affiliations").select("resort_id,resort_code").eq("network","RCI").order("resort_id",{ascending:true}).order("resort_code",{ascending:true})),
    readAllRows(()=>db.from("resort_exchange_affiliations").select("resort_id,resort_code").eq("network","Interval International").order("resort_id",{ascending:true}).order("resort_code",{ascending:true}))
   ]);
   if(resortsCount.error||rci.error||interval.error)throw new Error("Could not load resort directory totals.");
   const distinct=(rows:any[])=>({rows:rows.length,codes:new Set(rows.map(x=>x.resort_code).filter(Boolean)).size,resorts:new Set(rows.map(x=>x.resort_id)).size});
   return reply({ok:true,brazil_catalog_resorts:resortsCount.count||0,rci:distinct(rci.data||[]),interval:distinct(interval.data||[]),updated_at:new Date().toISOString()});
  }
  if(requestBody?.action==="classification_records"){
   const page=Math.max(0,Math.min(10000,Math.floor(Number(requestBody.page)||0)));
   const pageSize=Math.max(10,Math.min(100,Math.floor(Number(requestBody.page_size)||50)));
   const from=page*pageSize,to=from+pageSize-1;
   const {data:rows,count,error:rowsError}=await db.from("luma_crm_records").select("user_id,auto_segment,auto_intent,auto_confidence,auto_reasons,auto_uses_preferences,auto_classified_at",{count:"exact"}).order("auto_classified_at",{ascending:false,nullsFirst:false}).order("user_id",{ascending:true}).range(from,to);
   if(rowsError)throw new Error("Could not load classified CRM records.");
   const ids=(rows||[]).map((x:any)=>x.user_id);
   const profiles:any[]=[];
   for(let i=0;i<ids.length;i+=500){const batch=await db.from("profiles").select("id,full_name,username").in("id",ids.slice(i,i+500));if(batch.error)throw new Error("Could not load CRM profile labels.");profiles.push(...(batch.data||[]));}
   const profileMap=new Map(profiles.map((x:any)=>[x.id,{full_name:x.full_name,username:x.username}]));
   return reply({ok:true,total:count||0,page,page_size:pageSize,records:(rows||[]).map((x:any)=>({...x,profile:profileMap.get(x.user_id)||null}))});
  }
  if(requestBody?.action==="classification_summary"){
   const {data:rows,error:classificationError}=await readAllRows(()=>db.from("luma_crm_records").select("auto_segment,auto_intent,auto_confidence,auto_classified_at").order("auto_classified_at",{ascending:true}).order("user_id",{ascending:true}));
   if(classificationError)throw new Error("Could not load automatic CRM classification.");
   const segments:Record<string,number>={},intents:Record<string,number>={};
   let confidenceTotal=0,confidenceCount=0,lastClassified:string|null=null,classified=0;
   for(const row of rows||[]){
    const segment=String(row.auto_segment||"unclassified"),intent=String(row.auto_intent||"unknown");
    segments[segment]=(segments[segment]||0)+1;intents[intent]=(intents[intent]||0)+1;
    if(row.auto_classified_at){classified++;if(!lastClassified||row.auto_classified_at>lastClassified)lastClassified=row.auto_classified_at;}
    const confidence=Number(row.auto_confidence);if(Number.isFinite(confidence)){confidenceTotal+=confidence;confidenceCount++;}
   }
   return reply({ok:true,total:(rows||[]).length,classified,pending:Math.max(0,(rows||[]).length-classified),average_confidence:confidenceCount?Math.round(confidenceTotal/confidenceCount*1000)/1000:0,last_classified_at:lastClassified,segments:Object.entries(segments).map(([segment,total])=>({segment,total})).sort((a,b)=>b.total-a.total),intents:Object.entries(intents).map(([intent,total])=>({intent,total})).sort((a,b)=>b.total-a.total)});
  }
  if(requestBody?.action==="support_cases"){
   const {data:cases,error:caseError}=await readAllRows(()=>db.from("luma_support_cases").select("id,user_id,conversation_id,case_type,subject,summary,status,priority,source,requires_human,created_at,updated_at,resolved_at,resolution_note").order("created_at",{ascending:false}).order("id",{ascending:true}));
   if(caseError)throw new Error("Could not load support cases.");
   const ids=[...new Set((cases||[]).map((x:any)=>x.user_id))];
   const profiles:any[]=[];
   for(let i=0;i<ids.length;i+=500){const batch=await db.from("profiles").select("id,full_name,username").in("id",ids.slice(i,i+500));if(batch.error)throw new Error("Could not load support case profiles.");profiles.push(...(batch.data||[]));}
   const profileMap=new Map(profiles.map((x:any)=>[x.id,{full_name:x.full_name,username:x.username}]));
   return reply({ok:true,total:(cases||[]).length,cases:(cases||[]).map((x:any)=>({...x,profile:profileMap.get(x.user_id)||null}))});
  }
  const now=new Date(),start=new Date(now.getTime()-29*86400000),prevStart=new Date(now.getTime()-59*86400000),recent7=new Date(now.getTime()-6*86400000);
  const [profilesCount,profiles30,profiles60,listingCount,activeCount,events,stages,tasks,activities,conversations,messages,legacyEvents,supportCases,activityBreakdown]=await Promise.all([
   db.from("profiles").select("id",{count:"exact",head:true}),
   readAllRows(()=>db.from("profiles").select("id,created_at").gte("created_at",start.toISOString()).order("created_at",{ascending:true}).order("id",{ascending:true})),
   readAllRows(()=>db.from("profiles").select("id,created_at").gte("created_at",prevStart.toISOString()).lt("created_at",start.toISOString()).order("created_at",{ascending:true}).order("id",{ascending:true})),
   db.from("listings").select("id",{count:"exact",head:true}),
   db.from("listings").select("id",{count:"exact",head:true}).eq("status","active"),
   readAllRows(()=>db.from("luma_analytics_events").select("id,event_name,session_id,page_path,created_at").gte("created_at",start.toISOString()).order("created_at",{ascending:true}).order("id",{ascending:true})),
   readAllRows(()=>db.from("luma_crm_records").select("user_id,stage").order("user_id",{ascending:true})),
   db.from("luma_followup_tasks").select("status,due_at,priority",{count:"exact"}).in("status",["pending","approved"]).limit(2000),
   db.from("luma_crm_activities").select("id",{count:"exact",head:true}),
   db.from("swapstay_ai_conversations").select("id",{count:"exact",head:true}),
   db.from("swapstay_ai_messages").select("id",{count:"exact",head:true}),
   readAllRows(()=>db.from("user_events").select("id,event_type,created_at").gte("created_at",start.toISOString()).order("created_at",{ascending:true}).order("id",{ascending:true})),
   readAllRows(()=>db.from("luma_support_cases").select("id,status,priority",{count:"exact"}).in("status",["open","in_progress","waiting_user"]).order("id",{ascending:true})),
   readAllRows(()=>db.from("luma_crm_activities").select("id,activity_type,occurred_at").gte("occurred_at",start.toISOString()).order("occurred_at",{ascending:true}).order("id",{ascending:true}))
  ]);
  const failures=[profilesCount,profiles30,profiles60,listingCount,activeCount,events,stages,tasks,activities,conversations,messages,legacyEvents,supportCases,activityBreakdown].filter(x=>x.error);
  if(failures.length)throw new Error("Some dashboard sources could not be read.");
  const daily:Record<string,{visits:number,users:number,listings:number,unique:Set<string>}>={};
  for(let n=0;n<30;n++){const d=new Date(start.getTime()+n*86400000);daily[isoDay(d)]={visits:0,users:0,listings:0,unique:new Set()}}
  const eventRows=events.data||[];
  for(const e of eventRows){const day=isoDay(new Date(e.created_at));if(!daily[day])continue;if(e.event_name==="page_view"){daily[day].visits++;daily[day].unique.add(e.session_id)}}
  for(const p of profiles30.data||[]){const day=isoDay(new Date(p.created_at));if(daily[day])daily[day].users++}
  const series=Object.entries(daily).map(([date,v])=>({date,visits:v.visits,unique_visitors:v.unique.size,registrations:v.users}));
  const totalVisits=eventRows.filter((e:any)=>e.event_name==="page_view").length;
  const uniqueVisitors=new Set(eventRows.filter((e:any)=>e.event_name==="page_view").map((e:any)=>e.session_id)).size;
  const countEvent=(name:string)=>eventRows.filter((e:any)=>e.event_name===name).length;
  const pages:Record<string,number>={},eventTypes:Record<string,number>={};
  for(const e of eventRows){if(e.event_name==="page_view")pages[e.page_path]=(pages[e.page_path]||0)+1;eventTypes[e.event_name]=(eventTypes[e.event_name]||0)+1}
  const stagesMap:Record<string,number>={};const trackedStageUsers=new Set<string>();for(const x of stages.data||[]){trackedStageUsers.add(x.user_id);const stage=String(x.stage||"novo");stagesMap[stage]=(stagesMap[stage]||0)+1}const untrackedProfiles=Math.max(0,(profilesCount.count||0)-trackedStageUsers.size);if(untrackedProfiles)stagesMap.novo=(stagesMap.novo||0)+untrackedProfiles;
  const legacy:Record<string,number>={};for(const x of legacyEvents.data||[])legacy[x.event_type]=(legacy[x.event_type]||0)+1;
  const reg30=(profiles30.data||[]).length,regPrev=(profiles60.data||[]).length;
  const dailyReg7=(profiles30.data||[]).filter((x:any)=>new Date(x.created_at)>=recent7).length/7;
  const dailyReg30=reg30/30;
  const dailyVisit7=series.slice(-7).reduce((a,x)=>a+x.visits,0)/7;
  const dailyVisit30=totalVisits/30;
  const enough=eventRows.length>=20||reg30>=5;
  const forecast=(base:number,recent:number)=>enough?{low:Math.round(Math.max(0,Math.min(base,recent*.7))*30),base:Math.round((base*.7+recent*.3)*30),high:Math.round(Math.max(base,recent)*30),method:"média ponderada entre ritmo de 30 dias e últimos 7 dias"}:null;
  const supportStatuses:Record<string,number>={},crmActivityTypes:Record<string,number>={};for(const x of supportCases.data||[])supportStatuses[x.status]=(supportStatuses[x.status]||0)+1;for(const x of activityBreakdown.data||[])crmActivityTypes[x.activity_type]=(crmActivityTypes[x.activity_type]||0)+1;const listingStatuses={active:activeCount.count||0,other:Math.max(0,(listingCount.count||0)-(activeCount.count||0))};
  return reply({ok:true,generated_at:now.toISOString(),period_days:30,metrics:{total_users:profilesCount.count||0,new_users_30d:reg30,new_users_previous_30d:regPrev,active_listings:activeCount.count||0,total_listings:listingCount.count||0,visits_30d:totalVisits,unique_visitors_30d:uniqueVisitors,leads:profilesCount.count||0,open_followups:tasks.count||0,open_support_cases:supportCases.count||0,crm_activities:activities.count||0,ai_conversations:conversations.count||0,ai_messages:messages.count||0,listing_views:countEvent("listing_view")+countEvent("resort_view")+(legacy.view_listing||0)+(legacy.view_resort||0),searches:countEvent("search"),completed_signups:reg30,exchange_completions:countEvent("exchange_request_complete")+(legacy.exchange_request||0)},series,stages:stagesMap,listing_statuses:listingStatuses,support_statuses:supportStatuses,crm_activity_types:crmActivityTypes,top_pages:Object.entries(pages).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([path,views])=>({path,views})),event_types:eventTypes,legacy_events:legacy,projections:{new_users_30d:forecast(dailyReg30,dailyReg7),visits_30d:forecast(dailyVisit30,dailyVisit7),confidence:enough?"baixa a moderada; baseada no histórico disponível":"insuficiente; aguarde coleta de pelo menos 7 dias e volume mínimo"},data_quality:{analytics_events:events.data?.length||0,profiles_sampled:profiles30.data?.length||0,visits_tracking_starts_after_deployment:true}});
 }catch(e){console.error("luma-crm-dashboard",e);return reply({error:e instanceof Error?e.message:"Unexpected error"},500)}
});