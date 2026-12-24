import React from "react";
import Link from "next/link";
import { HELP_ARTICLES, FAQS } from "@/lib/data/seed-data";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const metadata = {
  title: "Help Centre",
  description:
    "Guides for the Zippyaero Customer Portal, project milestones, support tickets, and security.",
};

export default function HelpPage() {
  return (
    <div className="public-content">
      <PublicPageHero
        variant="technical"
        eyebrow="Documentation and support"
        title={<>Answers for every stage of the Zippyaero journey.</>}
        description="Find practical guidance for enquiries, project milestones, secure files, customer portals, and support tickets."
        primaryHref="/portal"
        primaryLabel="Open customer portal"
        secondaryHref="/contact"
        secondaryLabel="Contact support"
      />
      <div className="mx-auto max-w-6xl space-y-12 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">

      <div className="grid gap-6 md:grid-cols-2">
        {HELP_ARTICLES.map((art) => (
          <article key={art.slug} className="glass-panel rounded-2xl p-6 space-y-4">
            <span className="font-mono-tech text-[11px] uppercase text-[#6F1D3B]">
              {art.category}
            </span>
            <h2 className="font-heading text-xl font-bold text-[#EAF1FF]">{art.title}</h2>
            <p className="text-sm text-[#A1AAB8]">{art.summary}</p>
            <ol className="list-decimal pl-5 space-y-1.5 text-xs text-[#EAF1FF]/90">
              {art.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </article>
        ))}
      </div>

      <div className="space-y-4">
        <h2 className="font-heading text-2xl font-bold text-[#EAF1FF]">Common Questions</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {FAQS.map((faq) => (
            <div key={faq.q} className="glass-panel rounded-xl p-5 space-y-2">
              <h3 className="font-heading text-sm font-semibold text-[#EAF1FF]">{faq.q}</h3>
              <p className="text-xs leading-relaxed text-[#A1AAB8]">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="text-center pt-4">
        <Link
          href="/portal"
          className="inline-flex rounded-full border border-[#4A1025] bg-[#4A1025] px-5 py-2.5 text-sm font-semibold text-[#F7F3EA]"
        >
          Open Customer Portal →
        </Link>
      </div>
      </div>
      <PublicCtaBand
        title="Still need help with an active project?"
        description="Open a support ticket from the Customer Portal or send a structured enquiry to the Zippyaero team."
        href="/portal"
        label="Open support area"
      />
    </div>
  );
}
