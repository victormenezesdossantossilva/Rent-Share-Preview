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
const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});


async function receiptDigest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);

  const body = await req.json().catch(() => null);
  // Only a scoped, expiring capability can take this path. Never accept a client-supplied target ID here.
  if (body?.receipt !== undefined || body?.event !== undefined) {
    if (!["delivered", "opened"].includes(body.event) || typeof body.receipt !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(body.receipt)) {
      return reply({ error: "invalid_receipt" }, 400);
    }
    const { error } = await admin.rpc("consume_push_receipt", {
      p_hash: await receiptDigest(body.receipt), p_event: body.event,
    });
    if (error) return reply({ error: "tracking_failed" }, 503);
    // Replays and expired capabilities get the same reply without recording an event.
    return reply({ accepted: true });
  }

  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!jwt) return reply({ error: "authentication_required" }, 401);
  const caller = createClient(url, anon, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: auth, error: authError } = await caller.auth.getUser(jwt);
  if (authError || !auth.user) return reply({ error: "invalid_session" }, 401);


  const id = typeof body?.notification_id === "string" ? body.notification_id : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return reply({ error: "invalid_notification_id" }, 400);
  }

  const { data: notification, error: readError } = await admin
    .from("notifications")
    .select("id,user_id")
    .eq("id", id)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (readError) return reply({ error: "lookup_failed" }, 503);
  if (!notification) return reply({ error: "not_found" }, 404);

  const { data: tracked, error: lookupError } = await admin.from("push_receipts")
    .select("attempt_id,push_delivery_attempts!inner(notification_id,user_id)")
    .eq("push_delivery_attempts.notification_id", id)
    .eq("push_delivery_attempts.user_id", auth.user.id).limit(1);
  if (lookupError) return reply({ error: "lookup_failed" }, 503);
  if (tracked?.length) return reply({ tracked: false });

  const { error } = await admin.from("push_delivery_events").insert({
    notification_id: id,
    user_id: auth.user.id,
    provider: "webpush",
    event_type: "opened",
    metadata: { source: "authenticated_client" },
  });
  if (error) {
    console.error("push_track_failed", { user_id: auth.user.id, code: error.code });
    return reply({ error: "tracking_failed" }, 503);
  }

  const { error: ledgerError } = await admin.from("push_delivery_attempts")
    .update({ status: "opened", opened_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("notification_id", id)
    .eq("user_id", auth.user.id)
    .eq("status", "sent");
  if (ledgerError) {
    console.error("push_open_ledger_update_failed", { user_id: auth.user.id, code: ledgerError.code });
  }
  return reply({ tracked: true });
});
