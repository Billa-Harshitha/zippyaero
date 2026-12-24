import React from "react";
import Link from "next/link";
import { Bot, ShieldAlert, Workflow, CheckCircle2 } from "lucide-react";
import { EnquiryAssistantWidget } from "@/components/ai/EnquiryAssistantWidget";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const metadata = {
  title: "AI & Automation",
  description:
    "Modular AI enquiry assistants, lead qualification, and n8n workflow automation with human approval gates.",
};

export default function AiAutomationPage() {
  return (
    <div className="public-content">
      <PublicPageHero
        variant="technical"
        eyebrow="AI and workflow engineering"
        title={<>Practical automation with human control built in.</>}
        description="We design modular AI assistants and webhook-driven n8n workflows that reduce manual triage without surrendering security or administrative control."
        primaryHref="/contact?service=AI%20Chatbots%2C%20Agents%20%26%20Automation"
        primaryLabel="Plan an automation"
        secondaryHref="/help"
        secondaryLabel="Read platform help"
      />
      <div className="mx-auto max-w-7xl space-y-14 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <Bot className="h-6 w-6 text-[#6F1D3B]" />
          <h2 className="font-heading text-xl font-semibold text-[#EAF1FF]">
            Enquiry &amp; Support Assistants
          </h2>
          <p className="text-sm text-[#A1AAB8]">
            Capture structured scope requirements, recommend relevant service tiers, and prepare
            support tickets without exposing server API keys.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <Workflow className="h-6 w-6 text-[#C8A46A]" />
          <h2 className="font-heading text-xl font-semibold text-[#EAF1FF]">
            n8n Webhook Pipelines
          </h2>
          <p className="text-sm text-[#A1AAB8]">
            HMAC-signed, idempotent outbound events trigger lead notifications, follow-up
            reminders, and milestone updates reliably.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <ShieldAlert className="h-6 w-6 text-[#6F1D3B]" />
          <h2 className="font-heading text-xl font-semibold text-[#EAF1FF]">
            Zero Privileged AI Bypass
          </h2>
          <p className="text-sm text-[#A1AAB8]">
            AI models cannot grant roles, alter permissions, or execute destructive admin actions
            without explicit human review.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7">
          <EnquiryAssistantWidget />
        </div>
        <div className="glass-panel rounded-2xl p-6 space-y-4 lg:col-span-5">
          <h3 className="font-heading text-xl font-bold text-[#EAF1FF]">
            Automation Readiness Principles
          </h3>
          <ul className="space-y-2.5 text-sm text-[#A1AAB8]">
            {[
              "AI APIs stay disabled until explicit credentials are supplied.",
              "Deterministic fallback handles public guidance at $0 token cost.",
              "All n8n workflows validate payloads and enforce idempotency keys.",
              "Email providers are only wired after explicit account authorization.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C8A46A] mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/contact?service=AI%20Chatbots%2C%20Agents%20%26%20Automation"
            className="inline-flex rounded-full bg-[#4A1025] px-5 py-2.5 text-sm font-semibold text-[#F7F3EA]"
          >
            Request Automation Consultation
          </Link>
        </div>
      </div>
      </div>
      <PublicCtaBand
        title="Map a safe automation opportunity before adding another tool."
        description="Start with the workflow, review the approval points, and add AI only where it creates measurable clarity or speed."
        href="/contact?service=AI%20Chatbots%2C%20Agents%20%26%20Automation"
        label="Request automation consultation"
      />
    </div>
  );
}
