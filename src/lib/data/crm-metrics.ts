import type { LeadRecord, LeadStatus } from "@/types/domain";

export const LEAD_STAGES = ["new", "contacted", "qualified", "proposal", "negotiation", "converted", "lost"] as const satisfies readonly LeadStatus[];

export type LeadQueue = "all" | "open" | "due" | "unscheduled" | "upcoming";
export type CrmFilters = { search: string; status: LeadStatus | "all"; assignee: string; queue: LeadQueue };
export type FollowUpState = Exclude<LeadQueue, "all" | "open"> | "closed";

export function followUpState(lead: LeadRecord, now: number): FollowUpState {
  if (lead.status === "converted" || lead.status === "lost") return "closed";
  const timestamp = lead.nextFollowUpAt ? Date.parse(lead.nextFollowUpAt) : NaN;
  if (!Number.isFinite(timestamp)) return "unscheduled";
  return timestamp <= now ? "due" : "upcoming";
}

/** Use one common reference time for metrics and filters to ensure their counts agree. */
export function crmMetrics(leads: readonly LeadRecord[], now: number) {
  const stages = Object.fromEntries(LEAD_STAGES.map((status) => [status, 0])) as Record<LeadStatus, number>;
  let due = 0, unscheduled = 0, upcoming = 0, unassigned = 0;
  for (const lead of leads) {
    stages[lead.status]++;
    const followUp = followUpState(lead, now);
    if (followUp === "closed") continue;
    if (!lead.assignedTo) unassigned++;
    if (followUp === "due") due++;
    if (followUp === "unscheduled") unscheduled++;
    if (followUp === "upcoming") upcoming++;
  }
  const open = leads.length - stages.converted - stages.lost;
  const closed = stages.converted + stages.lost;
  return {
    total: leads.length, open, closed, due, unscheduled, upcoming, unassigned, stages,
    closedWinRate: closed ? Math.round(stages.converted * 100 / closed) : null,
  };
}

export function filterCrmLeads(leads: readonly LeadRecord[], filters: CrmFilters, now: number) {
  const query = filters.search.trim().toLowerCase();
  return leads.filter((lead) =>
    (filters.status === "all" || lead.status === filters.status) &&
    (filters.assignee === "all" || (filters.assignee === "unassigned" ? !lead.assignedTo : lead.assignedTo === filters.assignee)) &&
    (filters.queue === "all" || (filters.queue === "open" ? followUpState(lead, now) !== "closed" : followUpState(lead, now) === filters.queue)) &&
    (!query || [lead.fullName, lead.email, lead.phone, lead.businessName, lead.requiredService, lead.industry].some((value) =>
      value?.toLowerCase().includes(query))),
  );
}

/** Keep the editor intentionally UTC so values do not change with a browser's time zone. */
export function followUpInputValue(timestamp?: string): string {
  const date = timestamp ? new Date(timestamp) : null;
  return date && Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 16) : "";
}

export function followUpIsoValue(input: string): string | null {
  if (!input) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) return null;
  const date = new Date(input + ":00.000Z");
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 16) !== input) return null;
  return date.toISOString();
}
