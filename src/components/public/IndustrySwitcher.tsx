"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { INDUSTRY_SOLUTIONS } from "@/lib/data/seed-data";

export function IndustrySwitcher() {
  const [selectedKey, setSelectedKey] = useState(INDUSTRY_SOLUTIONS[0].key);
  const current =
    INDUSTRY_SOLUTIONS.find((i) => i.key === selectedKey) ?? INDUSTRY_SOLUTIONS[0];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="flex flex-wrap gap-2 lg:col-span-5 lg:flex-col lg:gap-1.5">
        {INDUSTRY_SOLUTIONS.map((item) => {
          const active = item.key === current.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedKey(item.key)}
              className={`rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-all ${
                active
                  ? "border border-[#6F1D3B] bg-[#4A1025] text-[#F7F3EA]"
                  : "border border-white/5 bg-[#0B1220]/40 text-[#A1AAB8] hover:border-white/15 hover:text-[#EAF1FF]"
              }`}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      <div className="border border-[#1B1718]/15 bg-[#FBF8F1] p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between">
        <div className="space-y-4">
          <span className="font-mono-tech inline-block rounded-full border border-[#C8A46A] px-3 py-1 text-xs uppercase tracking-wider text-[#6F1D3B]">
            {current.name} Blueprint
          </span>
          <h3 className="font-heading text-2xl font-bold text-[#EAF1FF]">
            {current.headline}
          </h3>
          <div className="rounded-xl border border-white/10 bg-[#070910]/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A1AAB8]">
              Common Industry Bottleneck
            </p>
            <p className="mt-1 text-sm text-[#EAF1FF]">{current.painPoint}</p>
          </div>
          <p className="text-sm leading-relaxed text-[#A1AAB8]">{current.solutionSummary}</p>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6F1D3B] mb-2">
              Included Architecture Modules
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {current.recommendedFeatures.map((feat) => (
                <li key={feat} className="flex items-center gap-2 text-sm text-[#EAF1FF]">
                  <Check className="h-4 w-4 shrink-0 text-[#C8A46A]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-5">
          <Link
            href={`/contact?industry=${current.key}&service=${encodeURIComponent("Industry Website Factory")}`}
            className="inline-flex items-center gap-2 rounded-full bg-[#4A1025] px-5 py-2.5 text-sm font-semibold text-[#F7F3EA]"
          >
            Request {current.name} Quote
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-2.5 text-sm font-medium text-[#EAF1FF] hover:bg-white/5"
          >
            Preview Template Engine
          </Link>
        </div>
      </div>
    </div>
  );
}
