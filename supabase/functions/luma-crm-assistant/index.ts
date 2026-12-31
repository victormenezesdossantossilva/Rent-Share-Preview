import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

function parseModelJson(raw: string): any {
  const text = String(raw || "").replace(/^\uFEFF/, "").replace(/^\s*\x60{3}(?:json)?\s*/i, "").replace(/\s*\x60{3}\s*$/i, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  const candidate = start >= 0 && end > start ? text.slice(start, end + 1) : text;
  try { return JSON.parse(candidate); } catch {
    const repaired = candidate
      .replace(/,\s*([}\]])/g, "$1")
      .replace(/(:\s*)-\s*(?=[^0-9])/g, "$1null")
      .replace(/\bundefined\b/g, "null");
    try { return JSON.parse(repaired); } catch {
      throw new Error("A Luma retornou uma resposta estruturada inválida. Tente novamente; nenhum dado foi alterado.");
    }
  }
}
const OFFICIAL_ORIGIN = "https://swapstay.com.br";
const SITE_ORIGINS = new Set([OFFICIAL_ORIGIN, "https://rent-share-preview2.pages.dev"]);
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const originAllowed = SITE_ORIGINS.has(origin);
  const cors = {
    "Access-Control-Allow-Origin": originAllowed ? origin : OFFICIAL_ORIGIN,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...cors, "Content-Type": "application/json" },
  });
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (origin && !originAllowed) return json({ error: "Origin not allowed" }, 403);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const geminiKey = Deno.env.get("GEMINI_API_KEY") || Deno.env.get("GOOGLE_API_KEY");
    if (!url || !anon || !serviceKey || !geminiKey) throw new Error("Required server configuration is missing.");
    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Authentication required" }, 401);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Invalid session" }, 401);
    const { data: admin, error: adminError } = await userClient.from("luma_crm_admins").select("user_id").eq("user_id", authData.user.id).maybeSingle();
    if (adminError || !admin) return json({ error: "CRM administrator access required" }, 403);
    const body = await req.json();
    if (body?.action !== "run_analysis") return json({ error: "Unsupported action" }, 400);
    const db = createClient(url, serviceKey, { auth: { persistSession: false } });
    const since30 = new Date(Date.now() - 30 * 86400000).toISOString();
    const since90 = new Date(Date.now() - 90 * 86400000).toISOString();
    const [{ data: crm, error: crmError }, { data: travel, error: travelError }, { data: pending, error: pendingError }, { data: contacts, error: contactsError }, { data: consents, error: consentsError }, { data: analytics, error: analyticsError }, { count: totalUsers }, { count: activeListings }, { data: visitorLeads, error: visitorError }, { data: memberListings, error: memberListingsError }, { data: rentalBookings, error: rentalBookingsError }, { data: exchangeRequests, error: exchangeRequestsError }, { data: ownerships, error: ownershipsError }, { data: hostProperties, error: hostPropertiesError }, { data: supportCases, error: supportCasesError }, { data: clubs, error: clubsError }, { data: clubMemberships, error: clubMembershipsError }, { data: clubPosts, error: clubPostsError }] = await Promise.all([
      db.from("luma_crm_records").select("user_id,stage,lead_score,priority,last_contact_at,follow_up_at,contact_status,next_best_action").limit(250),
      db.from("luma_travel_profiles").select("user_id,travel_preferences,source,updated_at").limit(250),
      db.from("luma_followup_tasks").select("user_id").in("status", ["pending","approved"]).limit(1000),
      db.from("luma_contact_preferences").select("user_id,marketing_opt_in,allowed_channels,do_not_contact").limit(500),
      db.from("luma_personalization_consents").select("user_id,consented,revoked_at").eq("consented", true).is("revoked_at", null).limit(1000),
      db.from("luma_analytics_events").select("user_id,event_name,page_path,created_at").gte("created_at", since30).limit(10000),
      db.from("profiles").select("id", { count: "exact", head: true }),
      db.from("listings").select("id", { count: "exact", head: true }).eq("status", "active"),
      db.from("luma_visitor_leads").select("travel_preferences,last_interaction_at,lead_stage,lead_score,lead_intent").eq("consented", true).gte("last_interaction_at", since30).limit(1000),
      db.from("listings").select("owner_id,status,listing_type").gte("created_at", since90).limit(5000),
      db.from("rental_bookings").select("renter_id,status,created_at,completed_at").gte("created_at", since90).limit(5000),
      db.from("exchange_requests").select("requester_id,status,created_at,completed_at").gte("created_at", since90).limit(5000),
      db.from("ownerships").select("owner_id,ownership_type,verified").limit(5000),
      db.from("host_properties").select("owner_id,publication_status,property_type").gte("created_at", since90).limit(5000),
      db.from("luma_support_cases").select("case_type,status,priority,created_at").gte("created_at", since30).limit(1000),
      db.from("swapstay_clubs").select("id,name,sort_order").eq("is_active", true).order("sort_order").limit(30),
      db.from("swapstay_club_members").select("club_id,joined_at").gte("joined_at", since30).limit(10000),
      db.from("posts").select("club_id,created_at").not("club_id","is",null).gte("created_at", since30).limit(10000),
    ]);
    if (crmError || travelError || pendingError || contactsError || consentsError || analyticsError || visitorError || memberListingsError || rentalBookingsError || exchangeRequestsError || ownershipsError || hostPropertiesError || supportCasesError || clubsError || clubMembershipsError || clubPostsError) throw new Error("Could not load CRM data.");
    const travelMap = new Map((travel || []).map((x: any) => [x.user_id, x]));
    const aggregateByUser = (rows: any[], key: string, field: string) => {
      const map = new Map<string, any>();
      for (const row of rows || []) {
        const uid = row[key];
        if (!uid) continue;
        const current = map.get(uid) || { total: 0, statuses: {}, types: {} };
        current.total++;
        if (row.status) current.statuses[row.status] = (current.statuses[row.status] || 0) + 1;
        if (row.listing_type || row.ownership_type || row.property_type) {
          const type = row.listing_type || row.ownership_type || row.property_type;
          current.types[type] = (current.types[type] || 0) + 1;
        }
        map.set(uid, current);
      }
      return map;
    };
    const listingMap = aggregateByUser(memberListings || [], "owner_id", "listing_type");
    const rentalMap = aggregateByUser(rentalBookings || [], "renter_id", "status");
    const exchangeMap = aggregateByUser(exchangeRequests || [], "requester_id", "status");
    const ownershipMap = aggregateByUser(ownerships || [], "owner_id", "ownership_type");
    const hostPropertyMap = aggregateByUser(hostProperties || [], "owner_id", "property_type");
    const pendingUsers = new Set((pending || []).map((x: any) => x.user_id));
    const contactMap = new Map((contacts || []).map((x: any) => [x.user_id, x]));
    const consentedUsers = new Set((consents || []).map((x: any) => x.user_id));
    const eligible = (crm || []).filter((x: any) => travelMap.has(x.user_id) && consentedUsers.has(x.user_id));
    const analyticsRows = analytics || [];
    const eventCounts: Record<string, number> = {};
    const pageCounts: Record<string, number> = {};
    const userActivity = new Map<string, any>();
    for (const ev of analyticsRows) {
      eventCounts[ev.event_name] = (eventCounts[ev.event_name] || 0) + 1;
      if (ev.event_name === "page_view") pageCounts[ev.page_path] = (pageCounts[ev.page_path] || 0) + 1;
      if (ev.user_id) {
        const current = userActivity.get(ev.user_id) || { events: 0, last_seen: ev.created_at, event_types: {} };
        current.events++;
        if (new Date(ev.created_at) > new Date(current.last_seen)) current.last_seen = ev.created_at;
        current.event_types[ev.event_name] = (current.event_types[ev.event_name] || 0) + 1;
        userActivity.set(ev.user_id, current);
      }
    }
    const visitorRows = visitorLeads || [];
    const visitorClimate: Record<string, number> = {};
    const visitorDestinations: Record<string, number> = {};
    const visitorInterests: Record<string, number> = {};
    const visitorStages: Record<string, number> = {};
    const visitorIntents: Record<string, number> = {};
    const visitorScores: number[] = [];
    for (const row of visitorRows) {
      const prefs: any = row.travel_preferences || {};
      const stage = String(row.lead_stage || "explorando"); visitorStages[stage] = (visitorStages[stage] || 0) + 1;
      const intent = String(row.lead_intent || "general_discovery"); visitorIntents[intent] = (visitorIntents[intent] || 0) + 1;
      if (Number.isFinite(Number(row.lead_score))) visitorScores.push(Number(row.lead_score));
      if (prefs.climate_preference) visitorClimate[prefs.climate_preference] = (visitorClimate[prefs.climate_preference] || 0) + 1;
      if (typeof prefs.dream_destination === "string" && prefs.dream_destination.trim()) {
        const key = prefs.dream_destination.trim().slice(0, 80);
        visitorDestinations[key] = (visitorDestinations[key] || 0) + 1;
      }
      if (Array.isArray(prefs.interests)) for (const interest of prefs.interests.slice(0, 8)) {
        if (typeof interest === "string") visitorInterests[interest] = (visitorInterests[interest] || 0) + 1;
      }
    }
    const topCounts = (counts: Record<string, number>) => Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, count]) => ({ label, count }));
    const supportByType: Record<string, number> = {}, supportByStatus: Record<string, number> = {}, supportByPriority: Record<string, number> = {};
    for (const c of supportCases || []) { supportByType[c.case_type || "other"] = (supportByType[c.case_type || "other"] || 0) + 1; supportByStatus[c.status || "unknown"] = (supportByStatus[c.status || "unknown"] || 0) + 1; supportByPriority[c.priority || "normal"] = (supportByPriority[c.priority || "normal"] || 0) + 1; }
    const platformSnapshot = {
      period_days: 30,
      consented_anonymous_visitors: { total: visitorRows.length, funnel_stages: visitorStages, intent_categories: topCounts(visitorIntents), average_interest_score: visitorScores.length ? Math.round(visitorScores.reduce((a,b)=>a+b,0)/visitorScores.length) : null, climate_preferences: topCounts(visitorClimate), dream_destinations: topCounts(visitorDestinations), interests: topCounts(visitorInterests), use: "Somente tendências agregadas de visitantes que autorizaram salvar preferências; sem identificadores ou dados de contato." },
      registered_users_total: totalUsers || 0,
      active_listings: activeListings || 0,
      last_90_days_platform_activity: {
        member_listings_created: (memberListings || []).length,
        rental_bookings: (rentalBookings || []).length,
        exchange_requests: (exchangeRequests || []).length,
        ownership_records: (ownerships || []).length,
        host_properties_created: (hostProperties || []).length,
        rental_statuses: topCounts((rentalBookings || []).reduce((a: any, x: any) => { a[x.status || "unknown"] = (a[x.status || "unknown"] || 0) + 1; return a; }, {})),
        exchange_statuses: topCounts((exchangeRequests || []).reduce((a: any, x: any) => { a[x.status || "unknown"] = (a[x.status || "unknown"] || 0) + 1; return a; }, {})),
      },
      support_operations_30d: { total: (supportCases || []).length, by_type: supportByType, by_status: supportByStatus, by_priority: supportByPriority, interpretation: "Use apenas para identificar gargalos de atendimento; não exponha dados individuais nem conclua causa sem evidência." },
      community_engagement_30d: {
        active_clubs: (clubs || []).length,
        memberships_joined: (clubMemberships || []).length,
        club_posts_created: (clubPosts || []).length,
        clubs: (clubs || []).map((club: any) => ({
          name: club.name,
          new_members: (clubMemberships || []).filter((row: any) => row.club_id === club.id).length,
          posts: (clubPosts || []).filter((row: any) => row.club_id === club.id).length,
        })),
        note: "Indicadores agregados de participação nos Clubs nos últimos 30 dias; não identificam membros nem medem qualidade das conversas.",
      },
      tracked_events: analyticsRows.length,
      event_counts: eventCounts,
      most_visited_pages: Object.entries(pageCounts).sort((a,b) => b[1]-a[1]).slice(0,8).map(([path,views]) => ({path,views})),
      data_limit: "Visitas anônimas são agregadas; os dados são insuficientes para inferir conversão quando eventos de cadastro ou negociação não foram instrumentados."
    };
    const refToUser = new Map<number, string>();
    const leads = eligible.slice(0, 180).map((c: any, i: number) => {
      refToUser.set(i + 1, c.user_id);
      const t: any = travelMap.get(c.user_id);
      const prefs = t?.travel_preferences?.travel || t?.travel_preferences || {};
      const contact: any = contactMap.get(c.user_id) || { marketing_opt_in: false, allowed_channels: [], do_not_contact: false };
      return {
        ref: i + 1,
        stage: c.stage,
        current_score: c.lead_score || 0,
        priority: c.priority || "normal",
        contact_status: c.contact_status || "not_contacted",
        marketing_allowed: contact.marketing_opt_in === true && contact.do_not_contact !== true,
        do_not_contact: contact.do_not_contact === true,
        allowed_channels: Array.isArray(contact.allowed_channels) ? contact.allowed_channels : [],
        travel_preferences: {
          climate_preference: prefs.climate_preference || null,
          dream_destination: prefs.dream_destination || null,
          interests: Array.isArray(prefs.interests) ? prefs.interests.slice(0, 8) : [],
          frequency: prefs.frequency || null,
          companions: prefs.companions || null,
          stay_style: prefs.stay_style || null,
          preferred_season: prefs.preferred_season || null,
          budget_hint: prefs.budget_hint || null,
        },
        has_open_followup: pendingUsers.has(c.user_id),
        platform_relationship: {
          listings: listingMap.get(c.user_id) || { total: 0, statuses: {}, types: {} },
          rentals: rentalMap.get(c.user_id) || { total: 0, statuses: {}, types: {} },
          exchanges: exchangeMap.get(c.user_id) || { total: 0, statuses: {}, types: {} },
          ownerships: ownershipMap.get(c.user_id) || { total: 0, statuses: {}, types: {} },
          host_properties: hostPropertyMap.get(c.user_id) || { total: 0, statuses: {}, types: {} },
        },
        recent_site_activity: userActivity.get(c.user_id) || { events: 0, last_seen: null, event_types: {} },
        days_since_last_contact: c.last_contact_at ? Math.max(0, Math.floor((Date.now() - new Date(c.last_contact_at).getTime()) / 86400000)) : null,
      };
    });
    const prompt = `Você é Luma, diretora de relacionamento e inteligência de crescimento do SwapStay. Analise os dados de preferência de viagem e estágio de relacionamento abaixo. Não invente fatos, não use dados sensíveis, não pressione pessoas e não recomende contato promocional sem consentimento. Se marketing_allowed=false, não escreva mensagem para envio; sugira somente uma tarefa interna. Se do_not_contact=true, não crie ação de contato. Gere recomendações práticas e respeitosas. Analise também o funil agregado de visitantes consentidos e os indicadores de chamados em support_operations_30d para identificar gargalos de atendimento e oportunidades de melhoria. Analise também community_engagement_30d para identificar Clubs que precisam de conteúdo, boas-vindas ou perguntas mais relevantes; use apenas números agregados, não proponha spam nem mensagens promocionais sem consentimento. Não use visitantes anônimos para contato individual.
Retorne SOMENTE JSON válido com este formato:
{"lead_actions":[{"ref":1,"score":0,"priority":"low|normal|high|urgent","next_best_action":"...","followup_delay_days":3,"message_draft":"...","reason":"..."}],"growth_insights":[{"type":"conversion|audience|retention|product|content","title":"...","finding":"...","recommendation":"...","metrics":{},"confidence":0}]}
Score 0-100 deve refletir apenas sinais fornecidos, não características pessoais. Use atividade recente no site como sinal de interesse contextual, nunca como prova de intenção de compra. Se dados insuficientes, mantenha score baixo e diga isso. Para mensagens, escreva rascunho curto, humano, útil e contextual, sem falsa urgência. Não prometa disponibilidade, preço ou resultado. Não gere ação de contato para registro com has_open_followup=true. Produza no máximo 1 ação por lead e até 5 insights com métricas agregadas. Os insights de crescimento devem citar números observados, diferenciar fato de hipótese, indicar amostra e confiança; não invente taxas de conversão nem previsões quando faltarem eventos instrumentados. Se não houver leads, ainda assim gere insights da plataforma.
INSTRUÇÃO_DE_RELACIONAMENTO: use também os sinais reais de anúncios, reservas, trocas, titularidades e propriedades vinculadas a cada perfil. Não presuma intenção de compra apenas por atividade; considere histórico de uso para oferecer ajuda contextual, sem expor detalhes privados de outros membros.\nDADOS_DA_PLATAFORMA: ${JSON.stringify(platformSnapshot)}
DADOS_DOS_VIAJANTES: ${JSON.stringify(leads)}`;
    const model = "gemini-3.5-flash-lite";
    const aiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.35 } }),
    });
    if (!aiRes.ok) throw new Error("Luma AI provider is temporarily unavailable.");
    const aiJson = await aiRes.json();
    const raw = aiJson?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("") || "";
    const result = parseModelJson(raw);
    const now = Date.now();
    const actions = Array.isArray(result.lead_actions) ? result.lead_actions : [];
    let tasksCreated = 0;
    for (const a of actions) {
      const uid = refToUser.get(Number(a.ref));
      if (!uid || pendingUsers.has(uid)) continue;
      const leadData = leads.find((x: any) => x.ref === Number(a.ref));
      if (!leadData || leadData.do_not_contact === true) continue;
      const score = Math.max(0, Math.min(100, Math.round(Number(a.score) || 0)));
      const priority = ["low","normal","high","urgent"].includes(a.priority) ? a.priority : "normal";
      const delay = Math.max(1, Math.min(30, Math.round(Number(a.followup_delay_days) || 3)));
      await db.from("luma_crm_records").update({ lead_score: score, priority, next_best_action: String(a.next_best_action || "").slice(0,500), follow_up_at: new Date(now + delay * 86400000).toISOString(), updated_at: new Date().toISOString() }).eq("user_id", uid);
      const ins = await db.from("luma_followup_tasks").insert({
        user_id: uid, task_type: "personalized_follow_up",
        title: String(a.next_best_action || "Revisar relacionamento com viajante").slice(0,160),
        recommended_message: leadData.marketing_allowed ? String(a.message_draft || "").slice(0,2000) : "",
        channel: leadData.marketing_allowed ? (leadData.allowed_channels[0] || null) : null,
        due_at: new Date(now + delay * 86400000).toISOString(),
        priority, reason: String(a.reason || "Recomendação da Luma com base nas preferências registradas.").slice(0,800),
        status: "pending", requires_human_approval: leadData.marketing_allowed === true, created_by: "luma_ai",
      });
      if (!ins.error) { tasksCreated++; pendingUsers.add(uid); }
    }
    const insights = Array.isArray(result.growth_insights) ? result.growth_insights.slice(0,5) : [];
    let insightsCreated = 0;
    for (const it of insights) {
      const ins = await db.from("luma_growth_insights").insert({
        insight_type: String(it.type || "growth").slice(0,60),
        title: String(it.title || "Insight da Luma").slice(0,180),
        finding: String(it.finding || "").slice(0,3000),
        recommendation: String(it.recommendation || "").slice(0,3000),
        supporting_metrics: it.metrics && typeof it.metrics === "object" ? it.metrics : {},
        confidence: Math.max(0, Math.min(100, Number(it.confidence) || 0)),
      });
      if (!ins.error) insightsCreated++;
    }
    await db.from("luma_crm_activities").insert({ user_id: authData.user.id, activity_type: "ai_crm_analysis", direction: "internal", subject: "Análise de carteira executada pela Luma", body: `Perfis analisados: ${leads.length}. Tarefas sugeridas: ${tasksCreated}. Insights: ${insightsCreated}. Mensagens externas aguardam aprovação humana; tarefas internas sem contato são criadas automaticamente.`, created_by: "luma_ai" });
    return json({ ok: true, analyzed: leads.length, tasks_created: tasksCreated, insights_created: insightsCreated, message: "Análise concluída. Mensagens ficaram como rascunhos e exigem aprovação humana." });
  } catch (e) {
    console.error("luma-crm-assistant:", e);
    return json({ error: e instanceof Error ? e.message : "Unexpected error" }, 500);
  }
});