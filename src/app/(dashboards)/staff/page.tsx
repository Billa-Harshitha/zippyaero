import React from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { getLocalStore } from "@/lib/data/local-store";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { StaffClient } from "@/components/dashboard/StaffClient";
import { getSupabaseStaffDashboardData } from "@/lib/data/supabase-dashboard-data";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");
  if (
    !session.roles.includes("staff") &&
    !session.roles.includes("admin") &&
    !session.roles.includes("super_admin")
  ) {
    redirect("/portal");
  }

  if (session.mode === "supabase") {
    const result = await getSupabaseStaffDashboardData(session.user.id);
    const data = result.data;
    return (
      <DashboardShell
        title="Staff Engineering Workspace"
        roleLabel={session.roles.includes("super_admin") ? "Super Admin" : session.roles.includes("admin") ? "Admin" : "Staff"}
        userEmail={session.user.email}
        mode={session.mode}
        roles={session.roles}
        notifications={data?.notifications ?? []}
      >
        {result.loadError && (
          <div role="status" className="mb-5 rounded-xl border border-amber-500/30 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Some assigned work could not be loaded. Check the project, task, file and ticket RLS policies for this staff account.
          </div>
        )}
        <StaffClient
          projects={data?.projects ?? []}
          tasks={data?.tasks ?? []}
          assignedLeads={data?.assignedLeads ?? []}
          assignedTickets={data?.assignedTickets ?? []}
          files={data?.files ?? []}
        />
      </DashboardShell>
    );
  }
  const store = getLocalStore();
  const isAll = session.roles.includes("admin") || session.roles.includes("super_admin");

  const assignedProjectIds = new Set(
    store.projectMembers
      .filter((pm) => pm.userId === session.user.id && pm.projectRole !== "client_contact")
      .map((pm) => pm.projectId)
  );

  const projects = isAll
    ? store.projects
    : store.projects.filter(
        (p) => p.managerId === session.user.id || assignedProjectIds.has(p.id)
      );

  const projectIdSet = new Set(projects.map((p) => p.id));
  const tasks = isAll
    ? store.tasks
    : store.tasks.filter(
        (t) => t.assignedTo === session.user.id || projectIdSet.has(t.projectId)
      );

  const assignedLeads = isAll
    ? store.leads
    : store.leads.filter((l) => l.assignedTo === session.user.id);

  const assignedTickets = isAll
    ? store.tickets
    : store.tickets.filter((t) => t.assignedTo === session.user.id);

  const files = store.projectFiles
    .filter((f) => projectIdSet.has(f.projectId))
    .map((file) => ({ ...file, storagePath: "" }));

  return (
    <DashboardShell
      title="Staff Engineering Workspace"
      roleLabel={
        session.roles.includes("super_admin")
          ? "Super Admin"
          : session.roles.includes("admin")
            ? "Admin"
            : "Staff"
      }
      userEmail={session.user.email}
      mode={session.mode}
      roles={session.roles}
      notifications={store.notifications.filter((n) => n.userId === session.user.id)}
    >
      <StaffClient
        projects={projects}
        tasks={tasks}
        assignedLeads={assignedLeads}
        assignedTickets={assignedTickets}
        files={files}
      />
    </DashboardShell>
  );
}
