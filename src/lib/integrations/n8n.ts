import crypto from "node:crypto";

export interface WebhookDispatchResult {
  dispatched: boolean;
  configured: boolean;
  idempotencyKey: string;
  status: "pending" | "failed" | "skipped_unconfigured";
  error?: string;
}

export function isN8nConfigured(): boolean {
  return Boolean(
    process.env.N8N_WEBHOOK_URL?.trim() && process.env.N8N_WEBHOOK_SECRET?.trim()
  );
}

export function signWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  signatureHex: string,
  secret: string
): boolean {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signatureHex)) return false;
  const expected = Buffer.from(signWebhookPayload(payload, secret), "hex");
  const provided = Buffer.from(signatureHex, "hex");
  return provided.length === expected.length && crypto.timingSafeEqual(expected, provided);
}

export async function dispatchN8nEvent(
  eventType: string,
  idempotencyKey: string,
  data: Record<string, unknown>
): Promise<WebhookDispatchResult> {
  const url = process.env.N8N_WEBHOOK_URL?.trim();
  if (!url) {
    return {
      dispatched: false,
      configured: false,
      idempotencyKey,
      status: "skipped_unconfigured",
    };
  }
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return {
      dispatched: false,
      configured: false,
      idempotencyKey,
      status: "failed",
      error: "N8N_WEBHOOK_SECRET is required; unsigned webhook delivery is disabled.",
    };
  }

  const body = JSON.stringify({
    eventType,
    idempotencyKey,
    timestamp: new Date().toISOString(),
    data,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Zippyaero-Event": eventType,
    "X-Idempotency-Key": idempotencyKey,
  };

  headers["X-Zippyaero-Signature"] = signWebhookPayload(body, secret);

  try {
    const targetUrl = new URL(url);
    if ((process.env.NODE_ENV === "production" && targetUrl.protocol !== "https:")
      || !["http:", "https:"].includes(targetUrl.protocol) || targetUrl.username || targetUrl.password) {
      return { dispatched: false, configured: true, idempotencyKey, status: "failed", error: "Webhook destination configuration is invalid." };
    }
    const res = await fetch(targetUrl, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });
    if (!res.ok) {
      return {
        dispatched: false,
        configured: true,
        idempotencyKey,
        status: "failed",
        error: `HTTP ${res.status}`,
      };
    }
    return {
      dispatched: true,
      configured: true,
      idempotencyKey,
      // A 2xx confirms receipt by n8n, not completion of the downstream workflow.
      status: "pending",
    };
  } catch {
    return {
      dispatched: false,
      configured: true,
      idempotencyKey,
      status: "failed",
      error: "Webhook network failure",
    };
  }
}
