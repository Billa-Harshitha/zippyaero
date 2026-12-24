import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession, publicSessionUser } from "@/lib/auth/session";
import { getLocalStore } from "@/lib/data/local-store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AdminClient } from "@/components/dashboard/AdminClient";
import { getSupabaseAdminDashboardData } from "@/lib/data/supabase-dashboard-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (!session.roles.includes("admin") && !session.roles.includes("super_admin")) {
    redirect("/portal");
  }

  if (session.mode === "supabase") {
    const result = await getSupabaseAdminDashboardData(session.user.id);
    const data = result.data;
    return (
      <DashboardShell
        title="Admin Operations & CRM"
        roleLabel={session.roles.includes("super_admin") ? "Super Admin" : "Admin"}
        userEmail={session.user.email}
        mode={session.mode}
        roles={session.roles}
        notifications={data?.notifications ?? []}
      >
        {result.loadError && (
          <div role="status" className="mb-5 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Some CRM data could not be loaded. Check that migrations 0001 and 0002 are applied and that the signed-in account has the expected Admin role.
          </div>
        )}
        <AdminClient
          leads={data?.leads ?? []}
          leadNotes={data?.leadNotes ?? []}
          businesses={data?.businesses ?? []}
          projects={data?.projects ?? []}
          tasks={data?.tasks ?? []}
          tickets={data?.tickets ?? []}
          staffUsers={data?.staffUsers ?? []}
        />
      </DashboardShell>
    );
  }
  const store = getLocalStore();
  const staffUsers = store.profiles.filter(
    (p) => p.roles.includes("staff") || p.roles.includes("admin")
  );

  return (
    <DashboardShell
      title="Admin Operations & CRM"
      roleLabel={session.roles.includes("super_admin") ? "Super Admin" : "Admin"}
      userEmail={session.user.email}
      mode={session.mode}
      roles={session.roles}
      notifications={store.notifications.filter((n) => n.userId === session.user.id)}
    >
      <AdminClient
        leads={store.leads}
        leadNotes={store.leadNotes}
        businesses={store.businesses}
        projects={store.projects}
        tasks={store.tasks}
        tickets={store.tickets}
        staffUsers={staffUsers.map(publicSessionUser)}
      />
    </DashboardShell>
  );
}
