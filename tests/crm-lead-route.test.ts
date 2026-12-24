import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentSession, createSupabaseServerClient } = vi.hoisted(() => ({
  getCurrentSession: vi.fn(), createSupabaseServerClient: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getCurrentSession }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient }));

import { PATCH } from "@/app/api/admin/leads/[id]/route";

const call = (payload: unknown) =>
  PATCH(new Request("http://localhost/api/admin/leads/test", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }), { params: Promise.resolve({ id: "test" }) });

function mockDb({ visible = true, updated = true, noteError = false } = {}) {
  const lookup = { eq: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: visible ? { id: "test" } : null, error: null }) };
  lookup.eq.mockReturnValue(lookup);
  const update = { eq: vi.fn(), select: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: updated ? { id: "test" } : null, error: null }) };
  update.eq.mockReturnValue(update); update.select.mockReturnValue(update);
  const insert = vi.fn().mockResolvedValue({ error: noteError ? { message: "synthetic insert failure" } : null });
  const updateLead = vi.fn().mockReturnValue(update);
  const db = { from: vi.fn((table) => table === "leads" ? { select: vi.fn().mockReturnValue(lookup), update: updateLead } : { insert }) };
  createSupabaseServerClient.mockResolvedValue(db);
  return { db, lookup, update, insert, updateLead };
}

describe("Lead PATCH security and truthful outcomes (mocked DB only)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCurrentSession.mockResolvedValue({ mode: "supabase", roles: ["admin"], user: { id: "admin" } });
  });
  it("rejects anonymous, no-op, combined and invalid timestamp requests", async () => {
    getCurrentSession.mockResolvedValueOnce(null);
    expect((await call({ status: "qualified" })).status).toBe(401);
    expect((await call({})).status).toBe(400);
    expect((await call({ status: "qualified", note: "synthetic" })).status).toBe(400);
    expect((await call({ nextFollowUpAt: "invalid" })).status).toBe(400);
    expect(createSupabaseServerClient).not.toHaveBeenCalled();
  });
  it("rejects staff assignment changes and does not mutate invisible leads", async () => {
    getCurrentSession.mockResolvedValue({ mode: "supabase", roles: ["staff"], user: { id: "staff" } });
    const db = mockDb({ visible: false });
    expect((await call({ assignedTo: "another" })).status).toBe(403);
    expect((await call({ note: "synthetic" })).status).toBe(404);
    expect(db.lookup.eq).toHaveBeenCalledWith("assigned_to", "staff");
    expect(db.insert).not.toHaveBeenCalled();
  });
  it("does not report success for zero-row updates or failed note inserts", async () => {
    mockDb({ updated: false });
    expect((await call({ status: "qualified" })).status).toBe(404);
    mockDb({ noteError: true });
    expect((await call({ note: "synthetic" })).status).toBe(400);
  });
  it("returns success after a verified update or successful note insert", async () => {
    const db = mockDb();
    expect((await call({ nextFollowUpAt: null })).status).toBe(200);
    expect(db.updateLead).toHaveBeenCalledWith({ next_follow_up_at: null });
    expect((await call({ note: "synthetic" })).status).toBe(200);
    expect(db.insert).toHaveBeenCalledWith({ lead_id: "test", author_id: "admin", body: "synthetic" });
  });
});
