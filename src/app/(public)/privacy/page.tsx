import React from "react";
import { PublicPageHero } from "@/components/public/PublicPageShell";

export const metadata = {
  title: "Privacy Policy",
  description: "How Zippyaero collects, secures, and retains project enquiry and portal data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="public-content">
      <PublicPageHero
        variant="document"
        eyebrow="Privacy and compliance"
        title={<>Privacy Policy</>}
        description="How Zippyaero collects, secures, retains, and isolates project enquiry and portal data."
        secondaryHref="/contact"
        secondaryLabel="Ask a privacy question"
      />
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">

      <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[#A1AAB8]">
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">1. Data We Collect</h2>
          <p>
            When you submit an enquiry or register for the Customer Portal, we collect your name,
            email address, optional phone/business details, project descriptions, and explicit
            consent timestamps. We do not collect card numbers, bank credentials, or payment
            instrument details on this platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">2. Purpose &amp; Access Isolation</h2>
          <p>
            Information is used strictly to evaluate enquiries, deliver contracted digital projects,
            and manage support tickets. Customer workspaces are isolated using database Row Level
            Security (RLS), and project files are stored in private buckets without public URLs.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">3. AI &amp; Automation Guardrails</h2>
          <p>
            Private client files and sensitive business records are never used to train public AI
            models. Optional enquiry triage assistants process only the text you submit in the
            assistant prompt.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">4. Retention &amp; Rights</h2>
          <p>
            Unconverted enquiries are retained up to 24 months unless you request earlier erasure.
            Authenticated users may update profile information or withdraw marketing consent from
            their portal settings.
          </p>
        </section>
      </div>
      </div>
    </div>
  );
}
