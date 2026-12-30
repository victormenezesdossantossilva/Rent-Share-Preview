import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-hook-secret",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const APP_URL = "https://rent-share-preview2.pages.dev";
const MAX_DEVICE_ATTEMPTS = 6;
const RETRY_SECONDS = [30, 120, 600, 1800, 7200, 28800];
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

const titles: Record<string, string> = {
  message: "Nova mensagem",
  like: "Curtiram sua publicação",
  comment: "Novo comentário",
  follow: "Novo seguidor",
  rental_request: "Novo pedido de aluguel",
  rental_status: "Atualização do aluguel",
  exchange_request: "Novo pedido de troca",
  exchange_request_sent: "Solicitação de troca enviada",
  exchange_status: "Atualização da troca",
  review: "Você recebeu uma avaliação",
  review_reply: "Responderam sua avaliação",
  verification: "Verificação de perfil",
  verification_status: "Atualização da verificação",
  new_post: "Nova publicação",
  listing_match: "Encontramos uma oferta para você",
  group_invite: "Convite para grupo",
  group_join_request: "Pedido para entrar em grupo",
  group_join_approved: "Entrada no grupo aprovada",
  group_removed: "Atualização de grupo",
};

type Preferences = {
  push_enabled: boolean;
  match_alerts_enabled: boolean;
  max_daily_alerts: number;
  quiet_hours_enabled: boolean;
  quiet_start: string;
  quiet_end: string;
  timezone: string;
};

function ensure<T>(data: T | null, error: any, label: string): T {
  if (error) throw new Error(label + ": " + (error.message || String(error)));
  if (data === null) throw new Error(label + ": resposta vazia");
  return data;
}

async function getConfig() {
  const { data, error } = await admin.from("push_config")
    .select("vapid_public,vapid_private,hook_secret")
    .eq("singleton", true).single();
  if (error) throw error;
  if (!data.vapid_public || !data.vapid_private) {
    const keys = webpush.generateVAPIDKeys();
    const { data: updated, error: updateError } = await admin.from("push_config")
      .update({ vapid_public: keys.publicKey, vapid_private: keys.privateKey, updated_at: new Date().toISOString() })
      .eq("singleton", true).select("vapid_public,vapid_private,hook_secret").single();
    if (updateError) throw updateError;
    return updated;
  }
  return data;
}

function quietSeconds(p: Preferences | null): number {
  if (!p || p.quiet_hours_enabled !== true) return 0;
  const start = String(p.quiet_start || "22:00:00").slice(0, 5);
  const end = String(p.quiet_end || "08:00:00").slice(0, 5);
  if (start === end) return 0;
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: p.timezone || "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
  } catch {
    parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
  }
  const hour = Number(parts.find(x => x.type === "hour")?.value || 0);
  const minute = Number(parts.find(x => x.type === "minute")?.value || 0);
  const now = hour * 60 + minute;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  const s = sh * 60 + sm;
  const e = eh * 60 + em;
  const inside = s < e ? now >= s && now < e : now >= s || now < e;
  if (!inside) return 0;
  let remaining = s < e ? e - now : (now >= s ? 1440 - now + e : e - now);
  return Math.max(60, remaining * 60);
}

function classifyError(err: any): { status: "retry" | "invalid_subscription" | "permanent_failure"; code: string; http: number | null; message: string } {
  const http = Number(err?.statusCode || err?.status || err?.code || 0) || null;
  const raw = String(err?.body || err?.message || err?.name || "push_send_failed");
  const message = raw.slice(0, 450);
  if (http === 404 || http === 410) return { status: "invalid_subscription", code: "endpoint_gone", http, message };
  if (http === 408 || http === 429 || (http !== null && http >= 500) || http === null) {
    return { status: "retry", code: http ? "http_" + http : "transient_error", http, message };
  }
  return { status: "permanent_failure", code: http ? "http_" + http : "permanent_error", http, message };
}

async function recordPushEvent(notificationId,userId,subscriptionId,eventType,metadata={}) {
  try {
    const { error } = await admin.from("push_delivery_events").insert({
      notification_id: notificationId,
      user_id: userId,
      subscription_id: subscriptionId,
      provider: "webpush",
      event_type: eventType,
      metadata,
    });
    if (error) console.error("push_event_audit_failed", { code: error.code, event_type: eventType });
  } catch (error) {
    console.error("push_event_audit_exception", "audit_failed");
  }
}


async function receiptDigest(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
}

async function prepareReceipts(attemptId: string) {
  const issued = { delivered: crypto.randomUUID(), opened: crypto.randomUUID() };
  const { error } = await admin.from("push_receipts").upsert({
    attempt_id: attemptId,
    received_hash: await receiptDigest(issued.delivered),
    opened_hash: await receiptDigest(issued.opened),
    expires_at: new Date(Date.now() + 48 * 3600000).toISOString(),
  }, { onConflict: "attempt_id" });
  if (error) throw new Error("receipt_storage_failed");
  return issued;
}

async function processNotification(notificationId: string, queueMessageId: number | null) {
  const now = new Date().toISOString();
  const { data: notification, error: nError } = await admin.from("notifications")
    .select("id,user_id,type,message,conversation_id,listing_id,post_id,push_sent_at,push_claimed_at,push_skipped_at")
    .eq("id", notificationId).maybeSingle();
  if (nError) throw nError;
  if (!notification) {
    if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
    return { status: "missing" };
  }
  await recordPushEvent(notificationId, notification.user_id, null, "processing");
  if (notification.push_sent_at || notification.push_skipped_at) {
    if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
    return { status: "already_final" };
  }

  const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: claimed, error: claimError } = await admin.from("notifications")
    .update({ push_claimed_at: now })
    .eq("id", notificationId)
    .is("push_sent_at", null)
    .is("push_skipped_at", null)
    .or("push_claimed_at.is.null,push_claimed_at.lt." + staleBefore)
    .select("id").maybeSingle();
  if (claimError) throw claimError;
  if (!claimed) {
    if (queueMessageId !== null) await admin.rpc("push_queue_set_vt", { p_msg_id: queueMessageId, p_vt: 60 });
    return { status: "claim_busy" };
  }

  try {
    // This worker uses a service client. A post can change after the alert was queued.
    if (notification.post_id) {
      const { data: post, error: postError } = await admin.from("posts")
        .select("visibility,author_id").eq("id", notification.post_id).maybeSingle();
      if (postError) throw postError;
      if (!post || (post.visibility !== "public" && post.author_id !== notification.user_id)) {
        const { error } = await admin.from("notifications")
          .update({ push_skipped_at: new Date().toISOString(), push_claimed_at: null })
          .eq("id", notificationId);
        if (error) throw error;
        if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
        return { status: "post_unavailable" };
      }
    }

    const { data: prefs, error: prefError } = await admin.from("notification_preferences")
      .select("push_enabled,match_alerts_enabled,max_daily_alerts,quiet_hours_enabled,quiet_start,quiet_end,timezone")
      .eq("user_id", notification.user_id).maybeSingle();
    if (prefError) throw prefError;
    const preferences = prefs as Preferences | null;

    if (notification.type === "listing_match" && preferences && preferences.match_alerts_enabled !== true) {
      await admin.from("notifications").update({ push_skipped_at: new Date().toISOString(), push_claimed_at: null }).eq("id", notificationId);
      if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
      console.info("push_skip", "match_opt_out");
      return { status: "match_opt_out" };
    }
    if (preferences && preferences.push_enabled !== true) {
      await admin.from("notifications").update({ push_skipped_at: new Date().toISOString(), push_claimed_at: null }).eq("id", notificationId);
      if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
      console.info("push_skip", "push_opt_out");
      return { status: "push_opt_out" };
    }

    const quietDelay = quietSeconds(preferences);
    if (quietDelay > 0) {
      await admin.from("notifications").update({ push_claimed_at: null }).eq("id", notificationId);
      if (queueMessageId !== null) await admin.rpc("push_queue_set_vt", { p_msg_id: queueMessageId, p_vt: quietDelay });
      return { status: "quiet_hours", retry_in_seconds: quietDelay };
    }

    if (preferences) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count, error: countError } = await admin.from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", notification.user_id)
        .not("push_sent_at", "is", null)
        .gte("push_sent_at", since);
      if (countError) throw countError;
      if ((count || 0) >= Number(preferences.max_daily_alerts || 5)) {
        await admin.from("notifications").update({ push_skipped_at: new Date().toISOString(), push_claimed_at: null }).eq("id", notificationId);
        if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
        console.info("push_skip", "daily_limit");
        return { status: "daily_limit" };
      }
    }

    const { data: subs, error: subsError } = await admin.from("push_subscriptions")
      .select("id,endpoint,p256dh,auth,device_id").eq("user_id", notification.user_id);
    if (subsError) throw subsError;
    if (!subs?.length) {
      await admin.from("notifications").update({ push_skipped_at: new Date().toISOString(), push_claimed_at: null }).eq("id", notificationId);
      if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
      console.info("push_skip", "no_subscriptions");
      return { status: "no_subscriptions" };
    }

    const cfg = await getConfig();
    webpush.setVapidDetails("mailto:suporte@swapstay.com", cfg.vapid_public, cfg.vapid_private);
    const message = {
      title: titles[notification.type] || "Atualização do SwapStay",
      body: notification.type === "message"
        ? "Você recebeu uma nova mensagem no SwapStay."
        : (notification.message || "Você tem uma nova atualização."),
      url: notification.conversation_id
        ? APP_URL + "/?openChat=" + notification.conversation_id
        : notification.listing_id
          ? APP_URL + "/?openListing=" + notification.listing_id
          : APP_URL + "/?openNotifications=1",
      notificationId: notification.id,
      schemaVersion: 2,
    };

    let retryNeeded = false;
    let maxAttempt = 1;
    let accepted = 0;

    for (const sub of subs) {
      const { data: existing, error: existingError } = await admin.from("push_delivery_attempts")
        .select("id,status,attempt_count")
        .eq("notification_id", notificationId)
        .eq("subscription_id", sub.id)
        .maybeSingle();
      if (existingError) throw existingError;
      if (existing && ["sent", "invalid_subscription", "permanent_failure", "opened"].includes(existing.status)) {
        if (existing.status === "sent" || existing.status === "opened") accepted++;
        continue;
      }

      const nextAttempt = Number(existing?.attempt_count || 0) + 1;
      maxAttempt = Math.max(maxAttempt, nextAttempt);
      if (nextAttempt > MAX_DEVICE_ATTEMPTS) {
        await admin.from("push_delivery_attempts").update({
          status: "permanent_failure",
          error_code: "retry_exhausted",
          updated_at: new Date().toISOString(),
        }).eq("notification_id", notificationId).eq("subscription_id", sub.id);
        continue;
      }

      const attemptRow = {
        notification_id: notificationId,
        user_id: notification.user_id,
        subscription_id: sub.id,
        provider: "webpush",
        status: "sending",
        attempt_count: nextAttempt,
        last_attempt_at: new Date().toISOString(),
        next_attempt_at: new Date().toISOString(),
        error_code: null,
        error_message: null,
        updated_at: new Date().toISOString(),
      };
      const { data: attempt, error: upsertError } = await admin.from("push_delivery_attempts")
        .upsert(attemptRow, { onConflict: "notification_id,subscription_id" }).select("id").single();
      if (upsertError) throw upsertError;

      let parsedEndpoint: URL | null = null;
      try { parsedEndpoint = new URL(sub.endpoint); } catch { /* invalid stored endpoint */ }
      if (!parsedEndpoint || !isAllowedPushEndpoint(parsedEndpoint)) {
        const { error: removalError } = await admin.from("push_subscriptions").delete().eq("id", sub.id).eq("user_id", notification.user_id);
        if (removalError) throw removalError;
        await admin.from("push_delivery_attempts").update({
          status: "invalid_subscription",
          error_code: "untrusted_push_endpoint",
          error_message: "Push endpoint host is not allowlisted.",
          updated_at: new Date().toISOString(),
        }).eq("id", attempt.id);
        if (sub.device_id) {
          await admin.from("push_device_states").update({
            registration_state: "unregistered",
            last_error_code: "untrusted_push_endpoint",
            updated_at: new Date().toISOString(),
          }).eq("user_id", notification.user_id).eq("device_id", sub.device_id);
        }
        await recordPushEvent(notificationId, notification.user_id, null, "invalid_token", { code: "untrusted_push_endpoint" });
        continue;
      }

      // Accounting must never prevent a user-visible push.
      const receipts = await prepareReceipts(attempt.id).catch(() => {
        console.error("receipt_storage_failed");
        return undefined;
      });
      try {
        const response: any = await webpush.sendNotification({
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        }, JSON.stringify({ ...message, receipts }), { TTL: 60 * 60 * 24 });
        const responseStatus = Number(response?.statusCode || response?.status || 201);
        if (responseStatus >= 400) throw { statusCode: responseStatus };
        await admin.from("push_delivery_attempts").update({
          status: "sent",
          response_status: responseStatus,
          sent_at: new Date().toISOString(),
          error_code: null,
          error_message: null,
          updated_at: new Date().toISOString(),
        }).eq("id", attempt.id);
        await recordPushEvent(notificationId, notification.user_id, sub.id, "provider_accepted", { http_status: responseStatus });
        accepted++;
      } catch (err: any) {
        const classified = classifyError(err);
        const safeMessage = classified.code;
        if (classified.status === "invalid_subscription") {
          const { error: removalError } = await admin.from("push_subscriptions").delete().eq("id", sub.id).eq("user_id", notification.user_id);
          if (removalError) throw removalError;
          if (sub.device_id) {
            await admin.from("push_device_states").update({
              registration_state: "unregistered",
              last_error_code: classified.code,
              updated_at: new Date().toISOString(),
            }).eq("user_id", notification.user_id).eq("device_id", sub.device_id);
          }
          await recordPushEvent(notificationId, notification.user_id, null, "invalid_token", { code: classified.code, http_status: classified.http });
        }
        const finalStatus = classified.status === "retry" && nextAttempt >= MAX_DEVICE_ATTEMPTS
          ? "permanent_failure"
          : classified.status;
        await admin.from("push_delivery_attempts").update({
          status: finalStatus,
          response_status: classified.http,
          error_code: finalStatus === "permanent_failure" && classified.status === "retry"
            ? "retry_exhausted"
            : classified.code,
          error_message: safeMessage.slice(0, 450),
          updated_at: new Date().toISOString(),
        }).eq("id", attempt.id);
        if (finalStatus === "retry") retryNeeded = true;
      }
    }

    const { data: attempts, error: attemptsError } = await admin.from("push_delivery_attempts")
      .select("status,attempt_count")
      .eq("notification_id", notificationId);
    if (attemptsError) throw attemptsError;
    const pendingRetry = (attempts || []).some((x: any) => x.status === "retry" || x.status === "sending");
    if (pendingRetry || retryNeeded) {
      const maxSeen = Math.max(1, ...(attempts || []).map((x: any) => Number(x.attempt_count || 1)));
      const delay = RETRY_SECONDS[Math.min(maxSeen - 1, RETRY_SECONDS.length - 1)];
      await admin.from("notifications").update({ push_claimed_at: null }).eq("id", notificationId);
      if (queueMessageId !== null) await admin.rpc("push_queue_set_vt", { p_msg_id: queueMessageId, p_vt: delay });
      await recordPushEvent(notificationId, notification.user_id, null, "retry_scheduled", { retry_in_seconds: delay });
      return { status: "retry_scheduled", retry_in_seconds: delay, accepted };
    }

    const sentCount = (attempts || []).filter((x: any) => x.status === "sent" || x.status === "opened").length;
    await admin.from("notifications").update({
      push_sent_at: sentCount > 0 ? new Date().toISOString() : null,
      push_skipped_at: sentCount > 0 ? null : new Date().toISOString(),
      push_claimed_at: null,
    }).eq("id", notificationId);
    if (queueMessageId !== null) await admin.rpc("push_queue_delete", { p_msg_id: queueMessageId });
    if (!sentCount) console.info("push_skip", "no_valid_devices");
    return { status: sentCount > 0 ? "provider_accepted" : "no_valid_devices", accepted: sentCount };
  } catch (err) {
    await admin.from("notifications").update({ push_claimed_at: null }).eq("id", notificationId);
    throw err;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = new URL(req.url);
    if (req.method === "GET" && url.searchParams.get("action") === "public-key") {
      const cfg = await getConfig();
      return json({ publicKey: cfg.vapid_public });
    }
    if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

    const suppliedSecret = req.headers.get("x-hook-secret") || "";
    const { data: hookConfig, error: hookError } = await admin.from("push_config")
      .select("hook_secret").eq("singleton", true).single();
    if (hookError || !hookConfig?.hook_secret || suppliedSecret !== hookConfig.hook_secret) {
      return json({ error: "Não autorizado." }, 401);
    }

    const payload = await req.json().catch(() => ({}));
    if (payload?.action !== "process-queue") {
      return json({ error: "Ação inválida. O processamento agora é feito pela fila durável." }, 400);
    }

    const batchSize = Math.max(1, Math.min(Number(payload.batch_size || 5), 10));
    const { data: messages, error: readError } = await admin.rpc("push_queue_read", {
      p_vt: 180,
      p_qty: batchSize,
    });
    if (readError) throw readError;

    const results: any[] = [];
    for (const item of (messages || [])) {
      const id = Number(item.msg_id);
      const notificationId = item.message?.notification_id;
      if (!notificationId) {
        await admin.rpc("push_queue_archive", { p_msg_id: id });
        results.push({ msg_id: id, status: "invalid_message_archived" });
        continue;
      }
      try {
        const result = await processNotification(String(notificationId), id);
        results.push({ msg_id: id, ...result });
      } catch (err: any) {
        const safeError = "push_processing_failed";
        if (Number(item.read_ct || 1) >= 8) {
          await admin.from("push_delivery_attempts").update({
            status: "permanent_failure",
            error_code: "worker_retry_exhausted",
            error_message: safeError,
            updated_at: new Date().toISOString(),
          }).eq("notification_id", String(notificationId)).in("status", ["retry", "sending"]);
          await admin.from("notifications").update({
            push_claimed_at: null,
            push_skipped_at: new Date().toISOString(),
          }).eq("id", String(notificationId));
          const { error: dlqError } = await admin.rpc("push_queue_dead_letter", {
            p_msg_id: id,
            p_payload: { notification_id: String(notificationId), reason: "worker_retry_exhausted", error: safeError },
          });
          if (dlqError) throw dlqError;
          console.error("push_queue_dead_letter", { msg_id: id, notification_id: String(notificationId), error: safeError });
          results.push({ msg_id: id, status: "dead_lettered" });
        } else {
          const delay = RETRY_SECONDS[Math.min(Number(item.read_ct || 1) - 1, RETRY_SECONDS.length - 1)];
          const { error: retryError } = await admin.rpc("push_queue_set_vt", { p_msg_id: id, p_vt: delay });
          if (retryError) throw retryError;
          console.error("push_queue_item_failed", {
            msg_id: id,
            notification_id: String(notificationId),
            error: safeError,
          });
          results.push({ msg_id: id, status: "worker_error_retry_scheduled", retry_in_seconds: delay });
        }
      }
    }
    return json({ processed: results.length, results });
  } catch (err: any) {
    console.error("push-dispatch", "worker_failed");
    return json({ error: "Falha ao processar fila de notificações." }, 500);
  }
});
