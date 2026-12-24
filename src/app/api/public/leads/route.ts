import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { LeadSubmissionSchema } from "@/lib/validation/schemas";
import { checkRateLimit, hashIpAddress } from "@/lib/security/rate-limit";
import { addLeadToLocalStore } from "@/lib/data/local-store";
import { isSupabaseAdminConfigured } from "@/lib/supabase/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { dispatchN8nEvent } from "@/lib/integrations/n8n";
import { sendTransactionalEmail } from "@/lib/integrations/email";

async function readLimitedText(request: Request): Promise<string | null> {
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
      if (totalBytes > 65536) {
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

async function notifyLeadInbox(data: {
  fullName: string;
  email: string;
  businessName?: string;
  industry: string;
  requiredService: string;
  projectDescription: string;
}) {
  const recipient = process.env.LEADS_NOTIFICATION_EMAIL?.trim();
  if (!recipient) return { sent: false, configured: false };
  const result = await sendTransactionalEmail({
    to: recipient,
    subject: `New Zippyaero enquiry — ${data.industry}`,
    text: [
      "A new project enquiry was submitted on the Zippyaero website.",
      `Name: ${data.fullName}`,
      `Email: ${data.email}`,
      `Business: ${data.businessName || "Not provided"}`,
      `Industry: ${data.industry}`,
      `Requested service: ${data.requiredService}`,
      "",
      "Project brief:",
      data.projectDescription,
    ].join("\n"),
  });
  return { sent: result.sent, configured: result.configured };
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-client";
  const ipHash = hashIpAddress(ip);

  const rl = checkRateLimit(`lead:${ipHash}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many enquiry attempts. Please wait a few minutes before trying again." },
      { status: 429 }
    );
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 65_536) {
    return NextResponse.json({ error: "Enquiry payload exceeds the 64 KB limit." }, { status: 413 });
  }

  let rawBody: unknown;
  try {
    const bodyText = await readLimitedText(request);
    if (bodyText === null) {
      return NextResponse.json({ error: "Enquiry payload exceeds the 64 KB limit." }, { status: 413 });
    }
    rawBody = JSON.parse(bodyText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = LeadSubmissionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Please check the form fields.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;

  // Configure both Cloudflare Turnstile keys or neither. A partial setup must
  // fail closed rather than making the public form unusable or unverified.
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  if (Boolean(turnstileSecret) !== Boolean(turnstileSiteKey)) {
    return NextResponse.json(
      { error: "Anti-spam verification is not configured correctly. Please contact the site administrator." },
      { status: 503 }
    );
  }
  if (turnstileSecret && turnstileSiteKey) {
    if (!data.turnstileToken) {
      return NextResponse.json(
        { error: "Anti-spam verification token is required." },
        { status: 400 }
      );
    }
    try {
      const verifyRes = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            secret: turnstileSecret,
            response: data.turnstileToken,
          }),
          signal: AbortSignal.timeout(5000),
        }
      );
      const verifyJson = (await verifyRes.json()) as { success?: boolean };
      if (!verifyJson.success) {
        return NextResponse.json(
          { error: "Spam verification failed. Please retry." },
          { status: 400 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "Unable to verify anti-spam challenge right now." },
        { status: 503 }
      );
    }
  }

  const idempotencyKey = `lead_${crypto.randomUUID()}`;

  if (isSupabaseAdminConfigured()) {
    const admin = createSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
    }

    const { data: existing } = await admin
      .from("leads")
      .select("id")
      .eq("email_lower", data.email.toLowerCase())
      .neq("status", "lost")
      .limit(1);

    const { data: inserted, error } = await admin
      .from("leads")
      .insert({
        full_name: data.fullName,
        email: data.email,
        phone: data.phone || null,
        business_name: data.businessName || null,
        industry: data.industry,
        required_service: data.requiredService,
        package_interest: data.packageInterest || null,
        project_description: data.projectDescription,
        budget_range: data.budgetRange || null,
        expected_timeline: data.expectedTimeline || null,
        business_size: data.businessSize || null,
        desired_outcome: data.desiredOutcome || null,
        automation_requirements: data.automationRequirements || null,
        industry_requirements: data.industryRequirements || null,
        enquiry_source: data.enquirySource,
        consent_given: true,
        consent_at: new Date().toISOString(),
      })
      .select("id, created_at")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { error: "Could not record your enquiry. Please try again." },
        { status: 500 }
      );
    }

    await Promise.all([
      admin.from("consents").insert({
        lead_id: inserted.id,
        subject_hash: hashIpAddress(data.email.toLowerCase()),
        consent_type: "lead_processing",
        granted: true,
        ip_hash: ipHash,
      }),
      admin.from("lead_activities").insert({
        lead_id: inserted.id,
        activity_type: "created",
        summary: existing?.length
          ? `New enquiry captured (duplicate email flagged against ${existing[0].id})`
          : "New enquiry captured from website",
      }),
    ]);

    const [webhookResult, emailResult] = await Promise.all([
      dispatchN8nEvent("lead.created", idempotencyKey, {
        leadId: inserted.id,
        fullName: data.fullName,
        industry: data.industry,
        requiredService: data.requiredService,
        enquirySource: data.enquirySource,
      }),
      notifyLeadInbox(data),
    ]);

    await admin.from("webhook_events").insert({
      direction: "outbound",
      provider: "n8n",
      event_type: "lead.created",
      idempotency_key: idempotencyKey,
      payload_json: { leadId: inserted.id },
      status: webhookResult.status === "failed" ? "failed" : "pending",
      last_error: webhookResult.error ?? null,
    });

    return NextResponse.json(
      {
        ok: true,
        leadId: inserted.id,
        duplicateDetected: Boolean(existing?.length),
        automationStatus: webhookResult.status,
        emailNotificationStatus: emailResult.sent ? "sent" : emailResult.configured ? "failed" : "not_configured",
      },
      { status: 201 }
    );
  }

  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Enquiry database is not configured in production." },
      { status: 503 }
    );
  }

  const { lead, duplicateDetected } = addLeadToLocalStore({
    fullName: data.fullName,
    email: data.email,
    phone: data.phone,
    businessName: data.businessName,
    industry: data.industry,
    requiredService: data.requiredService,
    packageInterest: data.packageInterest,
    projectDescription: data.projectDescription,
    budgetRange: data.budgetRange,
    expectedTimeline: data.expectedTimeline,
    businessSize: data.businessSize,
    desiredOutcome: data.desiredOutcome,
    automationRequirements: data.automationRequirements,
    industryRequirements: data.industryRequirements,
    enquirySource: data.enquirySource,
  });

  const [webhookResult, emailResult] = await Promise.all([
    dispatchN8nEvent("lead.created", idempotencyKey, {
      leadId: lead.id,
      fullName: lead.fullName,
      requiredService: lead.requiredService,
    }),
    notifyLeadInbox(data),
  ]);

  return NextResponse.json(
    {
      ok: true,
      leadId: lead.id,
      duplicateDetected,
      automationStatus: webhookResult.status,
      emailNotificationStatus: emailResult.sent ? "sent" : emailResult.configured ? "failed" : "not_configured",
      storageMode: "local_dev_sandbox",
    },
    { status: 201 }
  );
}
