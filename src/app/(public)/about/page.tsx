import React from "react";
import Link from "next/link";
import { ShieldCheck, Cpu, Layers } from "lucide-react";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const metadata = {
  title: "About",
  description:
    "Engineering principles, security focus, and product architecture behind Zippyaero 2.0.",
};

export default function AboutPage() {
  return (
    <div className="public-content">
      <PublicPageHero
        variant="editorial"
        eyebrow="About Zippyaero"
        title={<>Engineering digital systems built to outlast trends.</>}
        description="Zippyaero is an AI-assisted digital solutions agency serving Indian and international businesses through custom engineering, PostgreSQL security, reusable foundations, and practical automation."
        primaryHref="/contact"
        primaryLabel="Start a conversation"
        secondaryHref="/work"
        secondaryLabel="View blueprints"
      />
      <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">

      <div className="grid gap-6 md:grid-cols-3">
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <ShieldCheck className="h-6 w-6 text-[#6F1D3B]" />
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">Security by Design</h2>
          <p className="text-sm text-[#A1AAB8]">
            Least-privilege role boundaries, private file storage, server-side validation, and
            audit logging are built into every project foundation.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <Layers className="h-6 w-6 text-[#C8A46A]" />
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">Modular Scalability</h2>
          <p className="text-sm text-[#A1AAB8]">
            Shared design tokens and database schemas allow smooth evolution from marketing
            launch to full customer portals without rewrites.
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <Cpu className="h-6 w-6 text-[#6F1D3B]" />
          <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">Honest Delivery</h2>
          <p className="text-sm text-[#A1AAB8]">
            Transparent milestone tracking, clearly labelled demonstration builds, and zero
            inflated claims or deceptive patterns.
          </p>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-[#EAF1FF]">
            Want to discuss your project requirements?
          </h2>
          <p className="text-sm text-[#A1AAB8] mt-1">
            Share your scope via our enquiry form and receive a structured technical response.
          </p>
        </div>
        <Link
          href="/contact"
          className="rounded-full bg-[#4A1025] px-5 py-3 text-sm font-semibold text-[#F7F3EA] shrink-0"
        >
          Contact Zippyaero
        </Link>
      </div>
      </div>
      <PublicCtaBand
        title="Ready to discuss a system, not just a website?"
        description="Share the outcome you need, the workflows involved, and your constraints. We will help define the cleanest practical next step."
      />
    </div>
  );
}
