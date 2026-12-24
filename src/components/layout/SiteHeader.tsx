"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight, ShieldCheck } from "lucide-react";
import { ZippyLogo } from "@/components/brand/ZippyLogo";

const NAV_LINKS = [
  { href: "/services", label: "Services" },
  { href: "/solutions", label: "Industries" },
  { href: "/demos", label: "Demos" },
  { href: "/ai-automation", label: "AI & Automation" },
  { href: "/products", label: "Website Factory" },
  { href: "/work", label: "Portfolio" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help" },
];

export function SiteHeader({ dashboardHref }: { dashboardHref?: string | null }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileToggle = useRef<HTMLButtonElement>(null);
  const onHomepage = pathname === "/";


  return (
    <header
      onKeyDown={(event) => { if (event.key === "Escape" && mobileOpen) { setMobileOpen(false); mobileToggle.current?.focus(); } }}
      className={`sticky top-0 z-40 border-b backdrop-blur-md ${
        onHomepage
          ? "border-white/10 bg-[#4A1025]/95 text-[#F8F2E8]"
          : "border-[#1B1718]/10 bg-[#F8F2E8]/95 text-[#1B1718]"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1500px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link href="/" className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A64B2A]">
          <ZippyLogo inverse={onHomepage} />
        </Link>

        <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Primary Navigation">
          {NAV_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-2 py-2 text-sm font-medium transition-colors 2xl:px-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A46A] ${
                  active
                    ? onHomepage
                      ? "bg-white/10 text-[#F8F2E8]"
                      : "bg-[#2A1721] text-[#F8F2E8]"
                    : onHomepage
                      ? "text-[#DCCFD1] hover:text-[#F8F2E8]"
                      : "text-[#70666A] hover:text-[#1B1718]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 xl:flex">
          {dashboardHref ? (
            <Link
              href={dashboardHref}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium ${
                onHomepage ? "border-white/35 text-[#F8F2E8]" : "border-[#1B1718] text-[#1B1718]"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Workspace
            </Link>
          ) : (
            <Link
              href="/login"
              className={`rounded-full px-3.5 py-2 text-sm font-medium ${
                onHomepage ? "text-[#F8F2E8] hover:bg-white/10" : "text-[#1B1718] hover:bg-black/5"
              }`}
            >
              Client Login
            </Link>
          )}
          <Link
            href="/contact"
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold ${
              onHomepage
                ? "border border-[#C8A46A] bg-[#C8A46A] text-[#2A1721]"
                : "bg-[#4A1025] text-[#F8F2E8]"
            }`}
          >
            Request Quote
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          ref={mobileToggle}
          onClick={() => setMobileOpen((v) => !v)}
          className={`inline-flex h-11 w-11 items-center justify-center rounded-full border xl:hidden ${
            onHomepage ? "border-white/25 text-[#F8F2E8]" : "border-[#1B1718]/20 text-[#1B1718]"
          }`}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <div id="mobile-navigation" hidden={!mobileOpen} className={`max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-t px-4 py-4 xl:hidden ${
          onHomepage ? "border-white/10 bg-[#4A1025] text-[#F8F2E8]" : "border-[#1B1718]/10 bg-[#F8F2E8] text-[#1B1718]"
        }`}>
          <nav className="grid gap-1" aria-label="Mobile Navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A46A] ${
                  pathname === item.href
                    ? onHomepage
                      ? "bg-white/10 text-[#F8F2E8]"
                      : "bg-[#1B1718] text-[#F8F2E8]"
                    : onHomepage
                      ? "text-[#F8F2E8] hover:bg-white/10"
                      : "text-[#1B1718] hover:bg-black/5"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
              <Link
                href={dashboardHref || "/login"}
                onClick={() => setMobileOpen(false)}
                className="rounded-full border border-[#171713] px-3 py-2.5 text-center text-sm font-medium"
              >
                {dashboardHref ? "Workspace" : "Login"}
              </Link>
              <Link
                href="/contact"
                onClick={() => setMobileOpen(false)}
                className="orange-button rounded-full px-3 py-2.5 text-center text-sm font-semibold"
              >
                Request Quote
              </Link>
            </div>
          </nav>
      </div>
    </header>
  );
}
