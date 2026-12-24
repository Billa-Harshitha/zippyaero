import React from "react";
import Link from "next/link";
import { Bot, ShieldAlert, Workflow, CheckCircle2 } from "lucide-react";
import { EnquiryAssistantWidget } from "@/components/ai/EnquiryAssistantWidget";
import { VoiceAgentStudio } from "@/components/ai/VoiceAgentStudio";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const metadata = {
  title: "AI & Automation",
  description:
    "Explore browser-local chatbot and silent inbound/outbound voice workflow simulations, with consent gates and human approval.",
};

export default function AiAutomationPage() {
  return (
    <div className="public-content">
      <PublicPageHero
        variant="technical"
        eyebrow="AI and workflow engineering"
        title={<>Practical automation with human control built in.</>}
        description="Explore how enquiry triage, simulated voice workflows and reviewed automation could operate. These hands-on demonstrations use safe fictional data, with no live calls or paid provider usage."
        primaryHref="/contact?service=AI%20Chatbots%2C%20Agents%20%26%20Automation"
        primaryLabel="Plan an automation"
        secondaryHref="#chatbot-demo"
        secondaryLabel="Try the local demos"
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
            Signed, idempotent outbound event infrastructure can support reviewed notifications
            and workflow handoffs when configured. Delivery does not mean a workflow has completed.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <ShieldAlert className="h-6 w-6 text-[#6F1D3B]" />
          <h2 className="font-heading text-xl font-semibold text-[#EAF1FF]">
            Zero Privileged AI Bypass
          </h2>
          <p className="text-sm text-[#A1AAB8]">
            This demo cannot change roles, permissions or records. Any production automation would require
            authenticated, authorized server-side actions with explicit review.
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
              "No model or phone provider is used by either local demo.",
              "Deterministic guidance has no model inference or token cost.",
              "The webhook infrastructure supports signed, idempotent events; workflow execution is not connected.",
              "Voice, WhatsApp and email integrations require authorization, consent and a separately approved budget.",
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
      <VoiceAgentStudio />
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
