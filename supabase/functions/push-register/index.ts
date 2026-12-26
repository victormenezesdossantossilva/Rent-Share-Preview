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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);

  const authorization = req.headers.get("Authorization") || "";
  const jwt = authorization.replace(/^Bearer\s+/i, "");
  if (!jwt) return reply({ error: "authentication_required" }, 401);

  const caller = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await caller.auth.getUser(jwt);
  if (authError || !auth.user) return reply({ error: "invalid_session" }, 401);

  const body = await req.json().catch(() => null);
  if (!body || body.provider !== "webpush") {
    return reply({ error: "unsupported_provider" }, 400);
  }

  const permission = body.permission_state || "granted";
  if (permission !== "granted") {
    return reply({ registered: false, permission_state: permission }, 200);
  }

  const sub = body.subscription;
  const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint : "";
  const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh : "";
  const authKey = typeof sub?.keys?.auth === "string" ? sub.keys.auth : "";
  let parsed: URL;
  try { parsed = new URL(endpoint); } catch { return reply({ error: "invalid_endpoint" }, 400); }

  if (parsed.protocol !== "https:" || endpoint.length > 4096 ||
      p256dh.length < 16 || p256dh.length > 512 ||
      authKey.length < 8 || authKey.length > 256) {
    return reply({ error: "invalid_subscription" }, 400);
  }

  const { data, error } = await admin.from("push_subscriptions").upsert({
    user_id: auth.user.id,
    endpoint,
    p256dh,
    auth: authKey,
    user_agent: String(body.user_agent || req.headers.get("user-agent") || "").slice(0, 500),
    updated_at: new Date().toISOString(),
  }, { onConflict: "endpoint" }).select("id").single();

  if (error) {
    console.error("push_register_failed", {
      user_id: auth.user.id,
      code: error.code,
      message: error.message?.slice(0, 180),
    });
    return reply({ error: "registration_failed", code: error.code }, 503);
  }

  return reply({ registered: true, subscription_id: data.id });
});
