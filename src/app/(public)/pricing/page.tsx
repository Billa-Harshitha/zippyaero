import React from "react";
import Link from "next/link";
import { Check, Info } from "lucide-react";
import { getPublicPricingPackages } from "@/lib/data/repository";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pricing",
  description:
    "Starting package estimates for websites, web applications, dashboards, templates, and AI automation.",
};

export default async function PricingPage() {
  const packages = await getPublicPricingPackages();

  return (
    <div className="public-content">
      <PublicPageHero
        variant="catalog"
        eyebrow={packages.length ? "USD package estimates" : "Scope-specific pricing"}
        title={<>Clear starting points, tailored to your scope.</>}
        description={packages.length ? "Explore Basic, Standard, Premium, and Custom scopes. Final pricing follows a focused technical and commercial discovery process." : "No public package estimates are currently available. Pricing is determined by the scope and commercial discovery process."}
        primaryHref="/contact"
        primaryLabel="Request a quote"
        secondaryHref="/services"
        secondaryLabel="Compare services"
      />
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">

      <div className="border border-[#C8A46A]/60 bg-[#FBF8F1] flex items-start gap-3 rounded-none p-4 text-sm text-[#1B1718]">
        <Info className="h-5 w-5 shrink-0 text-[#6F1D3B] mt-0.5" />
        <p className="text-xs sm:text-sm text-[#A1AAB8]">
          <strong className="text-[#EAF1FF]">No Online Payments Collected:</strong> This platform
          does not process cards, UPI, or online checkout. Use &ldquo;Contact for Quote&rdquo; to
          discuss requirements; all commercial terms are handled independently outside the platform.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {packages.length === 0 && <div className="glass-panel rounded-2xl p-7 md:col-span-2 lg:col-span-4"><h2 className="font-heading text-2xl font-semibold">Custom quote only</h2><p className="mt-3 text-sm">No approved public prices are available in this view. A quote is subject to scope and commercial review.</p></div>}
        {packages.map((pkg) => (
          <div
            key={pkg.id}
            className={`glass-panel rounded-2xl p-6 flex flex-col justify-between ${
              pkg.isHighlighted ? "aero-glow-border" : ""
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-2xl font-bold text-[#EAF1FF]">{pkg.name}</h2>
                {pkg.isHighlighted && (
                  <span className="rounded-full border border-[#C8A46A] px-2.5 py-0.5 text-[10px] font-semibold text-[#6F1D3B]">
                    RECOMMENDED
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-[#A1AAB8] leading-relaxed">{pkg.tagline}</p>

              <div className="mt-6 border-y border-white/10 py-4">
                {pkg.startingPriceUsd !== null ? (
                  <div>
                    <div className="font-heading text-3xl font-bold text-[#EAF1FF]">
                      ${pkg.startingPriceUsd.toLocaleString("en-US")}
                    </div>
                    <div className="text-sm text-[#A1AAB8] mt-0.5">
                      USD starting estimate
                    </div>
                  </div>
                ) : (
                  <div className="font-heading text-3xl font-bold text-[#6F1D3B]">
                    Custom Quote
                  </div>
                )}
                <p className="font-mono-tech text-[10px] uppercase text-[#6F1D3B] mt-2">
                  {pkg.billingLabel}
                </p>
              </div>

              <ul className="mt-5 space-y-2.5">
                {pkg.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-xs text-[#EAF1FF]/90">
                    <Check className="h-4 w-4 shrink-0 text-[#C8A46A] mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href={`/contact?package=${encodeURIComponent(pkg.tierCode)}&service=${encodeURIComponent(pkg.name + " Package")}`}
              className={`mt-6 inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                pkg.isHighlighted
                  ? "bg-[#4A1025] text-[#F7F3EA]"
                  : "border border-[#1B1718]/15 bg-[#FBF8F1] text-[#1B1718] hover:border-[#6F1D3B]"
              }`}
            >
              Contact for Quote
            </Link>
          </div>
        ))}
      </div>
      </div>
      <PublicCtaBand
        title="Get a recommendation based on your actual requirements."
        description="The right plan depends on scope, integrations, content, and operational complexity—not a one-size-fits-all upgrade ladder."
      />
    </div>
  );
}
