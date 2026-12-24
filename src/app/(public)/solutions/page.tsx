import React from "react";
import { IndustrySwitcher } from "@/components/public/IndustrySwitcher";
import { INDUSTRY_SOLUTIONS } from "@/lib/data/seed-data";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";
import { ProblemSolver } from "@/components/public/ProblemSolver";

export const metadata = {
  title: "Industry Solutions",
  description:
    `Digital websites, dashboards, and templates tailored for ${INDUSTRY_SOLUTIONS.length} SMB verticals.`,
};

export default function SolutionsPage() {
  return (
    <div className="public-content">
      <PublicPageHero
        variant="editorial"
        eyebrow="Industry specialization"
        title={<>Purpose-built foundations for distinctive businesses.</>}
        description={`Explore ${INDUSTRY_SOLUTIONS.length} industry blueprints that pair reusable architecture with the workflows, language, and conversion points your customers expect.`}
        primaryHref="/contact"
        primaryLabel="Find my solution"
        secondaryHref="/demos"
        secondaryLabel="Try industry dashboards"
      />
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <section className="space-y-8">
          <div>
            <p className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[#8F7042]">Problem-to-solution</p>
            <h2 className="mt-3 max-w-3xl font-heading text-5xl leading-[0.9] tracking-[-0.06em] sm:text-6xl">
              Find the friction.
            </h2>
          </div>
          <ProblemSolver />
        </section>
        <IndustrySwitcher />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pt-4">
        {INDUSTRY_SOLUTIONS.map((ind) => (
          <div key={ind.key} className="premium-card rounded-2xl p-5 space-y-2">
            <h2 className="font-heading text-lg font-semibold text-[#EAF1FF]">{ind.name}</h2>
            <p className="text-xs text-[#6F1D3B]">{ind.headline}</p>
            <p className="text-xs text-[#A1AAB8] leading-relaxed">{ind.solutionSummary}</p>
          </div>
        ))}
        </div>
      </div>
      <PublicCtaBand
        title="Need a blueprint for a different industry?"
        description="We can adapt the Zippyaero system to your category while keeping the architecture secure and maintainable."
      />
    </div>
  );
}
