# ZIPPYAERO — Cloudflare Workers public showcase (review candidate)

This is the existing Next.js source from public branch `cloud/overnight-20261224`,
approved commit `77ee1836a05acae69f274c6500f0d344b0da514a`. All changes live
on separate local branch `cloud/cloudflare-preview-20261225`. No deployment
or push is authorized by this document. Do not connect automatic builds until
the branch and deployment have been separately approved.

## Compatibility

- The current OpenNext Cloudflare 1.21.2 peer dependency requires Next 16.5.2+
  (upstream version floor raised following its 15 December security release).
  This candidate updates Next and eslint-config-next from 16.5.1 to 16.5.2,
  retaining React, Supabase, application logic and original brand.
- Wrangler 4.177.0 is pinned; the lockfile uses scoped overrides for patched
  adm-zip 0.6.1 (rclone build tool) and terser 5.51.4 (adapter minifier).
  The final full npm audit found no known advisories. The Worker compatibility
  date is pinned to 2026-11-10, which the adapter supports.
- Node 24 is the build toolchain, not the production server runtime.
  Cloudflare runs the adapter's worker in workerd with Node compatibility.
  Existing App Router route handlers and SSR are not converted to static export.
- Next 16's Node proxy (session refresh) has experimental adapter support
  since 1.20.3. This is not the application's authorization gate; protected
  routes still independently check session, roles, and RLS.
- No R2, KV, D1, Images, custom domain or additional backend is configured.
  No incremental revalidation APIs or Next Image components exist in the source.
  Private file storage stays in the Supabase private bucket.
- Production upload cap stays 4 MiB plus multipart overhead. The Workers
  runtime has 128 MB memory; retain bounded-body processing. Local filesystem
  fallback is development-only and must never be used in a deployed Worker.
- Preview uses synthetic/sample data and fails closed for private routes,
  actual lead intake and development role switching.

## Local verification (Linux / Node 24)

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run cf:build
npm run cf:preview -- --port 3130 --ip 127.0.0.1 --inspector-port 0
# separate terminal
node scripts/cloudflare-preview-smoke.mjs http://127.0.0.1:3130
# local packaging only, does not upload
npm run cf:dry-run
```

## Verification on the separate local branch

- Node 24.24.0; Next 16.5.2 production build and OpenNext 1.21.2 build passed.
- 67 unit tests in 10 suites, lint, TypeScript and full npm audit passed; audit
  reported 0 known vulnerabilities at the time of testing.
- Wrangler 4.177.0 dry-run passed: 8,715.92 KiB uncompressed, 1,780.92 KiB gzip
  (below current 64 MiB Worker limit), 56 asset inputs. No cloud upload occurred.
- Actual local Wrangler/Workers runtime returned all 44 expected HTTP probe
  outcomes, including public HTML, 4 protected-route redirects with no-store,
  forged development cookie rejection, encoded path protection, private API
  authorization, disabled real intake, health and readiness, and multipart
  unauthorized upload/download rejection. The original SVG logos were served
  byte-identically; public asset scan found no credential signatures or forbidden
  environment/generated paths.
- The local cloud sandbox initially blocked Wrangler's network interface
  enumeration; explicit loopback host and ephemeral inspector port resolved it.
  Independent Miniflare router tests also passed 44 probes.
- Browser screenshots were not regenerated: the provided Chromium executable
  was unavailable in this environment. No UI source or original logo changed.
- Real Supabase authentication, cookie refresh with real sessions, signed file
  upload/download and edge CPU/startup remain unverified; those require an
  authorized isolated staging project and a deployed Worker. Do not claim a
  verified production backend.

## Workers Builds setup after explicit approval

- Repository: Billa-Harshitha/zippyaero
- Branch: cloud/cloudflare-preview-20261225 (not yet pushed)
- Worker name: zippyaero-preview (must exactly match wrangler.jsonc and self binding)
- Root: repository root (`/`, or leave Root directory blank)
- Build: `npm run cf:build`
- Deploy: `npm run cf:deploy` (only after approval; deploys generated Worker)
- Build environment: Node 24 (`NODE_VERSION=24` if needed),
  `ZIPPYAERO_PUBLIC_PREVIEW=true`; no Supabase keys or URLs. The build
  guard refuses connected-service variables and local environment files.
- Runtime variables in Wrangler: `ZIPPYAERO_PUBLIC_PREVIEW=true`, `AI_PROVIDER=none`.
- Disable non-production branch previews and automatic deployment until approved.
  Merely pushing a branch can trigger configured builds/deployments, so check
  Cloudflare's Git deployment settings before any push.
- Leave paid upgrades and other products off. Verify account is Workers Free.
  Current official limits: 100,000 Worker requests/day, 10 ms CPU per request,
  128 MB memory, 64 MiB uncompressed Worker code, 1-second startup; static assets
  are free. Local preview/dry-run cannot confirm actual edge CPU/startup.
  If free-plan limits prevent SSR, stop; do not upgrade automatically.

## Environment variables and private integrations

For this first public showcase, leave ALL Supabase and integration credentials
unset at build and runtime. Use the existing synthetic data. Do not create or
modify any database, provider account, or RLS policy during this deployment.

Only for a separately approved connected staging environment with an isolated
Supabase project:

| Variable | Where | Notes |
| --- | --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Build + runtime | HTTPS staging project origin |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Build + runtime | Browser-safe publishable key; legacy NEXT_PUBLIC_SUPABASE_ANON_KEY alternative |
| NEXT_PUBLIC_APP_URL | Build + runtime | Exact deployed HTTPS origin; Supabase allowlisted auth callback/recovery routes |
| ZIPPYAERO_PUBLIC_PREVIEW | Build + runtime | false for connected mode; use separate reviewed Worker config |
| SUPABASE_SECRET_KEY | Runtime encrypted secret | Only where elevated server operations need it; legacy SUPABASE_SERVICE_ROLE_KEY alternative |
| NEXT_PUBLIC_TURNSTILE_SITE_KEY | Build + runtime | Public anti-spam site key |
| TURNSTILE_SECRET_KEY | Runtime encrypted secret | Required for real lead intake |
| N8N_WEBHOOK_URL, N8N_WEBHOOK_SECRET, RESEND_API_KEY | Runtime secrets | Unset for public demo; optional approved services only |
| EMAIL_FROM, LEADS_NOTIFICATION_EMAIL | Runtime | Unset for demo |
| AI_PROVIDER, OPENAI_API_KEY, GEMINI_API_KEY | Runtime (keys encrypted) | Keep AI_PROVIDER=none; actual provider calls not implemented |

Never add secrets to `wrangler.jsonc`, source, public build variables, chat,
or GitHub. NEXT_PUBLIC variables are compile-time browser-visible values.
Do not configure a real backend in the public showcase. Before enabling a
connected staging Worker, test auth cookie refresh and redirects, role and
tenant isolation, actual private storage upload/download with a synthetic user
and fixture, RLS, and signed URLs. Do not enable Cache Everything, cache interception, or shared caching of any session-personalized HTML, including public navigation. Verify staging schema/migrations and bucket
policies independently. In-memory rate limiting is isolate-local, not a global
enforcement mechanism. Keep Turnstile and provider-side limits for live intake;
review distributed rate limiting for private production workflows.

## Sources

- https://opennext.js.org/cloudflare
- https://opennext.js.org/cloudflare/get-started
- https://opennext.js.org/cloudflare/howtos/env-vars
- https://github.com/opennextjs/opennextjs-cloudflare/releases
- https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/platform/pricing/
