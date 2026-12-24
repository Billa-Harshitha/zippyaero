"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckSquare, FolderKanban, UserCheck } from "lucide-react";
import type {
  LeadRecord,
  ProjectFile,
  ProjectRecord,
  ProjectTask,
  SupportTicket,
  TaskStatus,
} from "@/types/domain";

export function StaffClient({
  projects,
  tasks,
  assignedLeads,
  assignedTickets,
  files,
}: {
  projects: ProjectRecord[];
  tasks: ProjectTask[];
  assignedLeads: LeadRecord[];
  assignedTickets: SupportTicket[];
  files: ProjectFile[];
}) {
  const router = useRouter();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function updateTask(taskId: string, status: TaskStatus) {
    setStatusMsg(null);
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId, status }),
    });
    const json = await res.json();
    setStatusMsg(res.ok ? "Task status updated." : json.error ?? "Update failed.");
    if (res.ok) router.refresh();
  }

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-xl border border-[#43E8F5]/40 bg-[#43E8F5]/10 px-4 py-2.5 text-xs text-[#EAF1FF]">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5">
          <p className="font-mono-tech text-[11px] uppercase text-[#A1AAB8]">Assigned Projects</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#43E8F5]">{projects.length}</p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="font-mono-tech text-[11px] uppercase text-[#A1AAB8]">Assigned Tasks</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#8B5CF6]">{tasks.length}</p>
        </div>
        <div className="glass-panel rounded-2xl p-5">
          <p className="font-mono-tech text-[11px] uppercase text-[#A1AAB8]">Assigned Leads</p>
          <p className="mt-2 font-heading text-3xl font-bold text-[#EAF1FF]">{assignedLeads.length}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-panel rounded-2xl p-6 space-y-4 lg:col-span-7">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-[#43E8F5]" />
            <h2 className="font-heading text-lg font-bold text-[#EAF1FF]">My Assigned Tasks</h2>
          </div>

          {tasks.length === 0 ? (
            <p className="text-xs text-[#A1AAB8]">No tasks assigned to you yet.</p>
          ) : (
            <div className="space-y-3">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070910] p-4"
                >
                  <div>
                    <div className="text-sm font-semibold text-[#EAF1FF]">{t.title}</div>
                    <div className="font-mono-tech text-[11px] text-[#A1AAB8]">
                      Priority: {t.priority} {t.dueDate ? `• Due ${t.dueDate}` : ""}
                    </div>
                  </div>
                  <select
                    aria-label="Update task status"
                    value={t.status}
                    onChange={(e) => updateTask(t.id, e.target.value as TaskStatus)}
                    className="rounded-lg border border-white/15 bg-[#0B1220] px-3 py-1.5 text-xs text-[#43E8F5]"
                  >
                    {["todo", "in_progress", "in_review", "blocked", "done"].map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-5 w-5 text-[#8B5CF6]" />
              <h2 className="font-heading text-lg font-bold text-[#EAF1FF]">Assigned Projects</h2>
            </div>
            {projects.map((p) => (
              <div key={p.id} className="rounded-xl border border-white/10 bg-[#070910] p-4 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="font-mono-tech text-[#43E8F5]">{p.projectCode}</span>
                  <span>{p.progressPct}%</span>
                </div>
                <div className="text-sm font-semibold text-[#EAF1FF]">{p.title}</div>
                <div className="text-xs text-[#A1AAB8]">
                  Shared files: {files.filter((f) => f.projectId === p.id).length}
                </div>
              </div>
            ))}
          </div>

          <div className="glass-panel rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#43E8F5]" />
              <h2 className="font-heading text-lg font-bold text-[#EAF1FF]">
                Assigned Leads &amp; Tickets
              </h2>
            </div>
            {assignedLeads.map((l) => (
              <div key={l.id} className="rounded-xl border border-white/10 bg-[#070910] p-3 text-xs">
                <div className="font-semibold text-[#EAF1FF]">{l.fullName}</div>
                <div className="text-[#A1AAB8]">{l.requiredService} • {l.status}</div>
              </div>
            ))}
            {assignedTickets.map((tk) => (
              <div key={tk.id} className="rounded-xl border border-white/10 bg-[#070910] p-3 text-xs">
                <div className="font-semibold text-[#EAF1FF]">{tk.ticketNumber}: {tk.subject}</div>
                <div className="text-[#A1AAB8]">Status: {tk.status}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
