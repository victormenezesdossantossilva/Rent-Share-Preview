import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const url = Deno.env.get("SUPABASE_URL")!;
const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin = createClient(url, service, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const allowedPushHosts = new Set([
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "web.push.apple.com",
]);
function isAllowedPushEndpoint(parsed: URL): boolean {
  return parsed.protocol === "https:" &&
    parsed.port === "" &&
    !parsed.username &&
    !parsed.password &&
    allowedPushHosts.has(parsed.hostname.toLowerCase());
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);

  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return reply({ error: "authentication_required" }, 401);
  const caller = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await caller.auth.getUser(jwt);
  if (authError || !auth.user) return reply({ error: "invalid_session" }, 401);

  const body = await req.json().catch(() => null);
  if (!body || body.provider !== "webpush" || body.platform !== "web") {
    return reply({ error: "unsupported_provider_or_platform" }, 400);
  }
  const deviceId = String(body.device_id || "");
  if (!uuid.test(deviceId)) return reply({ error: "invalid_device_id" }, 400);

  const permission = body.permission_state || "unknown";
  if (!["granted", "denied", "default", "unknown"].includes(permission)) {
    return reply({ error: "invalid_permission_state" }, 400);
  }

  if (permission === "granted" && body.reused === true) {
    const { data: prior, error } = await admin.from("push_device_states")
      .select("registration_state,last_error_code")
      .eq("user_id", auth.user.id).eq("device_id", deviceId).maybeSingle();
    if (error) return reply({ error: "device_lookup_failed" }, 503);
    if (prior?.registration_state === "unregistered" && prior.last_error_code === "endpoint_gone") {
      return reply({ error: "endpoint_gone" }, 410);
    }
  }

  const deviceState = {
    user_id: auth.user.id,
    device_id: deviceId,
    provider: "webpush",
    platform: "web",
    permission_state: permission,
    registration_state: permission === "denied" ? "blocked" : "pending",
    last_error_code: null,
    last_seen_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const { error: stateError } = await admin.from("push_device_states")
    .upsert(deviceState, { onConflict: "user_id,device_id" });
  if (stateError) {
    console.error("push_device_state_write_failed", { user_id: auth.user.id, code: stateError.code });
    return reply({ error: "device_state_write_failed" }, 503);
  }

  if (permission !== "granted") {
    return reply({ registered: false, permission_state: permission, registration_state: deviceState.registration_state });
  }

  const sub = body.subscription;
  const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint : "";
  const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh : "";
  const authKey = typeof sub?.keys?.auth === "string" ? sub.keys.auth : "";
  let parsed: URL;
  try { parsed = new URL(endpoint); } catch {
    await admin.from("push_device_states").update({
      registration_state: "failed", last_error_code: "invalid_endpoint", updated_at: new Date().toISOString(),
    }).eq("user_id", auth.user.id).eq("device_id", deviceId);
    return reply({ error: "invalid_endpoint" }, 400);
  }

  if (!isAllowedPushEndpoint(parsed) || endpoint.length > 4096 ||
      p256dh.length < 16 || p256dh.length > 512 ||
      authKey.length < 8 || authKey.length > 256) {
    await admin.from("push_device_states").update({
      registration_state: "failed", last_error_code: "invalid_subscription", updated_at: new Date().toISOString(),
    }).eq("user_id", auth.user.id).eq("device_id", deviceId);
    return reply({ error: "invalid_subscription" }, 400);
  }

  const { data, error } = await admin.from("push_subscriptions").upsert({
    user_id: auth.user.id,
    device_id: deviceId,
    endpoint,
    p256dh,
    auth: authKey,
    user_agent: String(body.user_agent || req.headers.get("user-agent") || "").slice(0, 500),
    updated_at: new Date().toISOString(),
  }, { onConflict: "endpoint" }).select("id").single();

  if (error) {
    await admin.from("push_device_states").update({
      registration_state: "failed", last_error_code: "backend_write_failed", updated_at: new Date().toISOString(),
    }).eq("user_id", auth.user.id).eq("device_id", deviceId);
    console.error("push_register_failed", {
      user_id: auth.user.id,
      code: error.code,
    });
    return reply({ error: "registration_failed", code: error.code }, 503);
  }

  // Replace stale endpoint for this same browser installation only after the new one is saved.
  await admin.from("push_subscriptions").delete()
    .eq("user_id", auth.user.id)
    .eq("device_id", deviceId)
    .neq("endpoint", endpoint);

  const { error: activeError } = await admin.from("push_device_states").update({
    registration_state: "active",
    permission_state: "granted",
    last_error_code: null,
    updated_at: new Date().toISOString(),
  }).eq("user_id", auth.user.id).eq("device_id", deviceId);
  if (activeError) {
    console.error("push_device_state_activate_failed", { user_id: auth.user.id, code: activeError.code });
    return reply({ error: "device_state_update_failed" }, 503);
  }

  // A inscrição do navegador só deve ativar o envio após permissão explícita
  // e assinatura Web Push validada e salva com sucesso.
  const consentAt = new Date().toISOString();
  const { error: preferenceError } = await admin.from("notification_preferences").upsert({
    user_id: auth.user.id,
    push_enabled: true,
    push_consent_at: consentAt,
    updated_at: consentAt,
  }, { onConflict: "user_id" });
  if (preferenceError) {
    console.error("push_preference_enable_failed", {
      user_id: auth.user.id,
      code: preferenceError.code,
    });
    return reply({ error: "push_preference_update_failed" }, 503);
  }

  return reply({ registered: true, subscription_id: data.id, push_enabled: true });
});
