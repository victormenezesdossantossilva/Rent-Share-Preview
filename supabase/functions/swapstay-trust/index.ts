import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const DIDIT_API_KEY = Deno.env.get("DIDIT_API_KEY") || "";
const DIDIT_WORKFLOW_ID = Deno.env.get("DIDIT_WORKFLOW_ID") || "";
const DIDIT_WEBHOOK_SECRET = Deno.env.get("DIDIT_WEBHOOK_SECRET") || "";
const APP_URL = Deno.env.get("SWAPSTAY_APP_URL") || "https://rent-share-preview2.pages.dev";
const ALLOWED_ORIGINS = (Deno.env.get("SWAPSTAY_ALLOWED_ORIGINS") || APP_URL)
  .split(",").map((v) => v.trim()).filter(Boolean);
const CONSENT_VERSION = "swapstay-trust-v1";

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers },
  });

function corsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function sortKeys(value: any): any {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.keys(value).sort().reduce((out: Record<string, unknown>, key) => {
      out[key] = sortKeys(value[key]);
      return out;
    }, {});
  }
  return value;
}

function shortenFloats(value: any): any {
  if (Array.isArray(value)) return value.map(shortenFloats);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shortenFloats(v)]));
  }
  return typeof value === "number" && Number.isInteger(value) ? value : value;
}

function hex(bytes: Uint8Array) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function verifyDiditSignature(raw: string, signature: string | null, timestamp: string | null) {
  if (!DIDIT_WEBHOOK_SECRET || !signature || !timestamp || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > 300) return false;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return false; }
  const canonical = JSON.stringify(sortKeys(shortenFloats(parsed)));
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(DIDIT_WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(canonical)));
  const expected = hex(digest);
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.toLowerCase().charCodeAt(i);
  return diff === 0;
}

async function handleWebhook(req: Request) {
  const raw = await req.text();
  const ok = await verifyDiditSignature(
    raw, req.headers.get("X-Signature-V2"), req.headers.get("X-Timestamp"),
  );
  if (!ok) return json({ error: "invalid_signature" }, 401);

  let payload: any;
  try { payload = JSON.parse(raw); } catch { return json({ error: "invalid_event" }, 400); }
  const eventId = String(payload.event_id || "").trim();
  const sessionId = String(payload.session_id || "").trim();
  const providerStatus = String(payload.status || "").trim();
  if (!eventId || !sessionId || !providerStatus) return json({ error: "invalid_event" }, 400);

  const { data, error } = await admin.rpc("process_trust_webhook_event", {
    p_event_id: eventId,
    p_provider_session_id: sessionId,
    p_provider_status: providerStatus,
  });
  if (error) return json({ error: "webhook_processing_failed" }, 500);
  if (data?.unmatched) return json({ error: "session_not_ready" }, 503);
  if (data?.duplicate) return json({ received: true, duplicate: true });
  if (data?.ignored) return json({ received: true, ignored: true });
  return json({ received: true });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  const cors = corsHeaders(origin);
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return json({ error: "origin_not_allowed" }, 403);
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, cors);

  const path = new URL(req.url).pathname;
  if (path.endsWith("/webhook")) {
    if (!DIDIT_WEBHOOK_SECRET) return json({ error: "webhook_not_configured" }, 503);
    return await handleWebhook(req);
  }

  if (origin && !ALLOWED_ORIGINS.includes(origin)) return json({ error: "origin_not_allowed" }, 403, cors);
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json({ error: "authentication_required" }, 401, cors);

  const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "invalid_session" }, 401, cors);
  const userId = authData.user.id;

  let body: any;
  try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400, cors); }
  const action = String(body.action || "start");

  if (action === "status") {
    const { data, error } = await admin.from("verification_requests")
      .select("id,status,verification_method,provider_name,created_at,completed_at,notes")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (error) return json({ error: "status_unavailable" }, 500, cors);
    return json({ verification: data || null }, 200, cors);
  }

  if (action !== "start") return json({ error: "unsupported_action" }, 400, cors);

  const { data: cpfRegistered, error: cpfCheckError } = await userClient.rpc("has_registered_cpf");
  if (cpfCheckError || cpfRegistered !== true) {
    return json({ error: "cpf_registration_required" }, 403, cors);
  }

  if (body.identityConsent !== true || body.biometricConsent !== true ||
      body.consentVersion !== CONSENT_VERSION) {
    return json({ error: "explicit_consent_required" }, 400, cors);
  }
  if (!DIDIT_API_KEY || !DIDIT_WORKFLOW_ID || !DIDIT_WEBHOOK_SECRET) {
    return json({ error: "provider_not_configured", message: "A integração ainda precisa das credenciais e do fluxo KYC do provedor." }, 503, cors);
  }

  const { data: existing, error: existingError } = await admin.from("verification_requests")
    .select("id,status").eq("user_id", userId).eq("status", "pending")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (existingError) return json({ error: "request_check_failed" }, 500, cors);
  if (existing) return json({ error: "verification_already_pending" }, 409, cors);

  const { data: rateAllowed, error: rateLimitError } = await userClient.rpc("check_api_rate_limit", {
    p_user_id: userId,
    p_action: "trust_verification_start",
    p_limit: 3,
    p_window_seconds: 86400,
  });
  if (rateLimitError || rateAllowed !== true) {
    return json({ error: "verification_rate_limited" }, 429, cors);
  }

  const now = new Date().toISOString();
  const { data: requestRow, error: insertError } = await admin.from("verification_requests")
    .insert({
      user_id: userId,
      status: "pending",
      verification_method: "document_face_liveness",
      consent_version: CONSENT_VERSION,
      identity_consent_at: now,
      biometric_consent_at: now,
      provider_name: "Didit",
      updated_at: now,
    }).select("id").single();
  if (insertError?.code === "23505") {
    return json({ error: "verification_already_pending" }, 409, cors);
  }
  if (insertError || !requestRow) return json({ error: "request_create_failed" }, 500, cors);

  let providerResponse: Response;
  try {
    providerResponse = await fetch("https://verification.didit.me/v3/session/", {
      method: "POST",
      headers: { "x-api-key": DIDIT_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        workflow_id: DIDIT_WORKFLOW_ID,
        vendor_data: userId,
        callback: APP_URL + "/?trust=return",
        callback_method: "both",
        language: "pt",
        metadata: { swapstay_request_id: requestRow.id, consent_version: CONSENT_VERSION },
      }),
    });
  } catch {
    await admin.from("verification_requests").update({
      status: "rejected",
      notes: "Não foi possível conectar ao provedor de verificação. Você pode tentar novamente.",
      completed_at: now,
      updated_at: new Date().toISOString(),
    }).eq("id", requestRow.id).eq("status", "pending");
    return json({ error: "provider_unreachable" }, 502, cors);
  }

  const providerData = await providerResponse.json().catch(() => ({}));
  if (!providerResponse.ok || !providerData.session_id || !providerData.url) {
    await admin.from("verification_requests").update({
      status: "rejected",
      notes: "Não foi possível iniciar a sessão no provedor de verificação. Você pode tentar novamente.",
      completed_at: now,
      updated_at: new Date().toISOString(),
    }).eq("id", requestRow.id).eq("status", "pending");
    return json({ error: "provider_session_failed", provider_status: providerResponse.status }, 502, cors);
  }
  const { error: privateInsertError } = await admin.schema("app_private")
    .from("trust_verification_sessions").insert({
      request_id: requestRow.id,
      provider_name: "Didit",
      provider_session_id: providerData.session_id,
      provider_status: providerData.status || "Not Started",
    });
  if (privateInsertError) {
    await admin.from("verification_requests").update({
      status: "rejected",
      notes: "Não foi possível registrar a sessão do provedor. Você pode tentar novamente.",
      completed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("id", requestRow.id).eq("status", "pending");
    return json({ error: "session_store_failed" }, 500, cors);
  }
  return json({ verificationUrl: providerData.url, status: "pending" }, 200, cors);
});
