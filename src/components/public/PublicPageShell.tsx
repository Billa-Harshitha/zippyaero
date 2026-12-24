import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function PublicPageHero({
  eyebrow,
  title,
  description,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
  variant = "cinematic",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  variant?: "cinematic" | "catalog" | "technical" | "editorial" | "product" | "document";
}) {
  const technical = variant === "technical";
  return (
    <section className="ivory-page relative overflow-hidden border-b border-[#171713]/12">
      {technical && (
        <div className="absolute right-[8%] top-10 h-72 w-72 rounded-full border border-[#171713]/15 lg:h-[420px] lg:w-[420px]" />
      )}
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-[1.55fr_0.45fr] lg:items-end">
          <div>
            <p className="mb-7 font-mono-tech text-[10px] uppercase tracking-[0.24em] text-[#8F7042]">
              {eyebrow}
            </p>
            <h1 className="max-w-5xl font-heading text-[clamp(3rem,6.2vw,6.25rem)] leading-[0.9] tracking-[-0.075em]">
              {title}
            </h1>
          </div>
          <div className="lg:pb-2">
            <p className="max-w-md text-base leading-7 text-[#69675f]">{description}</p>
            {(primaryHref || secondaryHref) && (
              <div className="mt-7 flex flex-wrap gap-3">
                {primaryHref && primaryLabel && (
                  <Link href={primaryHref} className="orange-button inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold">
                    {primaryLabel}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )}
                {secondaryHref && secondaryLabel && (
                  <Link href={secondaryHref} className="orange-button-outline inline-flex items-center rounded-full px-5 py-3 text-sm font-semibold">
                    {secondaryLabel}
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function PublicCtaBand({
  title,
  description,
  href = "/contact",
  label = "Request a quote",
}: {
  title: string;
  description: string;
  href?: string;
  label?: string;
}) {
  return (
    <section className="za-public-cta-band bg-[#2A1721] text-[#F8F2E8]">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_auto] lg:items-end lg:px-8 lg:py-20">
        <div>
          <p className="za-public-cta-kicker font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#C8A46A]">
            Next move
          </p>
          <h2 className="mt-4 max-w-4xl font-heading text-4xl leading-[0.95] tracking-[-0.055em] sm:text-6xl">
            {title}
          </h2>
        </div>
        <div className="max-w-md">
          <p className="text-sm leading-6 text-[#d1cdbc]">{description}</p>
          <Link href={href} className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#C8A46A] px-5 py-3 text-sm font-semibold text-[#2A1721]">
            {label}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
