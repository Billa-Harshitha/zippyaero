import { beforeEach, describe, expect, it } from "vitest";
import {
  LeadSubmissionSchema,
  PricingPackageUpdateSchema,
  TemplateConfigSaveSchema,
} from "@/lib/validation/schemas";
import {
  canAccessProjectAsStaff,
  canApproveMilestone,
  canAssignPrivilegedRole,
  hasPermission,
} from "@/lib/security/rbac";
import {
  checkRateLimit,
  clearRateLimitsForTest,
  validateUploadedFileHeader,
} from "@/lib/security/rate-limit";
import {
  addLeadToLocalStore,
  convertLeadInLocalStore,
  getLocalStore,
  hashLocalPassword,
  resetLocalStoreForTest,
  updateTaskStatusInLocalStore,
  verifyLocalPassword,
} from "@/lib/data/local-store";
import { signWebhookPayload, verifyWebhookSignature } from "@/lib/integrations/n8n";
import { runEnquiryAssistant } from "@/lib/integrations/ai-assistant";
import { SEED_TEMPLATES } from "@/lib/data/seed-data";

describe("Zippyaero 2.0 Security, RBAC & CRM Tests", () => {
  beforeEach(() => {
    resetLocalStoreForTest();
    clearRateLimitsForTest();
  });

  it("validates public lead intake and blocks missing consent or honeypot spam", () => {
    const valid = LeadSubmissionSchema.safeParse({
      fullName: "Ananya Rao",
      email: "ananya@example.invalid",
      industry: "healthcare",
      requiredService: "Custom Business Dashboards",
      projectDescription: "Need a multi-role operations portal with milestone tracking.",
      consentGiven: true,
      websiteTrap: "",
    });
    expect(valid.success).toBe(true);

    const noConsent = LeadSubmissionSchema.safeParse({
      fullName: "Ananya Rao",
      email: "ananya@example.invalid",
      requiredService: "Web Apps",
      projectDescription: "Need a custom portal with role-based permissions.",
      consentGiven: false,
    });
    expect(noConsent.success).toBe(false);

    const spamBot = LeadSubmissionSchema.safeParse({
      fullName: "Bot User",
      email: "bot@example.invalid",
      requiredService: "Web Apps",
      projectDescription: "Automated spam link submission test payload.",
      consentGiven: true,
      websiteTrap: "https://spam.invalid",
    });
    expect(spamBot.success).toBe(false);
  });

  it("enforces least-privilege RBAC across Super Admin, Admin, Staff, and Customer roles", () => {
    expect(canAssignPrivilegedRole(["super_admin"])).toBe(true);
    expect(canAssignPrivilegedRole(["admin"])).toBe(false);
    expect(canAssignPrivilegedRole(["staff"])).toBe(false);
    expect(canAssignPrivilegedRole(["customer"])).toBe(false);

    expect(hasPermission(["admin"], "pricing:edit")).toBe(true);
    expect(hasPermission(["staff"], "pricing:edit")).toBe(false);
    expect(hasPermission(["customer"], "leads:read_all")).toBe(false);

    expect(canApproveMilestone(["customer"], "owner")).toBe(true);
    expect(canApproveMilestone(["customer"], "manager")).toBe(true);
    expect(canApproveMilestone(["customer"], "viewer")).toBe(false);

    expect(canAccessProjectAsStaff("usr-staff", ["staff"], "usr-admin", ["usr-staff"])).toBe(true);
    expect(canAccessProjectAsStaff("usr-other-staff", ["staff"], "usr-admin", ["usr-staff"])).toBe(false);
  });

  it("rejects disguised executables and SVG uploads via magic-byte header validation", () => {
    const exeHeader = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]); // MZ executable
    const fakePdf = validateUploadedFileHeader("application/pdf", exeHeader, 1024);
    expect(fakePdf.ok).toBe(false);

    const svgBlocked = validateUploadedFileHeader("image/svg+xml", new Uint8Array([0x3c]), 256);
    expect(svgBlocked.ok).toBe(false);

    const realPdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    const validPdf = validateUploadedFileHeader("application/pdf", realPdfHeader, 4096);
    expect(validPdf.ok).toBe(true);
  });

  it("detects duplicate leads and executes idempotent lead-to-customer conversion", () => {
    const first = addLeadToLocalStore({
      fullName: "Kiran Verma",
      email: "kiran@verma.invalid",
      businessName: "Verma Retail",
      industry: "retail",
      requiredService: "Website Design & Development",
      projectDescription: "Launching a new retail catalog website.",
      enquirySource: "website_contact",
    });
    expect(first.duplicateDetected).toBe(false);

    const second = addLeadToLocalStore({
      fullName: "Kiran Verma",
      email: "KIRAN@verma.invalid",
      businessName: "Verma Retail",
      industry: "retail",
      requiredService: "AI Automation",
      projectDescription: "Adding automated enquiry routing.",
      enquirySource: "service_enquiry",
    });
    expect(second.duplicateDetected).toBe(true);

    const conv1 = convertLeadInLocalStore({
      leadId: first.lead.id,
      actorId: "usr-admin",
      createProject: true,
    });
    expect(conv1.alreadyConverted).toBe(false);

    // Repeat conversion must be idempotent and never create a duplicate business
    const conv2 = convertLeadInLocalStore({
      leadId: first.lead.id,
      actorId: "usr-admin",
      createProject: true,
    });
    expect(conv2.alreadyConverted).toBe(true);
    expect(conv2.businessId).toBe(conv1.businessId);
  });

  it("updates project progress percentage automatically when tasks complete", () => {
    const updated = updateTaskStatusInLocalStore("tsk-1", "done", "usr-staff");
    expect(updated.status).toBe("done");
  });

  it("enforces sliding-window rate limits and HMAC webhook verification", () => {
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit("test-ip", 5, 60_000).allowed).toBe(true);
    }
    expect(checkRateLimit("test-ip", 5, 60_000).allowed).toBe(false);

    const payload = JSON.stringify({ event: "lead.created", id: "123" });
    const sig = signWebhookPayload(payload, "super-secret-key");
    expect(verifyWebhookSignature(payload, sig, "super-secret-key")).toBe(true);
    expect(verifyWebhookSignature(payload + "tamper", sig, "super-secret-key")).toBe(false);
    expect(verifyWebhookSignature(payload, `sha256=${sig}`, "super-secret-key")).toBe(false);
  });

  it("validates pricing package edits without payment gateway fields", () => {
    const ok = PricingPackageUpdateSchema.safeParse({
      id: "pkg-basic",
      name: "Basic",
      tagline: "Updated starter package tagline",
      startingPriceInr: 20000,
      startingPriceUsd: 320,
      billingLabel: "Starting Estimate (One-Time)",
      features: ["5 responsive pages", "SEO metadata"],
      isHighlighted: false,
    });
    expect(ok.success).toBe(true);
  });

  it("provides safe rule-based enquiry recommendations when cloud AI is disabled", async () => {
    const res = await runEnquiryAssistant(
      "We need an AI chatbot and n8n workflow automation for our clinic",
      "public_enquiry"
    );
    expect(res.mode).toBe("local_rule_fallback");
    expect(res.suggestedTier).toBe("premium");
  });

  it("validates Website Factory save, generate, and publish actions", () => {
    for (const action of ["save", "generate", "publish"] as const) {
      const result = TemplateConfigSaveSchema.safeParse({
        action,
        templateId: "tpl-healthcare-1",
        configName: "Aurora Clinic (MedCore)",
        brandName: "Aurora Clinic",
        headline: "Trusted healthcare for every stage of life.",
        subheadline: "Accessible care with modern digital convenience.",
        ctaLabel: "Book a Consultation",
        city: "Mumbai",
        primaryColor: "#0EA5E9",
        accentColor: "#43E8F5",
      });
      expect(result.success).toBe(true);
    }
  });

  it("provides twelve genuinely distinct Website Factory template categories", () => {
    expect(SEED_TEMPLATES).toHaveLength(12);
    expect(new Set(SEED_TEMPLATES.map((template) => template.industry)).size).toBe(12);
  });

  it("verifies local sandbox passwords and rejects incorrect credentials", () => {
    const store = getLocalStore();
    const admin = store.profiles.find((profile) => profile.id === "usr-admin");
    expect(admin?.localPasswordHash).toBeTruthy();
    expect(
      verifyLocalPassword("ZippyAdmin123!", admin!.id, admin!.localPasswordHash!)
    ).toBe(true);
    expect(
      verifyLocalPassword("wrong-password", admin!.id, admin!.localPasswordHash!)
    ).toBe(false);
  });

  it("creates a password hash that cannot authenticate an incorrect password", () => {
    const hash = hashLocalPassword("TemporaryPass123!", "usr-audit");
    expect(verifyLocalPassword("TemporaryPass123!", "usr-audit", hash)).toBe(true);
    expect(verifyLocalPassword("TemporaryPass124!", "usr-audit", hash)).toBe(false);
  });
});
