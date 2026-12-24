import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { getLocalStore } from "@/lib/data/local-store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PortalClient } from "@/components/dashboard/PortalClient";
import { getSupabasePortalDashboardData } from "@/lib/data/supabase-dashboard-data";

export const dynamic = "force-dynamic";

export default async function CustomerPortalPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  if (session.mode === "supabase") {
    const businessIds = session.businessMemberships.map((membership) => membership.businessId);
    const canMutate = session.businessMemberships.some((membership) => membership.memberRole !== "viewer");
    const result = await getSupabasePortalDashboardData(session.user.id, businessIds, canMutate);
    const data = result.data;
    return (
      <DashboardShell
        title="Customer Project Portal"
        roleLabel="Customer"
        userEmail={session.user.email}
        mode={session.mode}
        roles={session.roles}
        notifications={data?.notifications ?? []}
      >
        {result.loadError && (
          <div role="status" className="mb-5 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Some customer portal information could not be loaded. Check the business membership, project and ticket RLS policies.
          </div>
        )}
        <PortalClient
          businesses={data?.businesses ?? []}
          projects={data?.projects ?? []}
          milestones={data?.milestones ?? []}
          tasks={data?.tasks ?? []}
          updates={data?.updates ?? []}
          files={data?.files ?? []}
          tickets={data?.tickets ?? []}
          ticketMessages={data?.ticketMessages ?? []}
          canMutate={data?.canMutate ?? false}
        />
      </DashboardShell>
    );
  }
  const store = getLocalStore();
  const bizIds = new Set(session.businessMemberships.map((bm) => bm.businessId));

  // Strictly isolate to the user's linked businesses
  const businesses = store.businesses.filter((b) => bizIds.has(b.id));
  const projects = store.projects.filter((p) => bizIds.has(p.businessId));
  const projectIds = new Set(projects.map((p) => p.id));

  const milestones = store.milestones.filter((m) => projectIds.has(m.projectId));
  const tasks = store.tasks.filter((t) => projectIds.has(t.projectId));
  const updates = store.projectUpdates.filter(
    (u) => projectIds.has(u.projectId) && u.visibility === "client_visible"
  );
  const files = store.projectFiles
    .filter((f) => projectIds.has(f.projectId) && f.visibility === "shared_with_client" && f.uploadStatus === "verified")
    .map((file) => ({ ...file, storagePath: "" }));
  const tickets = store.tickets.filter((t) => bizIds.has(t.businessId));
  const ticketIds = new Set(tickets.map((t) => t.id));
  const ticketMessages = store.ticketMessages.filter(
    (m) => ticketIds.has(m.ticketId) && !m.isInternal
  );

  const canMutate = session.businessMemberships.some((bm) => bm.memberRole !== "viewer");

  return (
    <DashboardShell
      title="Customer Project Portal"
      roleLabel={
        session.roles.includes("super_admin")
          ? "Super Admin"
          : session.roles.includes("admin")
            ? "Admin"
            : session.roles.includes("staff")
              ? "Staff"
              : "Customer"
      }
      userEmail={session.user.email}
      mode={session.mode}
      roles={session.roles}
      notifications={store.notifications.filter((n) => n.userId === session.user.id)}
    >
      <PortalClient
        businesses={businesses}
        projects={projects}
        milestones={milestones}
        tasks={tasks}
        updates={updates}
        files={files}
        tickets={tickets}
        ticketMessages={ticketMessages}
        canMutate={canMutate}
      />
    </DashboardShell>
  );
}
