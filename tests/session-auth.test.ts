import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isConfigured: vi.fn<() => boolean>(),
  createClient: vi.fn(),
  cookies: vi.fn(),
  getLocalStore: vi.fn(),
}));

vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: mocks.isConfigured }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: mocks.createClient }));
vi.mock("next/headers", () => ({ cookies: mocks.cookies }));
vi.mock("@/lib/data/local-store", () => ({ getLocalStore: mocks.getLocalStore }));

import { getCurrentSession } from "@/lib/auth/session";

function fakeClient(roleRows: unknown, roleError: unknown = null, membershipError: unknown = null) {
  mocks.createClient.mockResolvedValue({
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: "test-user" } }, error: null }) },
    from: (table: string) => ({
      select: () => ({
        eq: () => table === "profiles"
          ? { single: async () => ({
              data: { id: "test-user", full_name: "Synthetic User", email: "test@example.invalid", account_status: "active", created_at: "2026-01-01" },
              error: null,
            }) }
          : Promise.resolve(table === "user_roles"
            ? { data: roleRows, error: roleError }
            : { data: [], error: membershipError }),
      }),
    }),
  });
}

describe("server session authorization", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.isConfigured.mockReturnValue(true);
    vi.stubEnv("NODE_ENV", "production");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("fails closed if production is missing Supabase configuration", async () => {
    mocks.isConfigured.mockReturnValue(false);
    expect(await getCurrentSession()).toBeNull();
    expect(mocks.cookies).not.toHaveBeenCalled();
  });

  it("never invents the customer role if the role query failed", async () => {
    fakeClient(null, { message: "unavailable" });
    expect(await getCurrentSession()).toBeNull();
  });

  it("rejects an account without an explicit valid role", async () => {
    fakeClient([]);
    expect(await getCurrentSession()).toBeNull();
    fakeClient([{ role: "unexpected" }]);
    expect(await getCurrentSession()).toBeNull();
  });

  it("rejects membership query failure rather than pretending memberships are empty", async () => {
    fakeClient([{ role: "customer" }], null, { message: "unavailable" });
    expect(await getCurrentSession()).toBeNull();
  });

  it("preserves an explicitly authorized confirmed customer", async () => {
    fakeClient([{ role: "customer" }]);
    expect(await getCurrentSession()).toMatchObject({ mode: "supabase", roles: ["customer"], businessMemberships: [] });
    expect(mocks.getLocalStore).not.toHaveBeenCalled();
  });
});
