// Local-only OpenNext/workerd test; no external provider or real user data.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

await import("./preview-smoke.mjs");
const base = new URL(process.argv[2] ?? "http://127.0.0.1:3120");
async function request(path, status, options = {}) {
  const response = await fetch(new URL(path, base), {
    redirect: "manual", signal: AbortSignal.timeout(20_000), ...options,
  });
  assert.equal(response.status, status, path);
  return response;
}
const cookie = { Cookie: "za_dev_uid=usr-admin" };
for (const path of ["/admin", "/staff", "/portal", "/super-admin", "/%61dmin"]) {
  const response = await request(path, 307, { headers: cookie });
  assert.equal(new URL(response.headers.get("location"), base).pathname, "/login");
  assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
}
const form = new FormData();
form.set("file", new File(["synthetic QA only"], "fixture.txt", { type: "text/plain" }));
for (const [path, options] of [
  ["/api/projects/sample/files?fileId=fixture", { headers: cookie }],
  ["/api/projects/sample/files", { method: "POST", body: form, headers: cookie }],
  ["/api/admin/leads", { headers: cookie }],
]) {
  const response = await request(path, 401, options);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/i);
}
for (const file of ["zippyaero-mark.svg", "zippyaero-mark-light.svg"]) {
  const response = await request("/" + file, 200);
  const actual = createHash("sha256").update(Buffer.from(await response.arrayBuffer())).digest("hex");
  const expected = createHash("sha256").update(await readFile(new URL("../public/" + file, import.meta.url))).digest("hex");
  assert.equal(actual, expected, "Original ZA asset must be byte-identical");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
}
console.log("PASS: 10 additional Worker-specific checks (forged local cookie, encoded route, denied file GET/POST, original ZA assets).");
