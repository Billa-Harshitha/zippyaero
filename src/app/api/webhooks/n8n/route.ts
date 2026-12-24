import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyWebhookSignature } from "@/lib/integrations/n8n";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const InboundEventSchema = z.object({
  eventType: z.string().trim().regex(/^[a-z0-9][a-z0-9._:-]{1,99}$/i),
  idempotencyKey: z.string().trim().regex(/^[a-zA-Z0-9._:-]{1,160}$/).optional(),
}).passthrough();

async function readLimitedText(request: Request, maxBytes: number): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunks: string[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return chunks.join("");
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  const secret = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "Inbound webhook secret not configured" },
      { status: 503 }
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 1_048_576) {
    return NextResponse.json({ error: "Webhook payload exceeds the 1 MB limit." }, { status: 413 });
  }

  let rawBody: string;
  try {
    const limitedBody = await readLimitedText(request, 1_048_576);
    if (limitedBody === null) {
      return NextResponse.json({ error: "Webhook payload exceeds the 1 MB limit." }, { status: 413 });
    }
    rawBody = limitedBody;
  } catch {
    return NextResponse.json({ error: "Webhook body is not valid UTF-8." }, { status: 400 });
  }
  const signature = request.headers.get("x-zippyaero-signature") ?? "";
  if (!verifyWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let rawEvent: unknown;
  try {
    rawEvent = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Webhook body must be valid JSON." }, { status: 400 });
  }
  const parsed = InboundEventSchema.safeParse(rawEvent);
  if (!parsed.success) {
    return NextResponse.json({ error: "Webhook eventType is required." }, { status: 400 });
  }

  const idempotencyCandidate =
    request.headers.get("x-idempotency-key")?.trim() || parsed.data.idempotencyKey;
  const idempotencyResult = z.string().regex(/^[a-zA-Z0-9._:-]{1,160}$/).safeParse(idempotencyCandidate);
  if (!idempotencyResult.success) {
    return NextResponse.json({ error: "A valid webhook idempotency key is required." }, { status: 400 });
  }
  const idempotencyKey = idempotencyResult.data;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Webhook event storage is not configured." }, { status: 503 });
  }

  const { error } = await admin.from("webhook_events").insert({
    direction: "inbound",
    provider: "n8n",
    event_type: parsed.data.eventType,
    idempotency_key: idempotencyKey,
    payload_json: parsed.data,
    status: "pending",
  });

  if (error?.code === "23505") {
    return NextResponse.json({ ok: true, duplicate: true, status: "already_recorded" });
  }
  if (error) {
    return NextResponse.json({ error: "Could not record webhook event." }, { status: 500 });
  }

  // Receipt is durable, but no business workflow is executed by this endpoint yet.
  return NextResponse.json({ ok: true, status: "recorded_pending_processing" }, { status: 202 });
}
