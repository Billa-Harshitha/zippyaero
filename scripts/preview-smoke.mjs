/**
 * Built-in Node smoke test for the isolated production showcase.
 * Start a credential-free local production build with ZIPPYAERO_PUBLIC_PREVIEW=true,
 * then run: node scripts/preview-smoke.mjs http://127.0.0.1:3120
 * Intentionally refuses remote hosts: requests include synthetic mutation probes.
 */
import assert from "node:assert/strict";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:3120");
assert.equal(base.protocol, "http:", "Local HTTP only");
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(base.hostname), "Local host only");
assert.equal(base.username + base.password, "", "Do not put credentials in URLs");
assert.equal(base.pathname, "/", "Use the application's origin");
const results = [];
async function request(path, expected, options = {}) {
  const response = await fetch(new URL(path, base), {
    redirect: "manual",
    ...options,
    signal: AbortSignal.timeout(20_000),
  });
  assert.equal(response.status, expected, `${options.method ?? "GET"} ${path}`);
  results.push({ method: options.method ?? "GET", path, status: response.status });
  return response;
}

for (const path of [
  "/", "/about", "/services", "/solutions", "/ai-automation", "/demos", "/products",
  "/work", "/pricing", "/contact", "/help", "/privacy", "/terms",
  "/login", "/register", "/forgot-password", "/reset-password",
]) {
  await request(path, 200);
}
for (const path of ["/admin", "/staff", "/portal", "/super-admin"]) {
  const response = await request(path, 307);
  assert.equal(response.headers.get("location"), "/login", `${path} should redirect to login`);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
}
for (const [path, method] of [
  ["/api/admin/leads", "GET"],
  ["/api/projects", "POST"],
  ["/api/tickets", "POST"],
  ["/api/admin/pricing", "PATCH"],
  ["/api/notifications", "PATCH"],
  ["/api/templates/configs", "POST"],
]) {
  await request(path, 401, method === "GET" ? {} : {
    method, headers: { "Content-Type": "application/json" }, body: "{}",
  });
}
await request("/api/auth/session", 403, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ action: "dev_switch", userId: "usr-admin" }),
});
await request("/api/public/leads", 503, {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    fullName: "Synthetic QA", email: "fixture@example.invalid",
    industry: "healthcare", requiredService: "Custom Business Dashboards",
    projectDescription: "Synthetic test only; no real customer information.",
    consentGiven: true, websiteTrap: "",
  }),
});
const contact = await (await request("/contact", 200)).text();
assert.match(contact, /enquiry form is currently unavailable/i);
const login = await (await request("/login", 200)).text();
assert.match(login, /account access is currently unavailable/i);
assert.doesNotMatch(login, /<input[^>]+type=["']password["']/i);
const demo = await (await request("/demos", 200)).text();
assert.match(demo, /sample data|sample dashboard|fictional/i);
const health = await request("/api/health", 200);
assert.match(health.headers.get("content-type") ?? "", /application\/json/);
const alive = await health.json();
assert.equal(alive.mode, "public_showcase");
const readyResponse = await request("/api/health?check=readiness", 200);
const ready = await readyResponse.json();
assert.equal(ready.readiness.status, "ready");
assert.equal(ready.readiness.scope, "public_showcase_only");
assert.equal(ready.readiness.privateWorkflows, "not_verified");
console.table(results);
console.log(`PASS: ${results.length} local preview checks. No production host or data used.`);
