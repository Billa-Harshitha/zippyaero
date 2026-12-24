import { describe, expect, it } from "vitest";
import { advanceRecord, createSampleRecords, getDemoMetrics, INDUSTRIES, WORKFLOWS } from "@/lib/demo/industry-workflows";

describe("Public fictional industry workflows", () => {
  it.each(INDUSTRIES)("works from intake to completion for %s", (id) => {
    const original = createSampleRecords(id)[0];
    const qualified = advanceRecord(id, original);
    const assigned = advanceRecord(id, qualified, WORKFLOWS[id].owners[0]);
    const booked = advanceRecord(id, assigned, WORKFLOWS[id].scheduleOptions[1]);
    const completed = advanceRecord(id, booked);
    expect(original.stage).toBe(0);
    expect(completed.stage).toBe(4);
    expect(completed.owner).toBe(WORKFLOWS[id].owners[0]);
    expect(completed.appointment).toBe(WORKFLOWS[id].scheduleOptions[1]);
    expect(completed.timeline).toHaveLength(5);
    expect(advanceRecord(id, completed)).toBe(completed);
  });

  it("requires a valid fictional assignee and appointment slot", () => {
    const industry = "real-estate";
    const qualified = advanceRecord(industry, createSampleRecords(industry)[0]);
    expect(advanceRecord(industry, qualified)).toBe(qualified);
    expect(advanceRecord(industry, qualified, "Unknown account")).toBe(qualified);
    const assigned = advanceRecord(industry, qualified, WORKFLOWS[industry].owners[0]);
    expect(advanceRecord(industry, assigned, "Unknown time")).toBe(assigned);
  });

  it("recalculates pipeline counts after changing a record, without altering the initial fixture", () => {
    const id = "real-estate";
    const initial = createSampleRecords(id);
    const updated = initial.map((record, index) => index === 0 ? advanceRecord(id, record) : record);
    expect(getDemoMetrics(initial)).toEqual({ total: 5, reviewed: 4, scheduled: 1, resolved: 1, stageCounts: [1, 1, 1, 1, 1] });
    expect(getDemoMetrics(updated)).toEqual({ total: 5, reviewed: 5, scheduled: 1, resolved: 1, stageCounts: [0, 2, 1, 1, 1] });
    expect(createSampleRecords(id)[0].stage).toBe(0);
  });
});
