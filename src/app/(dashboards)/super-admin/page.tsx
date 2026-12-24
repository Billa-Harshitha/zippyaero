import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession, publicSessionUser } from "@/lib/auth/session";
import { getLocalStore } from "@/lib/data/local-store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SuperAdminClient } from "@/components/dashboard/SuperAdminClient";
import { getSupabaseSuperAdminDashboardData } from "@/lib/data/supabase-dashboard-data";

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("super_admin")) {
    redirect("/portal");
  }

  if (session.mode === "supabase") {
    const result = await getSupabaseSuperAdminDashboardData();
    const data = result.data;
    return (
      <DashboardShell
        title="Super Admin Control Plane"
        roleLabel="Super Admin"
        userEmail={session.user.email}
        mode={session.mode}
        roles={session.roles}
        notifications={[]}
      >
        {result.loadError && (
          <div role="status" className="mb-5 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Some platform records or metrics could not be loaded. Check migrations, table permissions and Super Admin RLS policies.
          </div>
        )}
        <SuperAdminClient
          users={data?.users ?? []}
          packages={data?.packages ?? []}
          templates={data?.templates ?? []}
          auditLogs={data?.auditLogs ?? []}
          platformSettings={data?.platformSettings ?? {
            aiAssistant: { enabled: false, provider: "none", mode: "local_rule_fallback" },
            n8nIntegration: { enabled: false, webhookConfigured: false },
            emailNotifications: { enabled: false, provider: "unconfigured" },
          }}
          metrics={data?.metrics ?? { totalUsers: 0, totalLeads: 0, activeProjects: 0, openTickets: 0 }}
        />
      </DashboardShell>
    );
  }
  const store = getLocalStore();
  const metrics = {
    totalUsers: store.profiles.length,
    totalLeads: store.leads.length,
    activeProjects: store.projects.filter((p) => !["completed", "cancelled"].includes(p.status)).length,
    openTickets: store.tickets.filter((t) => !["resolved", "closed"].includes(t.status)).length,
  };

  return (
    <DashboardShell
      title="Super Admin Control Plane"
      roleLabel="Super Admin"
      userEmail={session.user.email}
      mode={session.mode}
      roles={session.roles}
      notifications={store.notifications.filter((n) => n.userId === session.user.id)}
    >
      <SuperAdminClient
        users={store.profiles.map(publicSessionUser)}
        packages={store.pricingPackages}
        templates={store.templates}
        auditLogs={store.auditLogs.slice(0, 30)}
        platformSettings={store.platformSettings}
        metrics={metrics}
      />
    </DashboardShell>
  );
}
