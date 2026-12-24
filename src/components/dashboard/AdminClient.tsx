"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { UserCheck, FolderKanban, LifeBuoy, BarChart3, Search } from "lucide-react";
import { crmMetrics, filterCrmLeads, followUpInputValue, followUpIsoValue, followUpState, LEAD_STAGES, type LeadQueue } from "@/lib/data/crm-metrics";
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
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [queue, setQueue] = useState<LeadQueue>("all");
  const [now, setNow] = useState(() => Date.now());
  const [followUpInput, setFollowUpInput] = useState<Record<string, string>>({});
  const lock = useRef(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const pending = saving || refreshing;
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const [search, setSearch] = useState("");
  const [noteInput, setNoteInput] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);

  const [newTaskProjectId, setNewTaskProjectId] = useState(projects[0]?.id ?? "");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState(staffUsers[0]?.id ?? "");

  const [newProjBizId, setNewProjBizId] = useState(businesses[0]?.id ?? "");
  const [newProjTitle, setNewProjTitle] = useState("");

  const metrics = crmMetrics(leads, now);
  const filteredLeads = filterCrmLeads(leads, { search, status: statusFilter, assignee: assigneeFilter, queue }, now);
  const clearFilters = () => {
    setSearch(""); setStatusFilter("all"); setAssigneeFilter("all"); setQueue("all");
  };

  async function mutate(url: string, method: string, payload: Record<string, unknown>, message: string) {
    if (lock.current || pending) return false;
    lock.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(url, {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || json?.ok !== true) {
        setFeedback({ message: typeof json?.error === "string" ? json.error : "Could not save. Please try again.", error: true });
        return false;
      }
      setFeedback({ message, error: false });
      startTransition(() => router.refresh());
      return true;
    } catch {
      setFeedback({ message: "Connection interrupted. Your drafts are retained. Refresh and check the record before retrying.", error: true });
      return false;
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  function updateLead(leadId: string, payload: Record<string, unknown>) {
    return mutate(`/api/admin/leads/${encodeURIComponent(leadId)}`, "PATCH", payload, "Lead updated.");
  }

  function convertLead(leadId: string) {
    return mutate(`/api/admin/leads/${encodeURIComponent(leadId)}/convert`, "POST", { createProject: true }, "Lead converted to customer and project.");
  }

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjBizId || !newProjTitle.trim()) return;
    const saved = await mutate("/api/projects", "POST", {
      businessId: newProjBizId, title: newProjTitle, projectType: "custom",
    }, "Project created.");
    if (saved) setNewProjTitle("");
  }

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskProjectId || !newTaskTitle.trim()) return;
    const saved = await mutate("/api/tasks", "POST", {
      projectId: newTaskProjectId, assignedTo: newTaskAssignee || undefined, title: newTaskTitle, priority: "medium",
    }, "Task created.");
    if (saved) setNewTaskTitle("");
  }

  async function saveFollowUp(lead: LeadRecord) {
    const input = followUpInput[lead.id] ?? followUpInputValue(lead.nextFollowUpAt);
    const nextFollowUpAt = followUpIsoValue(input);
    if (input && !nextFollowUpAt) {
      setFeedback({ message: "Choose a valid follow-up date and time.", error: true });
      return;
    }
    if (await updateLead(lead.id, { nextFollowUpAt })) {
      setFollowUpInput((previous) => {
        const next = { ...previous }; delete next[lead.id]; return next;
      });
    }
  }

  return (
    <div className="space-y-6" aria-busy={pending}>
      <div className="flex flex-wrap gap-2" aria-label="Workspace views">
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
              aria-pressed={tab === item.id}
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

      {pending && <p role="status" className="text-sm text-[#70666A]">Saving and refreshing workspace…</p>}
      {feedback && (
        <div role={feedback.error ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${feedback.error ? "border-[#D94712]/35 bg-[#FFF4F0] text-[#8A2716]" : "border-[#C8A46A]/50 bg-[#F7F3EA] text-[#4A1025]"}`}>
          {feedback.message}
        </div>
      )}

      {tab === "crm" && (
        <div className="space-y-4">
          <section aria-label="CRM follow-up overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Open leads", value: metrics.open, filter: "open" as const },
              { label: "Follow-up due", value: metrics.due, filter: "due" as const },
              { label: "No follow-up set", value: metrics.unscheduled, filter: "unscheduled" as const },
              { label: "Upcoming follow-up", value: metrics.upcoming, filter: "upcoming" as const },
            ].map((item) => (
              <button key={item.label} type="button" aria-pressed={queue === item.filter} onClick={() => { clearFilters(); setQueue(item.filter); }} className={`rounded-2xl border p-4 text-left transition-colors ${queue === item.filter ? "border-[#C8A46A] bg-[#F7F3EA]" : "border-[#4A1025]/12 bg-white/60 hover:border-[#C8A46A]"}`}>
                <span className="block text-xs font-semibold text-[#70666A]">{item.label}</span>
                <span className="block mt-1 text-3xl font-heading font-bold text-[#4A1025]">{item.value}</span>
              </button>
            ))}
          </section>
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap gap-3 items-center justify-between">
            <div className="relative min-w-0 basis-full grow sm:basis-[220px]">
              <Search className="h-4 w-4 text-[#A1AAB8] absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search leads"
                placeholder="Search name, email, phone, business…"
                className="w-full rounded-xl border border-white/10 bg-[#070910] pl-9 pr-3 py-2 text-xs text-[#EAF1FF]"
              />
            </div>
            <select
              aria-label="Filter by lead status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as LeadStatus | "all")}
              className="rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
            >
              <option value="all">All Statuses</option>
              {LEAD_STAGES.map(
                (st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                )
              )}
            </select>
            <select aria-label="Filter by assignee" value={assigneeFilter} onChange={(e) => setAssigneeFilter(e.target.value)} className="rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]">
              <option value="all">All assignees</option>
              <option value="unassigned">Unassigned</option>
              {staffUsers.map((staff) => <option key={staff.id} value={staff.id}>{staff.fullName}</option>)}
            </select>
            <select aria-label="Filter by follow-up" value={queue} onChange={(e) => setQueue(e.target.value as LeadQueue)} className="rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]">
              <option value="all">All follow-ups</option>
              <option value="open">Open leads</option>
              <option value="due">Due / overdue</option>
              <option value="unscheduled">No date set</option>
              <option value="upcoming">Upcoming</option>
            </select>
            <button type="button" onClick={clearFilters} className="rounded-lg border border-[#C8A46A]/50 px-3 py-2 text-xs font-semibold text-[#4A1025]">Clear filters</button>
          </div>
          <p className="text-xs font-semibold text-[#70666A]" aria-live="polite">Showing {filteredLeads.length} of {leads.length} leads</p>

          {filteredLeads.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#A1AAB8]">
              {leads.length ? "No matching leads. Clear filters to view every lead." : "No leads yet. New enquiries will appear here."}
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
                          aria-label={`Update status for ${lead.fullName}`}
                          disabled={pending}
                          value={lead.status}
                          onChange={(e) =>
                            updateLead(lead.id, { status: e.target.value as LeadStatus })
                          }
                          className="rounded-lg border border-white/10 bg-[#070910] px-2.5 py-1.5 text-xs text-[#EAF1FF]"
                        >
                          {LEAD_STAGES.map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>

                        <select
                          aria-label={`Assign ${lead.fullName} to staff`}
                          disabled={pending}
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
                            disabled={pending}
                            onClick={() => { if (window.confirm(`Convert ${lead.fullName} to a customer and create a project?`)) void convertLead(lead.id); }}
                            className="rounded-lg bg-[#4A1025] px-3 py-2 text-xs font-semibold text-[#F7F3EA] disabled:opacity-40"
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

                    <div className="flex flex-wrap items-end gap-2 rounded-xl border border-[#C8A46A]/35 p-3">
                      <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-[#70666A]">
                        Next follow-up (UTC)
                        <input type="datetime-local" disabled={pending} value={followUpInput[lead.id] ?? followUpInputValue(lead.nextFollowUpAt)} onChange={(e) => setFollowUpInput((prev) => ({ ...prev, [lead.id]: e.target.value }))}
                          className="min-w-0 rounded-lg border border-[#4A1025]/20 bg-[#F7F3EA] p-2 text-[#4A1025]" />
                      </label>
                      <span className={`rounded-full px-3 py-2 text-xs font-semibold ${followUpState(lead, now) === "due" ? "bg-[#FFF4F0] text-[#8A2716]" : "bg-[#F7F3EA] text-[#4A1025]"}`}>
                        {({ due: "Due", unscheduled: "Unscheduled", upcoming: "Upcoming", closed: "Closed lead" })[followUpState(lead, now)]}
                      </span>
                      <button type="button" disabled={pending || followUpInput[lead.id] === undefined || followUpInput[lead.id] === followUpInputValue(lead.nextFollowUpAt)} onClick={() => void saveFollowUp(lead)} className="rounded-lg bg-[#4A1025] px-3 py-2 text-xs font-semibold text-[#F7F3EA] disabled:opacity-40">Save follow-up</button>
                    </div>
                    <div className="space-y-2">
                      {notes.map((n) => (
                        <div key={n.id} className="text-xs text-[#A1AAB8] border-l-2 border-[#8B5CF6] pl-3">
                          <span className="font-semibold text-[#EAF1FF]">{n.authorName}:</span> {n.body}
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <input
                          aria-label={`Internal note for ${lead.fullName}`}
                          value={noteInput[lead.id] ?? ""}
                          maxLength={2000}
                          disabled={pending}
                          onChange={(e) =>
                            setNoteInput((prev) => ({ ...prev, [lead.id]: e.target.value }))
                          }
                          placeholder="Add internal CRM note..."
                          className="min-w-[12rem] flex-1 rounded-lg border border-white/10 bg-[#070910] px-3 py-1.5 text-xs text-[#EAF1FF]"
                        />
                        <button
                          type="button"
                          disabled={pending || !noteInput[lead.id]?.trim()}
                          onClick={async () => {
                            const txt = noteInput[lead.id]?.trim();
                            if (!txt) return;
                            if (await updateLead(lead.id, { note: txt })) setNoteInput((prev) => ({ ...prev, [lead.id]: "" }));
                          }}
                          className="rounded-lg border border-[#C8A46A]/70 px-3 py-2 text-xs font-semibold text-[#4A1025] hover:border-[#C8A46A] disabled:opacity-40"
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
                aria-label="Project business"
                disabled={pending}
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
                aria-label="Project title"
                disabled={pending}
                value={newProjTitle}
                onChange={(e) => setNewProjTitle(e.target.value)}
                placeholder="Project title"
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              />
              <button
                type="submit"
                disabled={pending || !newProjBizId || !newProjTitle.trim()}
                className="w-full disabled:opacity-40 rounded-lg bg-[#8B5CF6] px-4 py-2 text-xs font-semibold text-white"
              >
                Create Project
              </button>
            </form>

            <form onSubmit={createTask} className="glass-panel rounded-2xl p-5 space-y-3">
              <h3 className="font-heading text-base font-bold text-[#EAF1FF]">Assign Staff Task</h3>
              <select
                aria-label="Task project"
                disabled={pending}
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
                aria-label="Task assignee"
                disabled={pending}
                value={newTaskAssignee}
                onChange={(e) => setNewTaskAssignee(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              >
                <option value="">Unassigned</option>
                {staffUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    Assign to: {u.fullName}
                  </option>
                ))}
              </select>
              <input
                required
                aria-label="Task title"
                disabled={pending}
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Task title"
                className="w-full rounded-lg border border-white/10 bg-[#070910] px-3 py-2 text-xs text-[#EAF1FF]"
              />
              <button
                type="submit"
                disabled={pending || !newTaskProjectId || !newTaskTitle.trim()}
                className="w-full disabled:opacity-40 rounded-lg border border-[#43E8F5]/50 bg-[#43E8F5]/10 px-4 py-2 text-xs font-semibold text-[#43E8F5]"
              >
                Create &amp; Assign Task
              </button>
            </form>
          </div>

          <div className="space-y-4 lg:col-span-7">
            {projects.length === 0 && <p className="glass-panel rounded-2xl p-6 text-sm text-[#70666A]">No projects yet. Create a project once a business is available.</p>}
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
          {tickets.length === 0 && <p className="glass-panel rounded-2xl p-6 text-sm text-[#70666A]">No support tickets found.</p>}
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
        <section className="space-y-5" aria-label="Pipeline analytics">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total leads", value: metrics.total },
              { label: "Open leads", value: metrics.open },
              { label: "Closed-deal win rate", value: metrics.closedWinRate === null ? "—" : `${metrics.closedWinRate}%` },
              { label: "Unassigned open leads", value: metrics.unassigned },
            ].map((stat) => (
              <div key={stat.label} className="glass-panel rounded-2xl p-5">
                <p className="text-xs font-semibold text-[#70666A]">{stat.label}</p>
                <p className="mt-2 font-heading text-3xl font-bold text-[#4A1025]">{stat.value}</p>
              </div>
            ))}
          </div>
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#4A1025]">Lead pipeline</h2>
              <p className="text-xs text-[#70666A]">Live counts from the leads available in this workspace. Win rate = converted ÷ (converted + lost).</p>
            </div>
            {metrics.total === 0 && <p className="text-sm text-[#70666A]">No lead data available.</p>}
            {LEAD_STAGES.map((stage) => {
              const value = metrics.stages[stage];
              const percent = metrics.total ? (value / metrics.total) * 100 : 0;
              return (
                <button key={stage} type="button" onClick={() => { clearFilters(); setStatusFilter(stage); setTab("crm"); }} className="group block w-full rounded-lg px-2 py-1 text-left hover:bg-[#F7F3EA]">
                  <span className="flex justify-between items-center text-sm text-[#4A1025]"><span className="capitalize">{stage}</span><span>{value}</span></span>
                  <span className="mt-1 block h-2 rounded-full bg-[#C8A46A]/20"><span className="block h-full rounded-full bg-[#4A1025]" style={{ width: `${percent}%` }} /></span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
