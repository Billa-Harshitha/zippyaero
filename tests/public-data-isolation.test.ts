import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isConfigured: vi.fn<() => boolean>(),
  createClient: vi.fn(),
  getLocalStore: vi.fn(),
}));

vi.mock("@/lib/supabase/env", () => ({ isSupabaseConfigured: mocks.isConfigured }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: mocks.createClient }));
vi.mock("@/lib/data/local-store", () => ({ getLocalStore: mocks.getLocalStore }));

import {
  getPublicPortfolio,
  getPublicPricingPackages,
  getPublicServices,
  getPublicTemplates,
} from "@/lib/data/repository";

const getters = [getPublicServices, getPublicPricingPackages, getPublicPortfolio, getPublicTemplates];

function mockQuery(data: unknown, error: unknown = null) {
  const order = vi.fn().mockResolvedValue({ data, error });
  mocks.createClient.mockResolvedValue({
    from: vi.fn(() => ({ select: vi.fn(() => ({ eq: vi.fn(() => ({ order })) })) })),
  });
}

describe("public data isolation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ZIPPYAERO_PUBLIC_PREVIEW", "false");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("returns no seed catalog by default when production is unconfigured", async () => {
    mocks.isConfigured.mockReturnValue(false);
    for (const get of getters) expect(await get()).toEqual([]);
    expect(mocks.getLocalStore).not.toHaveBeenCalled();
  });

  it("public preview only loads immutable services and explicitly sample projects, never prices", async () => {
    mocks.isConfigured.mockReturnValue(false);
    vi.stubEnv("ZIPPYAERO_PUBLIC_PREVIEW", "true");
    expect((await getPublicServices()).length).toBeGreaterThan(0);
    expect((await getPublicTemplates()).length).toBeGreaterThan(0);
    const portfolio = await getPublicPortfolio();
    expect(portfolio.length).toBeGreaterThan(0);
    expect(portfolio.every((p) => p.isDemonstration)).toBe(true);
    expect(await getPublicPricingPackages()).toEqual([]);
    expect(mocks.getLocalStore).not.toHaveBeenCalled();
  });

  it("does not substitute local fixtures for deliberately empty live tables", async () => {
    mocks.isConfigured.mockReturnValue(true);
    vi.stubEnv("ZIPPYAERO_PUBLIC_PREVIEW", "true");
    mockQuery([]);
    for (const get of getters) expect(await get()).toEqual([]);
    expect(mocks.getLocalStore).not.toHaveBeenCalled();
  });

  it("does not substitute local fixtures if live queries return errors", async () => {
    mocks.isConfigured.mockReturnValue(true);
    vi.stubEnv("ZIPPYAERO_PUBLIC_PREVIEW", "true");
    mockQuery(null, { message: "unavailable" });
    for (const get of getters) expect(await get()).toEqual([]);
    expect(mocks.getLocalStore).not.toHaveBeenCalled();
  });

  it("does not substitute fixtures when the configured client cannot initialize", async () => {
    mocks.isConfigured.mockReturnValue(true);
    mocks.createClient.mockResolvedValue(null);
    for (const get of getters) expect(await get()).toEqual([]);
    expect(mocks.getLocalStore).not.toHaveBeenCalled();
  });

  it("preserves intentionally enabled local development sandbox only", async () => {
    vi.stubEnv("NODE_ENV", "development");
    mocks.isConfigured.mockReturnValue(false);
    mocks.getLocalStore.mockReturnValue({
      services: [{ id: "sandbox-service", isActive: true }],
      pricingPackages: [],
      portfolioProjects: [],
      templates: [],
    });
    expect(await getPublicServices()).toEqual([{ id: "sandbox-service", isActive: true }]);
  });
});
