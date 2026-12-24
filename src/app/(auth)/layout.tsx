import React from "react";
import Link from "next/link";
import { ZippyLogo } from "@/components/brand/ZippyLogo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ShieldCheck, ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production" && !isSupabaseConfigured()) {
    return (
      <div className="min-h-screen bg-[#f3efe6] px-4 py-8 sm:px-6 lg:flex lg:items-center lg:justify-center">
        <main className="mx-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-[#171713]/15 bg-[#faf7ef] shadow-[0_24px_80px_rgba(23,23,19,0.10)]">
          <div className="bg-[#4A1025] p-6 text-[#F8F2E8] sm:p-10">
            <Link href="/" aria-label="Zippyaero home"><ZippyLogo inverse size={38} /></Link>
            <p className="mt-10 font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#C8A46A]">Private workspace</p>
            <h1 className="mt-3 font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">A secure workspace,<br />not a public demo.</h1>
          </div>
          <section className="p-6 sm:p-10">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#6F1D3B]" aria-hidden="true" />
              <div>
                <h2 className="font-heading text-xl font-semibold text-[#1B1718]">Account access is currently unavailable.</h2>
                <p className="mt-3 text-sm leading-7 text-[#70666A]">Live sign-in, account creation and password recovery are not enabled on this deployment. Do not enter your personal email or password. You can explore sample workflows without creating an account.</p>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link href="/demos" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#4A1025] px-5 py-2.5 text-sm font-semibold text-[#F8F2E8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F7042]">Explore public demos <ArrowUpRight size={16} aria-hidden="true" /></Link>
              <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#6F1D3B] underline">Back to website</Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="auth-shell min-h-screen bg-[#f3efe6] px-4 py-8 sm:px-6 lg:flex lg:items-center lg:justify-center lg:py-12">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden border border-[#171713]/15 bg-[#faf7ef] shadow-[0_30px_100px_rgba(23,23,19,0.10)] lg:grid-cols-[0.85fr_1.15fr]">
        <aside className="relative hidden min-h-[680px] overflow-hidden border-r border-[#171713]/15 bg-[#171713] p-10 text-[#f3efe6] lg:flex lg:flex-col lg:justify-between">
          <div className="absolute right-[-70px] top-20 h-72 w-72 rounded-full border border-[#f3efe6]/20" />
          <div className="absolute bottom-20 left-10 h-28 w-28 rotate-12 bg-[#ff5a1f]" />
          <Link href="/" className="relative z-10">
            <ZippyLogo size={38} />
          </Link>
          <div className="relative z-10 max-w-sm">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#43E8F5]">
              Private Zippyaero workspace
            </p>
            <p className="mt-4 font-editorial text-5xl leading-[0.95] text-[#EAF1FF]">
              Your digital work, in one considered place.
            </p>
            <p className="mt-5 text-sm leading-6 text-[#A1AAB8]">
              Secure project milestones, files, CRM workflows and support conversations.
            </p>
          </div>
          <Link href="/" className="relative z-10 text-xs text-[#A1AAB8] hover:text-[#43E8F5]">
            ← Return to Zippyaero
          </Link>
        </aside>
        <main className="flex min-h-[620px] flex-col justify-center p-5 sm:p-8 lg:p-10">
          <div className="mb-6 lg:hidden">
            <Link href="/">
              <ZippyLogo size={38} />
            </Link>
          </div>
          <div className="mx-auto w-full max-w-md">{children}</div>
          <p className="mt-6 text-center text-xs text-[#A1AAB8] lg:hidden">
            <Link href="/" className="hover:text-[#43E8F5]">
              ← Return to Zippyaero Public Website
            </Link>
          </p>
        </main>
      </div>
    </div>
  );
}
