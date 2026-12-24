import React from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getCurrentSession } from "@/lib/auth/session";
import { getPrimaryDashboardPath } from "@/lib/security/rbac";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  const dashboardHref = session ? getPrimaryDashboardPath(session.roles) : null;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader dashboardHref={dashboardHref} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
