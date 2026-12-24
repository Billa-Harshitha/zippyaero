"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileText, FolderKanban, LifeBuoy, MessageSquare, Upload } from "lucide-react";
import { MAX_PROJECT_FILE_BYTES, PROJECT_FILE_LIMIT_LABEL } from "@/lib/security/upload-limits";
import type {
  BusinessRecord,
  ProjectFile,
  ProjectMilestone,
  ProjectRecord,
  ProjectTask,
  ProjectUpdate,
  SupportTicket,
  TicketMessage,
} from "@/types/domain";

export function PortalClient({
  businesses,
  projects,
  milestones,
  tasks,
  updates,
  files,
  tickets,
  ticketMessages,
  canMutate,
}: {
  businesses: BusinessRecord[];
  projects: ProjectRecord[];
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  updates: ProjectUpdate[];
  files: ProjectFile[];
  tickets: SupportTicket[];
  ticketMessages: TicketMessage[];
  canMutate: boolean;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [ticketMsg, setTicketMsg] = useState("");
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File | null>>({});

  async function decideMilestone(id: string, decision: "approved" | "revision_requested") {
    setFeedback(null);
    const res = await fetch(`/api/milestones/${id}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        feedback: decision === "revision_requested"
          ? "Client requested revision via Customer Portal"
          : "Approved via Customer Portal",
      }),
    });
    const json = await res.json();
    setFeedback(res.ok ? `Milestone marked ${decision}.` : json.error ?? "Action failed.");
    if (res.ok) router.refresh();
  }

  async function createTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!businesses[0]) return;
    setFeedback(null);
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        businessId: businesses[0].id,
        projectId: projects[0]?.id,
        subject,
        category: "general",
        priority: "medium",
        message: ticketMsg,
      }),
    });
    const json = await res.json();
    setFeedback(res.ok ? `Ticket ${json.ticket?.ticketNumber ?? ""} created.` : json.error ?? "Failed to create ticket.");
    if (res.ok) {
      setSubject("");
      setTicketMsg("");
      router.refresh();
    }
  }

  async function replyTicket(ticketId: string) {
    const body = replyText[ticketId]?.trim();
    if (!body) return;
    const res = await fetch(`/api/tickets/${ticketId}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, isInternal: false }),
    });
    if (res.ok) {
      setReplyText((previous) => ({ ...previous, [ticketId]: "" }));
      router.refresh();
    }
  }

  async function uploadSafeFile(projectId: string) {
    const selectedFile = selectedFiles[projectId];
    if (!selectedFile) return;
    if (selectedFile.size > MAX_PROJECT_FILE_BYTES) {
      setFeedback(`Choose a file smaller than ${PROJECT_FILE_LIMIT_LABEL}.`);
      return;
    }
    setFeedback(null);
    const form = new FormData();
    form.set("file", selectedFile);
    form.set("visibility", "shared_with_client");
    const res = await fetch(`/api/projects/${projectId}/files`, { method: "POST", body: form });
    const json = await res.json();
    setFeedback(res.ok ? `Private file uploaded (${json.file?.fileName}).` : json.error ?? "File upload failed.");
    if (res.ok) {
      setSelectedFiles((previous) => ({ ...previous, [projectId]: null }));
      router.refresh();
    }
  }

  const firstProject = projects[0];
  const allMilestones = firstProject ? milestones.filter((item) => item.projectId === firstProject.id) : [];
  const allTasks = firstProject ? tasks.filter((item) => item.projectId === firstProject.id) : [];
  const allUpdates = firstProject ? updates.filter((item) => item.projectId === firstProject.id) : [];
  const allFiles = firstProject ? files.filter((item) => item.projectId === firstProject.id) : [];

  return (
    <div className="space-y-6">
      {feedback && (
        <div className="border-l-2 border-[#C8A46A] bg-[#FBF8F1] px-4 py-3 text-xs text-[#4A1025]" role="status">
          {feedback}
        </div>
      )}

      <section className="overflow-hidden border border-[#4A1025]/10 bg-[#4A1025] text-[#F7F3EA]">
        <div className="grid gap-8 px-5 py-6 sm:px-7 lg:grid-cols-[1fr_320px] lg:items-end lg:px-8 lg:py-8">
          <div>
            <p className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[#C8A46A]">Private client workspace</p>
            <h1 className="mt-3 max-w-2xl font-heading text-3xl leading-[0.95] tracking-[-0.04em] sm:text-5xl">
              {businesses[0]?.name ?? "Your organization"}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#DCCFD1]">
              Review progress, approve milestones and keep project communication in one secure place.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-px border border-white/10 bg-white/10">
            <div className="bg-[#4A1025] px-4 py-4">
              <p className="font-mono-tech text-[9px] uppercase text-[#C8A46A]">Projects</p>
              <p className="mt-2 font-heading text-3xl">{projects.length}</p>
            </div>
            <div className="bg-[#4A1025] px-4 py-4">
              <p className="font-mono-tech text-[9px] uppercase text-[#C8A46A]">Tickets</p>
              <p className="mt-2 font-heading text-3xl">{tickets.length}</p>
            </div>
          </div>
        </div>
      </section>

      {firstProject ? (
        <section className="grid gap-6 xl:grid-cols-[1fr_320px]">
          <div className="border border-[#1B1718]/10 bg-[#FBF8F1]">
            <div className="grid gap-5 px-5 py-6 sm:px-7 lg:grid-cols-[1fr_180px] lg:items-end">
              <div>
                <p className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[#6F1D3B]">{firstProject.projectCode}</p>
                <h2 className="mt-2 font-heading text-2xl leading-tight tracking-[-0.04em] sm:text-4xl">{firstProject.title}</h2>
                {firstProject.description && <p className="mt-3 max-w-2xl text-sm leading-6 text-[#70666A]">{firstProject.description}</p>}
              </div>
              <div className="text-left lg:text-right">
                <p className="font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#70666A]">{firstProject.status.replace("_", " ")}</p>
                <p className="mt-1 font-heading text-3xl text-[#4A1025]">{firstProject.progressPct}%</p>
              </div>
            </div>
            <div className="h-1.5 bg-[#E8E1D4]">
              <div className="h-full bg-[#C8A46A]" style={{ width: `${firstProject.progressPct}%` }} />
            </div>

            <div className="grid gap-8 px-5 py-7 sm:px-7 lg:grid-cols-[1.05fr_0.95fr]">
              <div>
                <div className="mb-5 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#6F1D3B]" />
                  <h3 className="font-heading text-lg font-semibold">Milestones</h3>
                </div>
                <div className="relative space-y-0 border-l border-[#1B1718]/15 pl-5">
                  {allMilestones.map((milestone) => (
                    <div key={milestone.id} className="relative pb-6 last:pb-0">
                      <span className={`absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-[#FBF8F1] ${milestone.status === "approved" ? "bg-[#C8A46A]" : milestone.status === "ready_for_review" ? "bg-[#6F1D3B]" : "bg-[#DCCFD1]"}`} />
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-heading text-sm font-semibold">{milestone.title}</p>
                          {milestone.description && <p className="mt-1 max-w-md text-xs leading-5 text-[#70666A]">{milestone.description}</p>}
                        </div>
                        <span className="font-mono-tech text-[9px] uppercase text-[#6F1D3B]">{milestone.status.replace("_", " ")}</span>
                      </div>
                      {canMutate && milestone.status === "ready_for_review" && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => decideMilestone(milestone.id, "approved")} className="rounded-full bg-[#4A1025] px-4 py-2 text-xs font-semibold text-[#F7F3EA]">Approve</button>
                          <button type="button" onClick={() => decideMilestone(milestone.id, "revision_requested")} className="rounded-full border border-[#1B1718]/20 px-4 py-2 text-xs font-semibold">Request revision</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-5 flex items-center gap-2">
                  <FolderKanban className="h-4 w-4 text-[#6F1D3B]" />
                  <h3 className="font-heading text-lg font-semibold">Task progress</h3>
                </div>
                <div className="space-y-2">
                  {allTasks.map((task) => (
                    <div key={task.id} className="border-b border-[#1B1718]/10 py-3 last:border-b-0">
                      <div className="flex items-start justify-between gap-3">
                        <p className="max-w-[240px] text-sm">{task.title}</p>
                        <span className="shrink-0 font-mono-tech text-[9px] uppercase text-[#6F1D3B]">{task.status.replace("_", " ")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="border border-[#1B1718]/10 bg-[#FBF8F1] p-5">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#6F1D3B]" />
                <h3 className="font-heading text-lg font-semibold">Documents</h3>
              </div>
              <div className="mt-4 space-y-2">
                {allFiles.map((file) => (
                  <a key={file.id} href={`/api/projects/${firstProject.id}/files?fileId=${encodeURIComponent(file.id)}`} download className="flex items-center justify-between border-b border-[#1B1718]/10 py-3 text-xs hover:text-[#6F1D3B]">
                    <span className="max-w-[170px] truncate">{file.fileName}</span>
                    <span className="font-mono-tech text-[9px] text-[#70666A]">{Math.round(file.sizeBytes / 1024)} KB</span>
                  </a>
                ))}
              </div>
              {canMutate && (
                <div className="mt-4 border-t border-[#1B1718]/10 pt-4">
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt" onChange={(event) => setSelectedFiles((previous) => ({ ...previous, [firstProject.id]: event.target.files?.[0] ?? null }))} className="block w-full text-xs file:mr-2 file:rounded-full file:border-0 file:bg-[#E8E1D4] file:px-3 file:py-2 file:text-xs file:text-[#1B1718]" />
                  <p className="mt-2 text-xs text-[#70666A]">Private documents only. Limit: {PROJECT_FILE_LIMIT_LABEL} per file.</p>
                  <button type="button" onClick={() => uploadSafeFile(firstProject.id)} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#4A1025] px-4 py-2.5 text-xs font-semibold text-[#F7F3EA]"><Upload className="h-4 w-4" />Upload document</button>
                </div>
              )}
            </div>

            {allUpdates.length > 0 && (
              <div className="border border-[#1B1718]/10 bg-[#FBF8F1] p-5">
                <p className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#6F1D3B]">Latest update</p>
                {allUpdates.slice(0, 2).map((update) => (
                  <div key={update.id} className="mt-4 border-t border-[#1B1718]/10 pt-4 first:border-t-0 first:pt-0">
                    <p className="text-sm font-semibold">{update.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#70666A]">{update.body}</p>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </section>
      ) : (
        <section className="border border-[#1B1718]/10 bg-[#FBF8F1] px-5 py-10 text-center">
          <p className="font-heading text-xl">No active project is linked yet</p>
          <p className="mt-2 text-sm text-[#70666A]">Your project workspace will appear after onboarding.</p>
        </section>
      )}

      <section className="grid gap-6 xl:grid-cols-[360px_1fr]">
        {canMutate && businesses[0] && (
          <form onSubmit={createTicket} className="border border-[#1B1718]/10 bg-[#FBF8F1] p-5">
            <div className="flex items-center gap-2"><LifeBuoy className="h-4 w-4 text-[#6F1D3B]" /><h3 className="font-heading text-lg font-semibold">New support request</h3></div>
            <input required minLength={4} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Request subject" className="mt-5 min-h-11 w-full border border-[#1B1718]/15 bg-[#F7F3EA] px-3 text-sm" />
            <textarea required minLength={10} rows={4} value={ticketMsg} onChange={(event) => setTicketMsg(event.target.value)} placeholder="Describe the request..." className="mt-3 w-full border border-[#1B1718]/15 bg-[#F7F3EA] px-3 py-3 text-sm" />
            <button type="submit" className="mt-3 min-h-11 w-full rounded-full bg-[#4A1025] px-4 text-sm font-semibold text-[#F7F3EA]">Submit request</button>
          </form>
        )}
        <div className="border border-[#1B1718]/10 bg-[#FBF8F1] p-5">
          <div className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-[#6F1D3B]" /><h3 className="font-heading text-lg font-semibold">Support conversations</h3></div>
          <div className="mt-5 space-y-3">
            {tickets.map((ticket) => {
              const messages = ticketMessages.filter((message) => message.ticketId === ticket.id && !message.isInternal);
              return (
                <div key={ticket.id} className="border-t border-[#1B1718]/10 pt-4">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-mono-tech text-[9px] text-[#6F1D3B]">{ticket.ticketNumber}</p><p className="mt-1 text-sm font-semibold">{ticket.subject}</p></div><span className="font-mono-tech text-[9px] uppercase text-[#70666A]">{ticket.status.replace("_", " ")}</span></div>
                  {messages.map((message) => <p key={message.id} className="mt-3 border-l-2 border-[#C8A46A] pl-3 text-xs leading-5 text-[#70666A]"><span className="font-semibold text-[#1B1718]">{message.senderName}:</span> {message.body}</p>)}
                  {canMutate && (
                    <div className="mt-3 flex gap-2">
                      <input value={replyText[ticket.id] ?? ""} onChange={(event) => setReplyText((previous) => ({ ...previous, [ticket.id]: event.target.value }))} placeholder="Reply..." className="min-h-11 min-w-0 flex-1 border border-[#1B1718]/15 bg-[#F7F3EA] px-3 text-xs" />
                      <button type="button" onClick={() => replyTicket(ticket.id)} className="min-h-11 rounded-full border border-[#1B1718]/20 px-4 text-xs font-semibold">Send</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
