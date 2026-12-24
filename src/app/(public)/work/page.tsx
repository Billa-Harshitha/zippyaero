import React from "react";
import { getPublicPortfolio } from "@/lib/data/repository";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Portfolio & Case Studies",
  description:
    "Architecture blueprints and clearly labelled demonstration builds created by Zippyaero.",
};

export default async function WorkPage() {
  const projects = await getPublicPortfolio();

  return (
    <div className="public-content bg-[#f5f0e6]">
      <PublicPageHero
        variant="editorial"
        eyebrow="Architecture and delivery"
        title={<>Transparent blueprints. No invented results.</>}
        description="Explore clearly labelled demonstration builds that illustrate Zippyaero engineering standards. Real client case studies are published only with written approval."
        primaryHref="/contact"
        primaryLabel="Request a similar build"
        secondaryHref="/demos"
        secondaryLabel="Try industry dashboards"
      />
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
      <div className="space-y-16">
        {projects.length === 0 && <div className="premium-card rounded-2xl p-7"><h2 className="font-heading text-xl font-semibold">No published portfolio examples</h2><p className="mt-3 text-sm">The interactive fictional industry dashboards remain available.</p></div>}
        {projects.map((p, index) => (
          <article key={p.id} className="border-t border-[#1B1718] pt-5">
            <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
              <div>
                <p className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[#6F1D3B]">{p.industry}</p>
                <p className="mt-3 font-mono-tech text-[9px] text-[#70666A]">0{index + 1} / {p.isDemonstration ? "Safe demonstration" : "Approved real work"}</p>
              </div>
              <div>
                <h2 className="max-w-3xl font-heading text-3xl leading-[0.95] tracking-[-0.05em] sm:text-5xl">{p.title.replace(" (Demonstration Build)", "")}</h2>
                <div className="mt-7 overflow-hidden border border-[#1B1718]/15 bg-[#FBF8F1]">
                  {p.industry === "Healthcare" ? (
                    <div className="grid min-h-[360px] sm:grid-cols-[180px_1fr]">
                      <aside className="bg-[#4A1025] p-5 text-[#F7F3EA]">
                        <p className="font-heading text-lg">Aurora Care</p>
                        <div className="mt-8 space-y-3 text-xs text-[#DCCFD1]"><p>Overview</p><p>Appointments</p><p>Patient files</p><p>Support</p></div>
                      </aside>
                      <div className="p-5 sm:p-8">
                        <div className="flex justify-between border-b border-[#1B1718]/10 pb-4"><p className="font-heading font-semibold">Patient Enquiries</p><p className="rounded-full bg-[#C8A46A]/25 px-3 py-1 text-xs">8 open</p></div>
                        <div className="mt-5 grid gap-3 sm:grid-cols-3">{["Intake", "Verified", "Follow-up"].map((label,i)=><div key={label} className="border border-[#1B1718]/10 p-4"><p className="text-[10px] text-[#70666A]">{label}</p><p className="mt-3 font-heading text-2xl">{[24,18,6][i]}</p></div>)}</div>
                        <div className="mt-5 h-28 border border-[#1B1718]/10 p-4"><div className="h-2 w-32 bg-[#4A1025]" /><div className="mt-6 h-2 w-full bg-[#E8E1D4]" /></div>
                      </div>
                    </div>
                  ) : p.industry === "Fashion & Clothing" ? (
                    <div className="grid min-h-[360px] sm:grid-cols-[1fr_220px]">
                      <div className="p-6"><p className="font-mono-tech text-[9px] text-[#6F1D3B]">NEW COLLECTION / 2026</p><p className="mt-12 max-w-sm font-editorial text-5xl leading-[0.9]">Made for<br/>the occasion.</p><button className="mt-8 rounded-full bg-[#1B1718] px-4 py-2 text-xs text-white">Explore collection</button></div>
                      <div className="relative overflow-hidden bg-[#C8A46A]/40"><div className="absolute left-[18%] top-[12%] h-[76%] w-[64%] rotate-6 rounded-t-full bg-[#4A1025]/20" /><div className="absolute bottom-0 right-8 h-[82%] w-16 rotate-[18deg] bg-[#4A1025]" /></div>
                    </div>
                  ) : (
                    <div className="grid min-h-[360px] bg-[#2A1721] p-5 text-[#F7F3EA] sm:grid-cols-[1fr_260px]">
                      <div><p className="font-mono-tech text-[9px] text-[#C8A46A]">Nexus Operations</p><p className="mt-8 font-heading text-3xl">Enquiry pipeline</p><div className="mt-8 grid grid-cols-3 gap-2">{["New","Qualified","Follow-up"].map((label,i)=><div key={label} className="border border-white/10 p-3"><p className="text-[9px] text-[#CFC5C8]">{label}</p><p className="mt-4 font-heading text-xl">{[18,11,7][i]}</p></div>)}</div></div>
                      <div className="mt-5 border border-white/10 p-4 sm:mt-0"><p className="text-xs">Latest event</p><div className="mt-4 h-2 w-4/5 bg-[#C8A46A]" /><div className="mt-3 h-2 w-3/5 bg-[#F7F3EA]/20" /></div>
                    </div>
                  )}
                </div>
                <p className="mt-5 max-w-3xl text-sm leading-7 text-[#70666A]">{p.summary}</p>
                <div className="mt-6 flex flex-wrap gap-2">{p.techStack.map(t=><span key={t} className="rounded-full border border-[#1B1718]/15 px-3 py-1 font-mono-tech text-[9px]">{t}</span>)}</div>
                <div className="mt-8 grid gap-5 border-t border-[#1B1718]/15 pt-5 md:grid-cols-3">
                  <div><p className="font-mono-tech text-[9px] uppercase text-[#6F1D3B]">Problem</p><p className="mt-2 text-xs leading-6 text-[#70666A]">{p.problemMd}</p></div>
                  <div><p className="font-mono-tech text-[9px] uppercase text-[#6F1D3B]">Architecture</p><p className="mt-2 text-xs leading-6 text-[#70666A]">{p.architectureMd}</p></div>
                  <div><p className="font-mono-tech text-[9px] uppercase text-[#6F1D3B]">Reference outcome</p><p className="mt-2 text-xs leading-6 text-[#70666A]">{p.outcomeMd}</p></div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      </div>
      <PublicCtaBand
        title="Bring your own architecture challenge."
        description="Tell us what a strong result should look like, and we will recommend a focused technical approach without fabricated claims."
      />
    </div>
  );
}
