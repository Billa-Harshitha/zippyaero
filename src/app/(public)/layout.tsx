import React from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCurrentSession } from "@/lib/auth/session";
import { getPrimaryDashboardPath } from "@/lib/security/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  const dashboardHref = session ? getPrimaryDashboardPath(session.roles) : null;
  const publicPreview = process.env.ZIPPYAERO_PUBLIC_PREVIEW === "true" && !isSupabaseConfigured();

  return (
    <div className="flex min-h-screen flex-col">
      <a className="sr-only fixed left-4 top-3 z-50 rounded-lg bg-[#4A1025] px-4 py-3 font-semibold text-[#F8F2E8] focus:not-sr-only focus:fixed focus:outline-2 focus:outline-offset-2 focus:outline-[#C8A46A]" href="#public-main">Skip to main content</a>
      <SiteHeader dashboardHref={dashboardHref} />
      {publicPreview && <p className="border-b border-[#D4BE98] bg-[#E9D9BC] px-4 py-2 text-center text-xs font-medium leading-5 text-[#4A1025]">Public showcase · Sample workflows only. Live sign-in, enquiry delivery and external integrations are not connected.</p>}
      <main className="flex-1 scroll-mt-20" id="public-main" tabIndex={-1}>{children}</main>
      <SiteFooter />
    </div>
  );
}
