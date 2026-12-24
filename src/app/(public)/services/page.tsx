import React from "react";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { getPublicServices } from "@/lib/data/repository";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Services",
  description:
    "Website engineering, web apps, custom dashboards, AI automation, reusable industry templates, and maintenance.",
};

export default async function ServicesPage() {
  const services = await getPublicServices();

  return (
    <div className="public-content">
      <PublicPageHero
        variant="catalog"
        eyebrow="Agency capabilities"
        title={<>Digital engineering designed around real operations.</>}
        description="From conversion-focused marketing websites to full-stack portals, custom CRM dashboards, and guardrailed AI workflows—built for security, maintainability, and speed."
        primaryHref="/contact"
        primaryLabel="Discuss your project"
        secondaryHref="/pricing"
        secondaryLabel="View package estimates"
      />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 md:grid-cols-2 lg:px-8 lg:py-20">
        {services.length === 0 && <div className="premium-card rounded-2xl p-7 md:col-span-2"><h2 className="font-heading text-xl font-semibold">Service catalog unavailable</h2><p className="mt-3 text-sm">Explore our fictional workflows while the published catalog is unavailable.</p><Link className="mt-4 inline-flex text-sm font-semibold text-[#6F1D3B] underline" href="/demos">Try industry dashboards</Link></div>}
        {services.map((srv) => (
          <div key={srv.id} className="premium-card flex flex-col justify-between rounded-2xl p-7">
            <div className="space-y-4">
              <span className="font-mono-tech inline-block rounded-full border border-[#C8A46A] px-3 py-1 text-[11px] uppercase text-[#6F1D3B]">
                {srv.category.replace("_", " ")}
              </span>
              <h2 className="font-heading text-2xl font-bold text-[#EAF1FF]">{srv.name}</h2>
              <p className="text-sm font-medium text-[#6F1D3B]">{srv.tagline}</p>
              <p className="text-sm text-[#A1AAB8] leading-relaxed">{srv.description}</p>
              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#EAF1FF] mb-2">
                  Key Deliverables
                </p>
                <ul className="space-y-2">
                  {srv.deliverables.map((d) => (
                    <li key={d} className="flex items-start gap-2 text-sm text-[#A1AAB8]">
                      <Check className="h-4 w-4 shrink-0 text-[#C8A46A] mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5">
              <span className="text-xs text-[#A1AAB8]">Best for: {srv.idealFor}</span>
              <Link
                href={`/contact?service=${encodeURIComponent(srv.name)}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6F1D3B] hover:underline shrink-0 ml-4"
              >
                Request Quote
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        ))}
      </div>
      <PublicCtaBand
        title="Turn the right scope into a focused delivery plan."
        description="Share your goals and constraints. We will map a practical architecture, milestone plan, and quote before any commitment."
      />
    </div>
  );
}
