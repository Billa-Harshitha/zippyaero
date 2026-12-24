# ZIPPYAERO: overnight cloud-only security and deployment review

This candidate is based on the previously verified local commit, with backend safeguards tested only against synthetic fixtures. No Windows checkout, real tenant/customer records, live Supabase credentials, AWS account, paid provider, deployment, or repository push was used.

## Changes in this pass

- Bounded streamed JSON reads across protected API mutations (64 KiB default, 16 KiB auth). Reject unsupported content type, malformed JSON, and overflow, including requests without Content-Length. Invalid conversion JSON no longer becomes a default write.
- No raw upstream database/auth error text is returned. Structured failure logs include only fixed operation/category/outcome/status fields, never request bodies, keys, IDs, email addresses, provider messages, or stack traces. The optional email/n8n clients reject redirects and do not persist network exception text.
- Auth sign-up/recovery require the approved HTTPS app origin in production. Login requires the verified application role/profile/membership session, not just valid Supabase credentials. Missing provider configuration or failed sign-out is not represented as successful. Local sandbox password hashes are not returned in sessions or dashboard props. The connected dashboards do not instantiate the local fixture store.
- Public browser-safe Supabase configuration and server secret handling are separate. Build configuration rejects service credentials in either browser-exposed Supabase key variable before Next.js can inline them. Public URLs and key roles are validated; real keys were not used.
- Public lead intake requires configured anti-spam in connected production, and no previously existing-email flag is returned. The lead/consent ledger/initial activity are recorded atomically in the proposed migration before integrations are attempted. Secondary outbound delivery is not equivalent to lead recording; public response acknowledges only actual stored lead ID. Notification mark-read uses returned row evidence.
- Existing Admin/Super Admin pricing permissions, staff/customer role gates, private file storage, public portfolio/industry demos and no-store auth/private/API cache headers are retained. The existing process-local rate limits now include signup/recovery, but are not a distributed abuse defense.

## Health endpoints

`GET /api/health` is process liveness (HTTP 200 if handler runs). Its `status: "ok"` does **not** prove provider connectivity. Existing integration booleans report only configuration. The response includes mode, configuration/readiness status, explicit `privateWorkflows: "not_verified"`, and optional integration probe labels.

`GET /api/health?check=readiness` returns HTTP 200 only when the configured public-serving mode is ready; otherwise 503. For `ZIPPYAERO_PUBLIC_PREVIEW=true` with no DB inputs, expected `mode: "public_showcase"`, `readiness.status: "ready"`, `readiness.scope: "public_showcase_only"`, `publicCatalog: "not_applicable"`. No network calls are made in this mode. Missing credentials with preview off produce 503. In configured connected mode, an explicitly requested probe checks only read-only anonymous public catalog availability, with 2.5-second timeout, no redirects and one result cached per instance for 60 seconds. It sends no service secret or identity info. It also requires admin configuration, approved origin and Turnstile configuration; no customer/private workflow, RLS completeness, provider delivery, or migration status is claimed verified. Without explicit probe, `publicCatalog: "not_performed"`. The health endpoint never tests paid AI, SMS, WhatsApp, email delivery or webhook execution.

## Proposed migration 0005 (not applied remotely)

`supabase/migrations/0005_atomic_server_writes.sql` proposes additive atomic RPCs for role replacement+status+audit, ticket+initial message, template publish configuration, and public lead+consent+activity. Existing service-only role/lead operations remain inaccessible to authenticated browser users. Ticket/publish RPCs run SECURITY INVOKER under existing RLS. A narrow restrictive ticket insert policy binds creator and the selected project to the selected business. Scoped UPDATE triggers prevent non-admin browser clients from changing unintended lead/task/ticket/milestone fields, while existing RLS still gates row access; notification update privileges permit read timestamp only. Internal notes/activities must use the authenticated author. Existing Admin/Super Admin permissions are intentionally unchanged.

The new connected write routes will return non-success without unsafe multi-statement fallback if 0005 is not present. They must remain unavailable until an authorized staging migration and integration tests confirm the actual deployed schema. No DB migration was applied to a remote project; prior migration 0003/0004 status remains unresolved. In particular live hardening moved authorization helpers into a private schema, whereas the disposable test uses actual local migrations 0001 and 0002; reconcile release history rather than replaying migrations blindly.

### Reproducible isolated SQL test

The check script `supabase/tests/local-atomic-writes.mjs` creates an in-memory PGlite PostgreSQL instance with synthetic auth/storage compatibility stubs, applies the real local 0001/0002/0005 SQL (only skips the non-required pgcrypto extension in memory), and tests RLS, actor scope, denial, and rollback. There is no database connection string or user data. Install PGlite only into a disposable temp folder, never the application dependency tree:

```bash
mkdir -p /tmp/za-local-sql-test
cd /tmp/za-local-sql-test
npm init -y
npm install --ignore-scripts --no-audit --no-fund @electric-sql/pglite@0.3.14
cd /path/to/zippyaero
node supabase/tests/local-atomic-writes.mjs /tmp/za-local-sql-test/node_modules/@electric-sql/pglite/dist/index.js
```

This synthetic test cannot establish Supabase-specific hosted Auth, storage behavior, real service-role privileges, plan limits, or existing row state. Run actual staging integration tests before authorizing a connected release.

## Production gates still open

- Verify actual authorized Supabase project and migration lineage, RLS/adversarial tests through PostgREST, hosted Auth callbacks/email, admin bootstrap, private file storage and per-user tenant boundaries. No real data may be exposed. Assess staff profile visibility (existing broad staff profile SELECT), direct client approval/other staff write policies, attachment scanning, policy retention and customer file upload restrictions. Migration 0005 does not retrofit all existing policies or substitute for a full hosted review.
- Configure Turnstile hostname/origin settings and provider protections; verify distributed rate limits / WAF. Head-check readiness is not an auth or database-write smoke test.
- Confirm Git privacy, exact owner history/backup and source scan. The cloud history is a local candidate; no owner Windows source or remote Git history was reconstructed.
- Keep AWS Amplify Gen 3 Basic-only and no paid providers. The existing Next adapter configuration remains correct; local package verification for the final integrated tree is still required. Cloud preview URL, AWS account/region, and provider settings are not asserted ready.
- Optional voice, official WhatsApp, live n8n workers/email, real payments/discounts/referrals and customer onboarding require separate owner authorization and integration verification. No real external action was taken.
