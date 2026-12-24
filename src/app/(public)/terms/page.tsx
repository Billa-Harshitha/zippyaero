import React from "react";
import { PublicPageHero } from "@/components/public/PublicPageShell";

export const metadata = {
  title: "Terms and Conditions",
  description: "Terms governing use of the Zippyaero website, portal, and service enquiries.",
};

export default function TermsPage() {
  return (
    <div className="public-content">
      <PublicPageHero
        variant="document"
        eyebrow="Terms and compliance"
        title={<>Terms &amp; Conditions</>}
        description="Terms governing Zippyaero website use, project enquiries, account responsibilities, and demonstration portfolio content."
        secondaryHref="/contact"
        secondaryLabel="Ask about a term"
      />
      <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">

      <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[#A1AAB8]">
        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">1. Platform Scope</h2>
          <p>
            Zippyaero 2.0 provides service information, package estimates, project enquiry intake,
            and an authenticated client/team collaboration portal. Submitting an enquiry does not
            create a binding contract until a separate Statement of Work is mutually agreed.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">2. Pricing Estimates &amp; Offline Commercials</h2>
          <p>
            Displayed Basic, Standard, Premium, and Custom package figures represent non-binding
            starting estimates subject to final technical discovery. No online payment processing,
            checkout, or automated billing occurs through this platform.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">3. Account Responsibilities</h2>
          <p>
            Users must safeguard their login credentials and upload only authorized project assets
            free of malware or third-party intellectual property infringement. Accounts violating
            platform security rules may be suspended by an authorized Administrator.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">4. Demonstration Builds</h2>
          <p>
            Portfolio items marked &ldquo;Demonstration Build&rdquo; illustrate engineering
            capabilities and do not represent past third-party client engagements.
          </p>
        </section>
      </div>
      </div>
    </div>
  );
}
