import { afterEach, describe, expect, it, vi } from "vitest";
import { operationFailure, readBoundedJson } from "@/lib/server/api-safety";
import { getSupabasePublicKey, getSupabaseUrl } from "@/lib/supabase/env";
import { getSupabaseSecretKey } from "@/lib/supabase/server-env";
import { clearReadinessCacheForTest, getServiceHealth } from "@/lib/server/readiness";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  clearReadinessCacheForTest();
});

const request = (body: string, contentType = "application/json") => new Request("https://test.invalid/api", {
  method: "POST", body, headers: { "Content-Type": contentType }
});
function clearConfiguration() {
  for (const name of [
    "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY", "NEXT_PUBLIC_APP_URL",
    "TURNSTILE_SECRET_KEY", "NEXT_PUBLIC_TURNSTILE_SITE_KEY", "ZIPPYAERO_PUBLIC_PREVIEW"
  ]) vi.stubEnv(name, "");
  vi.stubEnv("NODE_ENV", "production");
}
function mockDatabaseConfiguration() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://database.example.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_synthetic");
  vi.stubEnv("SUPABASE_SECRET_KEY", "sb_secret_synthetic");
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.invalid");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "synthetic-server-only");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "synthetic-public");
}
function status(result: Awaited<ReturnType<typeof readBoundedJson>>) {
  return result.ok ? 200 : result.response.status;
}
describe("bounded and redacted HTTP helpers", () => {
  it("validates media type, UTF-8 and JSON, including actual bytes when length absent", async () => {
    expect(status(await readBoundedJson(request('{"a":1}', "text/plain")))).toBe(415);
    expect(status(await readBoundedJson(request('invalid')))).toBe(400);
    expect(status(await readBoundedJson(request(JSON.stringify({ name: "🚀".repeat(30) })), 64))).toBe(413);
    expect(await readBoundedJson(request('{"a":1}'))).toEqual({ ok: true, data: { a: 1 } });
  });
  it("rejects a declared content length over bound before processing", async () => {
    const req = new Request("https://test.invalid/api", { method: "POST", body: "{}", headers: { "Content-Type": "application/json", "Content-Length": "500" } });
    expect(status(await readBoundedJson(req, 100))).toBe(413);
  });
  it("writes fixed structured log fields and generic public errors", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = operationFailure("db", "ticket.create", "Try later.", 503);
    expect(await res.json()).toEqual({ error: "Try later." });
    const log = JSON.parse(warn.mock.calls[0][0] as string);
    expect(log).toEqual({ level: "warn", category: "db", operation: "ticket.create", outcome: "failed", status: 503 });
  });
});
describe("server credential separation", () => {
  it("rejects elevated key in public config and public key in server config", () => {
    clearConfiguration();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_secret_invalid_public");
    vi.stubEnv("SUPABASE_SECRET_KEY", "sb_publishable_invalid_private");
    expect(getSupabasePublicKey()).toBeNull();
    expect(getSupabaseSecretKey()).toBeNull();
  });
  it("supports isolated public and server key roles and rejects credential URLs", () => {
    clearConfiguration();
    mockDatabaseConfiguration();
    expect(getSupabasePublicKey()).toBe("sb_publishable_synthetic");
    expect(getSupabaseSecretKey()).toBe("sb_secret_synthetic");
    expect(getSupabaseUrl()).toBe("https://database.example.invalid");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://user:password@example.invalid");
    expect(getSupabaseUrl()).toBeNull();
  });
});
describe("liveness versus readiness", () => {
  it("public showcase mode is ready only for its explicitly configured scope, no network", async () => {
    clearConfiguration();
    vi.stubEnv("ZIPPYAERO_PUBLIC_PREVIEW", "true");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await getServiceHealth(true)).toMatchObject({
      status: "ok", mode: "public_showcase", readiness: { status: "ready", scope: "public_showcase_only", publicCatalog: "not_applicable", privateWorkflows: "not_verified" }
    });
    expect(fetchMock).not.toHaveBeenCalled();
    vi.stubEnv("ZIPPYAERO_PUBLIC_PREVIEW", "false");
    expect(await getServiceHealth(true)).toMatchObject({ status: "ok", readiness: { status: "not_ready" } });
  });
  it("configured is not connected; explicit probe only sends public key, read-only and cached", async () => {
    clearConfiguration();
    mockDatabaseConfiguration();
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await getServiceHealth()).toMatchObject({ status: "ok", readiness: { publicCatalog: "not_performed", status: "not_probed" } });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await getServiceHealth(true)).toMatchObject({ readiness: { status: "ready", publicCatalog: "reachable", privateWorkflows: "not_verified" } });
    expect(await getServiceHealth(true)).toMatchObject({ readiness: { publicCatalog: "reachable" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "HEAD", headers: { apikey: "sb_publishable_synthetic" }, redirect: "error" });
    expect(JSON.stringify(fetchMock.mock.calls)).not.toContain("sb_secret_synthetic");
  });
  it("valid structure cannot hide actual failed connectivity or incomplete intake config", async () => {
    clearConfiguration();
    mockDatabaseConfiguration();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 503 })));
    expect(await getServiceHealth(true)).toMatchObject({ status: "ok", readiness: { status: "not_ready", publicCatalog: "unreachable" } });
    clearReadinessCacheForTest();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(await getServiceHealth(true)).toMatchObject({ readiness: { status: "not_ready", publicCatalog: "reachable", leadProtectionConfiguration: "incomplete" } });
  });
});
