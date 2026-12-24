"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { UserCheck, FolderKanban, LifeBuoy, BarChart3, Search } from "lucide-react";
import type {
  BusinessRecord,
  LeadNote,
  LeadRecord,
  LeadStatus,
  ProjectRecord,
  ProjectTask,
  SupportTicket,
  UserProfile,
} from "@/types/domain";

export function AdminClient({
  leads,
  leadNotes,
  businesses,
  projects,
  tasks,
  tickets,
  staffUsers,
}: {
  leads: LeadRecord[];
  leadNotes: LeadNote[];
  businesses: BusinessRecord[];
  projects: ProjectRecord[];
  tasks: ProjectTask[];
  tickets: SupportTicket[];
  staffUsers: UserProfile[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"crm" | "projects" | "tickets" | "analytics">("crm");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [noteInput, setNoteInput] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newTaskProjectId, setNewTaskProjectId] = useState(projects[0]?.id ?? "");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState(staffUsers[0]?.id ?? "");

  const [newProjBizId, setNewProjBizId] = useState(businesses[0]?.id ?? "");
  const [newProjTitle, setNewProjTitle] = useState("");

  const filteredLeads = leads.filter((l) => {
    const matchesStatus = statusFilter === "all" || l.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      l.fullName.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      (l.businessName ?? "").toLowerCase().includes(q) ||
      l.requiredService.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  async function updateLead(leadId: string, payload: Record<string, unknown>) {
    setFeedback(null);
    const res = await fetch(`/api/admin/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setFeedback(res.ok ? "Lead updated." : json.error ?? "Failed to update lead.");
    if (res.ok) router.refresh();
  }

  async function convertLead(leadId: string) {
    setFeedback(null);
    const res = await fetch(`/api/admin/leads/${leadId}/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ createProject: true }),
    });
    const json = await res.json();
    setFeedback(
      res.ok
        ? `Lead converted (Business ID: ${json.result?.businessId ?? "linked"}).`
        : json.error ?? "Conversion failed."
    );
    if (res.ok) router.refresh();
  }

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjBizId || !newProjTitle.trim()) return;
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: newProjBizId,
        title: newProjTitle,
        projectType: "custom",
      }),
    });
    const json = await res.json();
    setFeedback(res.ok ? `Project ${json.project?.projectCode ?? ""} created.` : json.error);
    if (res.ok) {
      setNewProjTitle("");
      router.refresh();
    }
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskProjectId || !newTaskTitle.trim()) return;
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: newTaskProjectId,
        assignedTo: newTaskAssignee || undefined,
        title: newTaskTitle,
        priority: "medium",
      }),
    });
    const json = await res.json();
    setFeedback(res.ok ? "Task created and assigned." : json.error);
    if (res.ok) {
      setNewTaskTitle("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "crm", label: `CRM Leads (${leads.length})`, icon: UserCheck },
          { id: "projects", label: `Projects & Tasks (${projects.length})`, icon: FolderKanban },
          { id: "tickets", label: `Support Tickets (${tickets.length})`, icon: LifeBuoy },
          { id: "analytics", label: "Pipeline Analytics", icon: BarChart3 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold ${
                tab === item.id
                  ? "bg-[#8B5CF6] text-white"
                  : "border border-white/10 bg-[#0B1220] text-[#A1AAB8] hover:text-[#EAF1FF]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-xl border border-[#43E8F5]/40 bg-[#43E8F5]/10 px-4 py-2.5 text-xs text-[#EAF1FF]">
          {feedback}
        </div>
      )}

      {tab === "crm" && (
        <div className="space-y-4">
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-4 w-4 text-[#A1AAB8] absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search leads by name, email, business, service..."
                className="w-full rounded-xl border border-white/10 bg-[#070910] pl-9 pr-3 py-2 text-xs text-[#EAF1FF]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
            >
              <option value="all">All Statuses</option>
              {["new", "contacted", "qualified", "proposal", "negotiation", "converted", "lost"].map(
                (st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                )
              )}
            </select>
          </div>

          {filteredLeads.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#A1AAB8]">
              No matching leads found.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLeads.map((lead) => {
                const notes = leadNotes.filter((n) => n.leadId === lead.id);
                return (
                  <div key={lead.id} className="glass-panel rounded-2xl p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-heading text-lg font-bold text-[#EAF1FF]">
                            {lead.fullName}
                          </h3>
                          <span className="font-mono-tech rounded-full border border-[#43E8F5]/30 bg-[#43E8F5]/10 px-2.5 py-0.5 text-[10px] uppercase text-[#43E8F5]">
                            {lead.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#A1AAB8]">
                          {lead.email} • {lead.businessName || "No business name"} • {lead.industry}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Update lead status"
                          value={lead.status}
                          onChange={(e) =>
                            updateLead(lead.id, { status: e.target.value as LeadStatus })
                          }
                          className="rounded-lg border border-white/10 bg-[#070910] px-2.5 py-1.5 text-xs text-[#EAF1FF]"
                        >
                          {["new", "contacted", "qualified", "proposal", "negotiation", "converted", "lost"].map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>

                        <select
                          aria-label="Assign lead to staff"
                          value={lead.assignedTo ?? ""}
                          onChange={(e) =>
                            updateLead(lead.id, { assignedTo: e.target.value || null })
                          }
                          className="rounded-lg border border-white/10 bg-[#070910] px-2.5 py-1.5 text-xs text-[#EAF1FF]"
                        >
                          <option value="">Unassigned</option>
                          {staffUsers.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.fullName}
                            </option>
                          ))}
                        </select>

                        {lead.status !== "converted" && (
                          <button
                            type="button"
                            onClick={() => convertLead(lead.id)}
                            className="rounded-lg bg-gradient-to-r from-[#8B5CF6] to-[#43E8F5] px-3 py-1.5 text-xs font-semibold text-[#070910]"
                          >
                            Convert to Customer &amp; Project
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-[#EAF1FF]/90 rounded-xl border border-white/10 bg-[#070910]/60 p-3">
                      <strong className="text-[#43E8F5]">{lead.requiredService}:</strong>{" "}
                      {lead.projectDescription}
                    </p>

                    <div className="space-y-2">
                      {notes.map((n) => (
                        <div key={n.id} className="text-xs text-[#A1AAB8] border-l-2 border-[#8B5CF6] pl-3">
                          <span className="font-semibold text-[#EAF1FF]">{n.authorName}:</span> {n.body}
                        </div>
                      ))}
                      <div className="flex gap-2 pt-1">
                        <input
                          value={noteInput[lead.id] ?? ""}
                          onChange={(e) =>
                            setNoteInput((prev) => ({ ...prev, [lead.id]: e.target.value }))
                          }
                          placeholder="Add internal CRM note..."
                          className="flex-1 rounded-lg border border-white/10 bg-[#070910] px-3 py-1.5 text-xs text-[#EAF1FF]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = noteInput[lead.id]?.trim();
                            if (!txt) return;
                            updateLead(lead.id, { note: txt });
                            setNoteInput((prev) => ({ ...prev, [lead.id]: "" }));
                          }}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#EAF1FF] hover:border-[#43E8F5]"
                        >
                          Add Note
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "projects" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <form onSubmit={createProject} className="glass-panel rounded-2xl p-5 space-y-3">
              <h3 className="font-heading text-base font-bold text-[#EAF1FF]">Create New Project</h3>
              <select
                value={newProjBizId}
                onChange={(e) => setNewProjBizId(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={newProjTitle}
                onChange={(e) => setNewProjTitle(e.target.value)}
                placeholder="Project title"
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-white"
              >
                Create Project
              </button>
            </form>

            <form onSubmit={createTask} className="glass-panel rounded-2xl p-5 space-y-3">
              <h3 className="font-heading text-base font-bold text-[#EAF1FF]">Assign Staff Task</h3>
              <select
                value={newTaskProjectId}
                onChange={(e) => setNewTaskProjectId(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectCode} — {p.title}
                  </option>
                ))}
              </select>
              <select
                value={newTaskAssignee}
                onChange={(e) => setNewTaskAssignee(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              >
                {staffUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    Assign to: {u.fullName}
                  </option>
                ))}
              </select>
              <input
                required
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Task title"
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              />
              <button
                type="submit"
                className="w-full rounded-lg border border-[#43E8F5]/50 bg-[#43E8F5]/10 px-4 py-2 text-xs font-semibold text-[#43E8F5]"
              >
                Create &amp; Assign Task
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {projects.map((p) => {
              const pTasks = tasks.filter((t) => t.projectId === p.id);
              return (
                <div key={p.id} className="glass-panel rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono-tech text-[11px] text-[#43E8F5]">
                        {p.projectCode}
                      </span>
                      <h3 className="font-heading text-lg font-bold text-[#EAF1FF]">{p.title}</h3>
                    </div>
                    <span className="font-mono-tech text-xs text-[#EAF1FF]">{p.progressPct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${p.progressPct}%` }}
                      className="h-full bg-gradient-to-r from-[#8B5CF6] to-[#43E8F5]"
                    />
                  </div>
                  <div className="space-y-1.5 pt-2">
                    {pTasks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs"
                      >
                        <span>{t.title}</span>
                        <span className="font-mono-tech text-[10px] uppercase text-[#43E8F5]">
                          {t.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "tickets" && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="glass-panel rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono-tech text-xs text-[#43E8F5]">{t.ticketNumber}</span>
                <h3 className="font-heading text-base font-bold text-[#EAF1FF]">{t.subject}</h3>
                <p className="text-xs text-[#A1AAB8]">
                  Category: {t.category} • Priority: {t.priority}
                </p>
              </div>
              <span className="font-mono-tech rounded-full border border-white/15 px-3 py-1 text-xs uppercase text-[#EAF1FF]">
                {t.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "analytics" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Leads", value: leads.length },
            { label: "Qualified Leads", value: leads.filter((l) => l.status === "qualified").length },
            { label: "Converted Customers", value: leads.filter((l) => l.status === "converted").length },
            { label: "Active Businesses", value: businesses.length },
          ].map((stat) => (
            <div key={stat.label} className="glass-panel rounded-2xl p-5">
              <p className="font-mono-tech text-[11px] uppercase text-[#A1AAB8]">{stat.label}</p>
              <p className="mt-2 font-heading text-3xl font-bold text-[#43E8F5]">{stat.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
