# Zippyaero 2.0 — Digital Solutions Agency & Portal Platform

Modular full-stack agency website, CRM, role-based dashboards (`Super Admin`, `Admin`, `Staff`, `Customer`), Website Factory template studio, and n8n/AI integration foundation built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Supabase PostgreSQL + RLS**.

## Permanent Scope Exclusions
- **No Payment Processing:** No Razorpay, Stripe, PayPal, UPI/card checkout, or subscription billing tables/APIs. Pricing packages are display-only estimates with "Contact for Quote" routing. The existing application/API and database policy permit agency admins (Admin or Super Admin) to edit package data; only the Super Admin UI exposes this editor. Any stricter policy change requires an explicit decision and staged RLS verification.
- **No Xerox / PrintFlow:** No QR print ordering, print shop dashboards, or document printing modules.

## Project Structure
- `src/app/(public)/`: Public website (Home, Services, Solutions, AI & Automation, Products/Website Factory, Portfolio, Pricing, About, Contact, Help Centre, Privacy, Terms)
- `src/app/(auth)/`: Login, Register, Forgot Password
- `src/app/(dashboards)/`: Role-protected `/super-admin`, `/admin`, `/staff`, `/portal`
- `src/app/api/`: Zod-validated, rate-limited API routes (`health`, `auth/session`, `public/leads`, `ai/assist`, `admin/*`, `projects`, `tasks`, `milestones`, `tickets`, `templates/configs`, `webhooks/n8n`)
- `supabase/migrations/`: SQL schema (`0001_initial_schema.sql`), RLS & atomic RPCs (`0002_rls_and_rpcs.sql`), proposed multi-tenant foundation (`0003_multi_tenant_industry_automation.sql`), and customer file-upload/idempotency policy (`0004_customer_project_file_upload.sql`); migrations are not applied automatically
- `tests/`: Automated Vitest security, RBAC, upload validation, and CRM tests

## Local Development
1. Use Node.js 24 (see `.nvmrc`), run `npm ci`, and copy `.env.example` to `.env.local`. The template intentionally contains blank values; never commit real credentials.
2. Without Supabase credentials, `npm run dev` runs in **Local Dev Sandbox Mode** (non-production only) with computed metrics from the in-memory store and demo role sign-in buttons at `/login`.
3. When ready to connect external Supabase, n8n, or Resend accounts (after explicit approval), populate `.env.local`. Configure both `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` together if enabling Cloudflare Turnstile. Review and test every SQL migration in a disposable Supabase project before applying it to a live project; do not apply migrations `0003` or `0004` until the organization membership, storage upload, webhook idempotency and RLS checks have been tested. `seed.sql` is a separate seed step, not a schema migration.

## Verification Commands
```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Focused repair notes

See [`FIXES_APPLIED.md`](./FIXES_APPLIED.md) for the changes in this repair pass, the verification limits, and the production integrations that still require configuration or implementation.

## AWS Amplify deployment

Read [AWS Amplify deployment preparation and readiness gates](./AWS_AMPLIFY_DEPLOYMENT.md) before creating any account resources. This repository is prepared for **AWS Amplify Gen 3 SSR**; the older Amplify Hosting Next.js 12–15 product and static-only upload are not compatible with the current Next.js 16 application. Do not deploy to Netlify.

For a deliberately public showcase without connected Supabase, set `ZIPPYAERO_PUBLIC_PREVIEW=true`. It serves the static public service catalog, explicitly illustrative portfolio and template materials; no live prices, customer records, actual integrations, private login or real lead delivery are represented as active. Without this flag, unconfigured production catalog calls fail closed. A configured database always supplies the catalog alone, including legitimately empty queries; it does not silently fall back to fixtures.

Production security note: the included login/public-form throttles are in-process best-effort controls. Configure provider-side auth protection and a distributed rate limiter or WAF before public production use.

## Overnight security review

See [Security & Readiness Review](./SECURITY_READINESS_REVIEW.md) for the proposed unapplied atomic-write migration, local synthetic database tests, and the precise liveness/readiness semantics. Connected writes requiring migration 0005 must not be enabled until staged verification; no remote migration was performed.
