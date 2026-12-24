import { describe, expect, it } from "vitest";
import { crmMetrics, filterCrmLeads, followUpInputValue, followUpIsoValue, followUpState } from "@/lib/data/crm-metrics";
import { LeadUpdateSchema } from "@/lib/validation/schemas";
import type { LeadRecord } from "@/types/domain";

const now = Date.parse("2026-12-24T12:00:00.000Z");
const lead = (id: string, overrides: Partial<LeadRecord> = {}): LeadRecord => ({
  id, fullName: "Synthetic customer " + id, email: "demo@example.invalid",
  industry: "construction", requiredService: "CRM", projectDescription: "Synthetic demo only",
  enquirySource: "admin_manual", status: "new", consentGiven: true,
  createdAt: "2026-12-20T12:00:00.000Z", updatedAt: "2026-12-20T12:00:00.000Z",
  ...overrides,
});
const leads = [
  lead("a", { nextFollowUpAt: "2026-12-24T12:00:00.000Z", assignedTo: "staff" }),
  lead("b", { status: "qualified", nextFollowUpAt: "2026-12-25T12:00:00.000Z" }),
  lead("c"),
  lead("d", { status: "converted", nextFollowUpAt: "2026-12-20T12:00:00.000Z" }),
  lead("e", { status: "lost" }),
];

describe("CRM metrics and filters", () => {
  it("counts each stage and excludes closed leads from active follow-up and ownership queues", () => {
    expect(crmMetrics(leads, now)).toMatchObject({
      total: 5, open: 3, closed: 2, due: 1, unscheduled: 1, upcoming: 1, unassigned: 2,
      closedWinRate: 50, stages: { new: 2, qualified: 1, converted: 1, lost: 1 },
    });
    expect(crmMetrics([], now).closedWinRate).toBeNull();
  });

  it("finds due leads and combines filters without changing source records", () => {
    expect(filterCrmLeads(leads, { search: "crm", status: "new", assignee: "staff", queue: "due" }, now).map((l) => l.id)).toEqual(["a"]);
    expect(filterCrmLeads(leads, { search: "", status: "all", assignee: "unassigned", queue: "open" }, now).map((l) => l.id)).toEqual(["b", "c"]);
    expect(followUpState(lead("x", { nextFollowUpAt: "invalid" }), now)).toBe("unscheduled");
    expect(followUpState(leads[3], now)).toBe("closed");
  });

  it("round-trips follow-up timestamps as explicit UTC, including invalid/cleared values", () => {
    expect(followUpInputValue("2026-12-24T17:30:00+05:30")).toBe("2026-12-24T12:00");
    expect(followUpIsoValue("2026-12-24T12:00")).toBe("2026-12-24T12:00:00.000Z");
    expect(followUpIsoValue("2026-02-31T12:00")).toBeNull();
    expect(followUpIsoValue("")).toBeNull();
    expect(LeadUpdateSchema.safeParse({ nextFollowUpAt: "invalid" }).success).toBe(false);
    expect(LeadUpdateSchema.safeParse({ nextFollowUpAt: "2026-12-24T12:00:00.000Z" }).success).toBe(true);
    expect(LeadUpdateSchema.safeParse({ nextFollowUpAt: null }).success).toBe(true);
  });
});
