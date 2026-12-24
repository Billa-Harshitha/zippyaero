# Zippyaero 2.0 — Focused Repair Notes

Date: 19 December 2026

This package contains a focused repair pass over the latest uploaded source. It preserves the existing application and design work; it is not a full rebuild.

## Included fixes

- Reworked the organization membership helper and RLS policies to avoid self-recursive membership checks, restrict sensitive workflow/integration data, and limit workflow administration to organization administrators.
- Added a corrective migration (`0004_customer_project_file_upload.sql`) for existing deployments that have already applied earlier migrations. It adds narrowly scoped customer owner/manager uploads to their own project storage paths, fixes webhook idempotency uniqueness by direction/provider, pins security-definer search paths, and reinstalls the restricted lead-conversion RPC.
- Hardened lead conversion so only an active agency admin/super-admin actor can be recorded by the service-role RPC; direct `anon` and `authenticated` execute grants are revoked.
- Hardened project file handling: real multipart uploads only, a streaming 50 MB request cap (including requests without Content-Length), file-signature validation, verified-only downloads, internal-only file denial for customers, private signed URLs with download filenames, and storage cleanup if the database insert fails.
- Added bounded JSON request parsing and best-effort per-account/per-IP login throttling to the auth endpoint.
- Connected Supabase dashboard pages to actual RLS-constrained Supabase reads rather than passing intentionally empty arrays, and prevented private storage paths from being serialized into dashboard props.
- Connected Cloudflare Turnstile to the enquiry form and server-side verification when both configuration keys are present; partial configuration fails closed.
- Added bounded request-body parsing and signed HMAC verification for the n8n inbound endpoint. Webhook receipt is persisted as pending, not falsely reported as completed.
- Outbound n8n delivery now requires a shared HMAC secret and reports pending receipt rather than completed workflow execution.
- Kept email delivery optional and reports whether it is configured/sent.
- Added a blank `.env.example` and setup/verification notes. No credentials are included.
- Corrected the dashboard load-error type handling and made organization slug suffixes use the full UUID to avoid short-suffix collisions.

## Important limitations still present

- Deployment-specific verification records are maintained separately; recheck the authorized staging environment before use.
- Deployment-specific verification records are maintained separately; recheck the authorized staging environment before use.
- Full dependency installation did not complete in the review environment. Consequently, the full `typecheck`, ESLint, Vitest and Next.js production build could not be run here. Static TypeScript/TSX parsing and CSS parsing were run separately.
- The AI assistant remains a rule-based fallback unless a real model provider integration is implemented and configured. No API key is supplied in this archive.
- The n8n inbound webhook records signed events as pending; it does not yet execute a workflow worker. A 2xx response from outbound n8n delivery confirms receipt only, not workflow completion.
- Website Factory saves configuration and previews; it does not deploy customer websites to hosting providers.
- Real email/Turnstile/n8n/Supabase operation still depends on the user's own securely configured provider credentials.
- Login throttling in this project is best-effort and in-process. Use provider-side brute-force protection and a distributed rate limiter/WAF for production deployments.
- Malware scanning is not included for uploaded documents; accepted files are restricted by size, MIME allowlist and signature checks, and downloads are forced as attachments.

## Explicit exclusions preserved

No payment processing, payment gateway, subscription billing, or Xerox/PrintFlow functionality has been added. No external account was activated, no paid service was purchased, no migration was applied, and no deployment was performed.


## Supabase auth deployment follow-up (2026-12-19)
- Added cookie-backed Supabase SSR clients, email confirmation/recovery callback, and server-side route session checks.
- Added `src/middleware.ts` using the Edge runtime for Supabase session refresh on Netlify. This is a temporary compatibility choice: Next.js 16 still supports the deprecated middleware convention when Edge runtime is required. The new `proxy.ts` convention defaults to Node.js and has a reported Netlify OpenNext packaging issue.
- Deployment-specific verification records are maintained separately; recheck the authorized staging environment before use.
- A fresh full build/test pass for the auth package was not completed in this packaging environment because dependency installation timed out.
