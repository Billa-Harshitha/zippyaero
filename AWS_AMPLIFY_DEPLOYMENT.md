# ZIPPYAERO — AWS Amplify deployment preparation

Prepared from the verified Next.js 16.5.1 lockfile, Node 24, App Router SSR + API route handlers, and existing Supabase architecture. This is a **local candidate**, not a deployed site. The original snapshot is preserved; the source history is not reconstructed. Real data and external integrations must remain isolated.

## Supported AWS product

Use **AWS Amplify (Gen 3)**, not the previous AWS Amplify Hosting workflow. AWS's current [framework comparison](https://docs.aws.amazon.com/amplify/latest/userguide/amplify-gen3-vs-amplify-hosting.html) lists Gen 3 hosting as compatible with Next.js 15.5.15 or later, recommending 16.2+, while legacy Amplify Hosting lists Next.js 12–15. Gen 3 runs server code on Node.js 24; App Router SSR, middleware/proxy, response headers, redirects, images and server API routes are supported per the [SSR features guide](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-supported-features.html). Node-runtime proxy requires Next.js 16.2+, which this app satisfies.

`amplify.jsonc` specifies `npm ci`, the official Next adapter (pinned to registry version 1.1.1 at preparation), and `.amplify` output. AWS's [Next.js setup](https://docs.aws.amazon.com/amplify/latest/userguide/ssr-amplify-support.html) and [existing project tutorial](https://docs.aws.amazon.com/amplify/latest/userguide/getting-started-next.html) describe this adapter flow. `npm run build` creates normal Next.js `.next`, **not** the SSR deployment package. A static export cannot host the auth callbacks, dynamic CRM routes or private file routes.

Verify locally with Node 24 and no live credentials:

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
# Adapter package only; does not provision a cloud app:
npx --yes @aws-amplifygen3/adapter-nextjs@1.1.1
```

The adapter needs network access for npm package retrieval. If the local packaging run fails, inspect its output; do not downgrade Next.js merely to fit legacy hosting.

## Account & cost gate

AWS's [pricing and spend limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html) describe the new Gen 3 Basic plan at $0 with usage paused at the allowance, as well as paid tiers. The [current AWS pricing page](https://aws.amazon.com/amplify/pricing/) also lists Basic as free. Select **Basic only**, not a Pro plan or paid extras. Other AWS services are not included; legacy Amplify Hosting meters usage. Verify the AWS account, region and actual selected plan, payment requirements, hosting limits and possible AWS charges (including optional domain DNS costs) in the console. No paid plan, billing authorization, backend or subscription is approved by this preparation. The user forbids activating paid services. If an action would select a paid plan, create billable resources, or require account authorization, stop and obtain explicit permission. Do not connect or deploy anything to Netlify.

After verifying the owner account and permitted free hosting option, use the **new** AWS Amplify console's private GitHub connection or official `aws amplifygen3` workflow. Enable only the intended private repository and branch. Preview first, check the output URL and release gates, then publish production if authorized. Read [GitHub Actions/deploy guidance](https://docs.aws.amazon.com/amplify/latest/userguide/build-with-amplifygen3-github-actions.html) for a CI-driven prebuilt deployment; no workflow or credentials are assumed here. Do not use broad GitHub organization access or publish repository source. AWS deploys the compiled app, never the original repository as a static folder.

## Environment modes & integrations

- **Public showcase**: in an explicitly designated production-mode demo deployment, set `ZIPPYAERO_PUBLIC_PREVIEW=true`; leave all Supabase values absent. The service catalog and sample portfolio/template previews are intentional static material. Interactive demos use synthetic data. The real pricing catalog is not available without connected Supabase, so quote-only state is appropriate. Actual lead delivery, private login, paid model calls, live voice/SMS and WhatsApp are not enabled.
- **Connected live/staging**: use `ZIPPYAERO_PUBLIC_PREVIEW=false` and the approved environment-specific Supabase configuration. A live catalog read that is empty or fails is never substituted with sample/prior data. Authentication must verify the user and explicit roles and fail closed when permission/profile/membership records cannot be read. Existing database policies and RLS are still mandatory.
- **Development sandbox**: `npm run dev` without Supabase is a separate, local-only experience. The production server rejects sandbox login or role switches. Do not allow public access to a development server.

Reference blank `.env.example` and use [Amplify environment variables](https://docs.aws.amazon.com/amplify/latest/userguide/environment-variables.html) and [secret management](https://docs.aws.amazon.com/amplify/latest/userguide/environment-secrets.html). Use separate staging and production values. Set public values before the build; Next.js embeds `NEXT_PUBLIC_*` in the browser bundle. Only the Supabase URL and public publishable key, site URL and optional Turnstile site key belong there. Server-only Supabase service secret, Turnstile secret, n8n credentials and email/model API keys must be stored as Amplify secrets readable only from server-side code. Do not allow secrets into `next.config.ts.env`, GitHub source, command history or logs. Secrets required by this Next server belong to app-level server runtime, not an unrelated Gen 3 backend-only scope. We retain Supabase; **do not provision a new Amplify database/auth backend**. Keep unused integrations unset.

Additional setup before connected go-live:

1. Use a separate approved Supabase staging project. Reconcile actual migration history, including recorded 0001/0002/hardening history; do not replay migrations or run `supabase db push` blindly. Review 0003/0004 in staging before applying any to production. Test anonymous, customer, staff, admin, super admin, suspended account, cross-tenant denial, and storage policies. No live migration was applied.
2. Configure verified HTTPS `NEXT_PUBLIC_APP_URL` and exact Supabase Auth callback URL(s) for the environment. See [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod) and [redirect docs](https://supabase.com/docs/guides/auth/redirect-urls). Test email confirmation/reset with the approved project. Bootstrap the first verified owner only by the authorized procedure.
3. Verify public lead spam protection and rate limits. Current process-local throttling is best-effort per instance, not global. Confirm managed firewall/auth protections and a safe distributed limit before opening live lead/auth mutations to traffic. Require owner approval if any added service incurs cost.
4. Verify file access and hosting limits. [Amplify Gen 3 quotas](https://docs.aws.amazon.com/amplify/latest/userguide/quotas-chapter.html) provide a 6 MB SSR request cap. Production upload is restricted to 4 MiB/file and bounded multipart overhead; this avoids relying on the 50 MiB storage-bucket limit. Local development keeps its old file ceiling. Signed download redirects are private/no-store. File signatures are not malware scans. Before enabling actual customer uploads, require staged storage/RLS tests, malware scanning, and review a direct-to-private-storage approach if larger files are necessary.
5. Verify commercial catalog data before publishing prices. Existing source and deployed policy names disagree: editing UI is Super Admin-only; application RBAC and SQL policy condition permit agency Admin or Super Admin. No permission or database policy change was made silently. Agree the intended model before production. Promotions/referrals, genuine AI model calls, workflow execution, live telephony and official WhatsApp remain unimplemented or unconfigured. No paid provider or real outbound message should be activated without approval.

## Access verification criteria

- Visitors can load public marketing routes and industry demos without real tenant data or account authorization.
- An anonymous request to `/admin`, `/super-admin`, `/staff` or `/portal` redirects to login; protected API requests fail 401/403. A signed-in user cannot read another tenant's data or private files. Auth and private-route headers prevent public cache reuse and search indexing.
- A real lead submission without live configuration returns a non-success response instead of pretending delivery occurred. Demo interactions stay in local synthetic state.
- API/SSR health, callback redirects and security response headers are verified from the actual AWS preview, not inferred from a local build. Health endpoint `/api/health` is process liveness and reports configuration flags. `/api/health?check=readiness` checks the selected public-serving mode (including a cached, bounded read-only public catalog probe for connected mode), not full hosted workflow health. See [Security & Readiness Review](./SECURITY_READINESS_REVIEW.md) for scope and status semantics. Migration 0005 is proposed and unapplied; connected intake, role, ticket and publish operations fail closed until the authorized schema is verified.
- Visual QA: desktop/mobile layout, nav, demo workflows, keyboard, reduced motion, browser console and network; capture screenshots from the actual verified preview.
- Confirm source repository visibility is **private**, no committed credentials/local artifacts, branch commit and live deployment correspond, and no unauthorized resource changes. Return actual private repository and public deployment URLs only after verifying them.

## Verification limits

No AWS account connection, cloud app provisioning, GitHub push, live Supabase request, paid service activation, migrations or external messages were performed as part of local deployment preparation. Build-only packaging and any staged local tests do not prove that the live AWS installation or credentials exist.
