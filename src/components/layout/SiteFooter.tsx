import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ZippyLogo } from "@/components/brand/ZippyLogo";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#C8A46A]/15 bg-[#2A1721] text-[#F8F2E8]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-end gap-8 border-b border-white/20 pb-12 lg:grid-cols-[1.4fr_0.6fr]">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#C8A46A]">
              Have a project in mind?
            </p>
            <h2 className="mt-4 max-w-4xl font-heading text-[clamp(2.7rem,7vw,6.5rem)] leading-[0.88] tracking-[-0.07em]">
              Let&apos;s make it
              <br />
              <span className="font-editorial italic text-[#C8A46A]">unmissable.</span>
            </h2>
          </div>
          <Link
            href="/contact"
            className="mb-2 inline-flex h-28 w-28 items-center justify-center rounded-full bg-[#C8A46A] text-center text-sm font-semibold text-[#2A1721] transition-transform hover:rotate-3 hover:scale-105 sm:h-36 sm:w-36"
          >
            <span>
              Start a project
              <ArrowUpRight className="mx-auto mt-2 h-5 w-5" />
            </span>
          </Link>
        </div>

        <div className="grid gap-10 pt-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-5">
            <ZippyLogo inverse />
            <p className="max-w-xs text-sm leading-6 text-[#d1cdbc]">
              Independent digital engineering for websites, portals, customer systems and thoughtful automation.
            </p>
          </div>
          <div>
            <h3 className="font-heading text-sm font-semibold">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d1cdbc]">
              <li><Link href="/services" className="hover:text-[#C8A46A]">Services</Link></li>
              <li><Link href="/solutions" className="hover:text-[#C8A46A]">Industries</Link></li>
              <li><Link href="/demos" className="hover:text-[#C8A46A]">Interactive demos</Link></li>
              <li><Link href="/ai-automation" className="hover:text-[#C8A46A]">AI & Automation</Link></li>
              <li><Link href="/products" className="hover:text-[#C8A46A]">Website Factory</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-heading text-sm font-semibold">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d1cdbc]">
              <li><Link href="/work" className="hover:text-[#C8A46A]">Portfolio</Link></li>
              <li><Link href="/pricing" className="hover:text-[#C8A46A]">Pricing</Link></li>
              <li><Link href="/about" className="hover:text-[#C8A46A]">About</Link></li>
              <li><Link href="/help" className="hover:text-[#C8A46A]">Help Centre</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="font-heading text-sm font-semibold">Account & Legal</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#d1cdbc]">
              <li><Link href="/login" className="hover:text-[#C8A46A]">Client Login</Link></li>
              <li><Link href="/register" className="hover:text-[#C8A46A]">Create Account</Link></li>
              <li><Link href="/privacy" className="hover:text-[#C8A46A]">Privacy</Link></li>
              <li><Link href="/terms" className="hover:text-[#C8A46A]">Terms</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-3 border-t border-white/10 pt-5 text-xs text-[#a8a394] sm:flex-row">
          <p>© {new Date().getFullYear()} Zippyaero Digital Solutions</p>
          <p className="font-mono-tech uppercase">No online payments • Quote & portal first</p>
        </div>
      </div>
    </footer>
  );
}
