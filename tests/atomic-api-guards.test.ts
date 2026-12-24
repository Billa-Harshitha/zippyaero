import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  getCurrentSession: vi.fn(),
  createSupabaseAdminClient: vi.fn(),
  createSupabaseServerClient: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getCurrentSession: mocks.getCurrentSession, publicSessionUser: (u: unknown) => u }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: mocks.createSupabaseAdminClient }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: mocks.createSupabaseServerClient }));
import { PATCH as rolePatch } from "@/app/api/admin/roles/route";
import { PATCH as markRead } from "@/app/api/notifications/route";
import { POST as ticketPost } from "@/app/api/tickets/route";
import { POST as leadConvert } from "@/app/api/admin/leads/[id]/convert/route";

const jsonRequest = (path: string, method: string, payload: unknown) =>
  new Request(`https://test.invalid${path}`, { method, body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } });
const roleRequest = (payload: unknown) => rolePatch(jsonRequest("/api/admin/roles", "PATCH", payload));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCurrentSession.mockResolvedValue({ mode: "supabase", user: { id: "actor", fullName: "Synthetic User" }, roles: ["super_admin"], businessMemberships: [] });
});

describe("atomic mutation routes refuse unsafe fallbacks", () => {
  it("blocks self-suspension and non-super-admins before client creation", async () => {
    expect((await roleRequest({ targetUserId: "actor", roles: ["super_admin"], accountStatus: "suspended" })).status).toBe(400);
    mocks.getCurrentSession.mockResolvedValueOnce({ mode: "supabase", user: { id: "actor" }, roles: ["admin"], businessMemberships: [] });
    expect((await roleRequest({ targetUserId: "target", roles: ["staff"] })).status).toBe(403);
    expect(mocks.createSupabaseAdminClient).not.toHaveBeenCalled();
  });
  it("offers no destructive fallback if the new atomic role RPC is missing", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: { message: "synthetic provider detail" } });
    const from = vi.fn();
    mocks.createSupabaseAdminClient.mockReturnValue({ rpc, from });
    const res = await roleRequest({ targetUserId: "target", roles: ["staff"] });
    expect(res.status).toBe(503);
    expect((await res.json()).error).not.toContain("synthetic provider detail");
    expect(rpc).toHaveBeenCalledWith("replace_user_roles_atomic", expect.objectContaining({ p_actor_id: "actor", p_target_id: "target", p_roles: ["staff"] }));
    expect(from).not.toHaveBeenCalled();
  });
  it("ticket success requires atomic RPC result; no partial insert on older schema", async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: null, error: { message: "unavailable" } }).mockResolvedValueOnce({ data: { id: "synthetic-ticket" }, error: null });
    const from = vi.fn();
    mocks.createSupabaseServerClient.mockResolvedValue({ rpc, from });
    const payload = { businessId: "synthetic-biz", subject: "Synthetic issue", message: "Synthetic test text only." };
    const call = () => ticketPost(jsonRequest("/api/tickets", "POST", payload));
    expect((await call()).status).toBe(503);
    expect((await call()).status).toBe(201);
    expect(from).not.toHaveBeenCalled();
  });
  it("does not claim a notification was read if no record was updated", async () => {
    const builder = { eq: vi.fn(), select: vi.fn(), maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }) };
    builder.eq.mockReturnValue(builder);
    builder.select.mockReturnValue(builder);
    mocks.createSupabaseServerClient.mockResolvedValue({ from: () => ({ update: () => builder }) });
    expect((await markRead(jsonRequest("/api/notifications", "PATCH", { notificationId: "synthetic" }))).status).toBe(404);
  });
  it("malformed conversion JSON is rejected without mutation", async () => {
    const res = await leadConvert(new Request("https://test.invalid/api/admin/leads/synthetic/convert", {
      method: "POST", body: "{invalid", headers: { "Content-Type": "application/json" }
    }), { params: Promise.resolve({ id: "synthetic" }) });
    expect(res.status).toBe(400);
    expect(mocks.createSupabaseAdminClient).not.toHaveBeenCalled();
  });
});
