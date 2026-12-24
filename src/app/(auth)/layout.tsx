import React from "react";
import Link from "next/link";
import { ZippyLogo } from "@/components/brand/ZippyLogo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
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
