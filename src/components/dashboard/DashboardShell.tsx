"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Bell, ExternalLink, ShieldAlert, LayoutDashboard, Users, BriefcaseBusiness, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ZippyLogo } from "@/components/brand/ZippyLogo";
import type { AppRole, NotificationItem } from "@/types/domain";

export function DashboardShell({
  title,
  roleLabel,
  userEmail,
  mode,
  roles,
  notifications,
  children,
}: {
  title: string;
  roleLabel: string;
  userEmail: string;
  mode: "supabase" | "local_dev_sandbox";
  roles: AppRole[];
  notifications: NotificationItem[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const unread = notifications.filter((n) => !n.readAt).length;

  async function handleLogout() {
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push("/login");
    router.refresh();
  }

  const navItems = [
    ...(roles.includes("customer") ? [{ href: "/portal", label: "Workspace", icon: LayoutDashboard }] : []),
    ...(roles.includes("staff") || roles.includes("admin") || roles.includes("super_admin") ? [{ href: "/staff", label: "Work Queue", icon: BriefcaseBusiness }] : []),
    ...(roles.includes("admin") || roles.includes("super_admin") ? [{ href: "/admin", label: "CRM & Operations", icon: Users }] : []),
    ...(roles.includes("super_admin") ? [{ href: "/super-admin", label: "Control Plane", icon: ShieldAlert }] : []),
  ];

  return (
    <div className="dashboard-app min-h-screen bg-[#F3EFE6] text-[#24171A]">
      <aside className={`${navOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 w-[278px] border-r border-[#4A1025]/10 bg-[#2A1721] px-5 py-5 text-[#F7F3EA] transition-transform lg:translate-x-0`}>
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="Zippyaero public website"><ZippyLogo size={36} inverse /></Link>
          <button type="button" onClick={() => setNavOpen(false)} className="rounded-full border border-white/15 p-2 lg:hidden" aria-label="Close navigation">
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6">
          <p className="font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[#C8A46A]">Zippyaero workspace</p>
          <nav className="mt-4 space-y-1" aria-label="Dashboard navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} onClick={() => setNavOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#E6DDE0] transition-colors hover:bg-white/8 hover:text-white">
                  <Icon className="h-4 w-4 text-[#C8A46A]" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="absolute bottom-5 left-5 right-5">
          {mode === "local_dev_sandbox" && (
            <div className="mb-3 rounded-lg border border-[#C8A46A]/25 bg-[#C8A46A]/8 px-3 py-2.5">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#C8A46A]">
                <ShieldAlert className="h-3.5 w-3.5" />
                Development mode
              </div>
              <p className="mt-1 text-[10px] leading-4 text-[#CFC5C8]">Supabase not configured</p>
            </div>
          )}
          <button type="button" onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-full border border-white/15 px-4 py-3 text-xs font-semibold text-[#F7F3EA] hover:border-[#C8A46A]">
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {navOpen && <button type="button" aria-label="Close navigation overlay" onClick={() => setNavOpen(false)} className="fixed inset-0 z-40 bg-[#1B1718]/35 lg:hidden" />}

      <div className="lg:pl-[278px]">
        <header className="sticky top-0 z-30 border-b border-[#4A1025]/10 bg-[#F3EFE6]/94 backdrop-blur-md">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button type="button" onClick={() => setNavOpen(true)} className="rounded-full border border-[#1B1718]/15 p-2 lg:hidden" aria-label="Open navigation">
                <PanelLeftOpen className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-semibold sm:text-lg">{title}</p>
                <p className="hidden text-[10px] text-[#70666A] sm:block">{userEmail}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden rounded-full border border-[#C8A46A]/70 px-3 py-1.5 text-[10px] font-semibold uppercase text-[#6F1D3B] sm:inline">{roleLabel}</span>
              <button type="button" className="relative rounded-full border border-[#1B1718]/12 p-2.5" aria-label={`${unread} unread notifications`}>
                <Bell className="h-4 w-4" />
                {unread > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#D94712]" />}
              </button>
              <Link href="/" className="hidden rounded-full border border-[#1B1718]/12 p-2.5 sm:inline-flex" aria-label="Open public website"><ExternalLink className="h-4 w-4" /></Link>
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
