import { describe, expect, it } from "vitest";
import {
  addSampleRecord, adjustDemoAssignment, advanceDemoWorkspace, createSampleRecords, DEMO_RECORD_LIMIT, filterDemoRecords, getAvailableDemoSlots, getDemoMetrics, INDUSTRIES, isDemoIndustry, WORKFLOWS,
} from "@/lib/demo/industry-workflows";

describe("Industry demo operations and traceable metrics", () => {
  it.each(INDUSTRIES)("metric filters return the exact contributing records for %s", (id) => {
    let records = createSampleRecords(id);
    records = addSampleRecord(id, records);
    const newId = records.at(-1)!.id;
    records = advanceDemoWorkspace(id, records, newId);
    const metrics = getDemoMetrics(records);
    expect(filterDemoRecords(records, "all", "")).toHaveLength(metrics.total);
    expect(filterDemoRecords(records, "reviewed", "")).toHaveLength(metrics.reviewed);
    expect(filterDemoRecords(records, "scheduled", "")).toHaveLength(metrics.scheduled);
    expect(filterDemoRecords(records, "completed", "")).toHaveLength(metrics.resolved);
    expect(metrics.stageCounts.reduce((sum, item) => sum + item, 0)).toBe(metrics.total);
    expect(filterDemoRecords(records, "1", "")).toHaveLength(metrics.stageCounts[1]);
  });

  it("adds sample data without mutating fixtures, uses unique IDs, and enforces the workspace cap", () => {
    const id = "real-estate";
    const original = createSampleRecords(id);
    let records = original;
    for (let index = 0; index < 20; index++) records = addSampleRecord(id, records);
    expect(records).toHaveLength(DEMO_RECORD_LIMIT);
    expect(new Set(records.map((record) => record.id)).size).toBe(DEMO_RECORD_LIMIT);
    expect(records.at(-1)?.stage).toBe(0);
    expect(original).toHaveLength(5);
    expect(addSampleRecord(id, records)).toBe(records);
  });

  it.each(INDUSTRIES)("excludes active team-member slot conflicts for %s, releases them on completion", (id) => {
    const workflow = WORKFLOWS[id];
    let records = createSampleRecords(id);
    const scheduled = records.find((record) => record.stage === 3)!;
    const target = records[0].id;
    records = advanceDemoWorkspace(id, records, target);
    records = advanceDemoWorkspace(id, records, target, scheduled.owner!);
    expect(getAvailableDemoSlots(id, records, target, scheduled.owner!)).not.toContain(scheduled.appointment);
    expect(advanceDemoWorkspace(id, records, target, scheduled.appointment!)).toBe(records);
    records = advanceDemoWorkspace(id, records, scheduled.id);
    expect(getAvailableDemoSlots(id, records, target, scheduled.owner!)).toContain(scheduled.appointment);
    records = advanceDemoWorkspace(id, records, target, scheduled.appointment!);
    expect(records.find((record) => record.id === target)?.stage).toBe(3);
    expect(workflow.scheduleOptions).toContain(scheduled.appointment);
  });

  it("supports a scheduled revision and handoff without changing status; blocks double-bookings and invalid plan changes", () => {
    const id = "real-estate";
    const workflow = WORKFLOWS[id];
    let records = createSampleRecords(id);
    const scheduled = records.find((record) => record.stage === 3)!;
    const target = records.find((record) => record.stage === 2)!;
    records = advanceDemoWorkspace(id, records, target.id, workflow.scheduleOptions[1]);
    expect(adjustDemoAssignment(id, records, target.id, scheduled.owner!, scheduled.appointment)).toBe(records);
    const updated = adjustDemoAssignment(id, records, target.id, scheduled.owner!, workflow.scheduleOptions[2]);
    const record = updated.find((item) => item.id === target.id)!;
    expect(record.stage).toBe(3);
    expect(record.owner).toBe(scheduled.owner);
    expect(record.appointment).toBe(workflow.scheduleOptions[2]);
    expect(record.timeline.at(-1)).toContain("Sample slot changed");
    expect(adjustDemoAssignment(id, updated, target.id, "", workflow.scheduleOptions[0])).toBe(updated);
    expect(adjustDemoAssignment(id, updated, records[0].id, workflow.owners[0], null)).toBe(updated);
  });

  it("returns nothing when the search and metric filter have no shared records", () => {
    expect(filterDemoRecords(createSampleRecords("healthcare"), "completed", "Request 001")).toEqual([]);
  });

  it("accepts only the four known industry route parameters", () => {
    for (const id of INDUSTRIES) expect(isDemoIndustry(id)).toBe(true);
    for (const value of ["unknown", undefined, ["real-estate"], "", "../login"]) expect(isDemoIndustry(value)).toBe(false);
  });
});
