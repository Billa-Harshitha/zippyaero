# Migration 0003 review notes

Migration `0003_multi_tenant_industry_automation.sql` is proposed and has not been applied.

## Requires explicit approval

- Apply only after reviewing existing Supabase tables and helper functions.
- Confirm that `public.is_super_admin()`, `public.is_agency_admin()`, and auth trigger helpers already exist.
- Existing businesses, active business memberships and industry assignments are backfilled by migration 0003; verify each mapping before applying it. Any later role changes must be assigned through a privileged server-side process.
- Verify each organization policy with customer, organization staff, organization admin and Zippyaero Super Admin test identities. The membership policies now use a security-definer lookup to avoid self-referential RLS recursion.
- Test cross-organization select, insert, update and delete attempts.
- The base project-file migration now includes a private-bucket INSERT policy scoped to agency admins and assigned project staff; test upload, signed download, cross-project access and customer visibility before production use.
- Confirm integration configuration secrets are stored only through server-side secret references, never in `configuration_json`.

## Current security intent

- Organization data is isolated by `organization_members`.
- Organization industry and module assignments are restricted to organization admins or Zippyaero Super Admin.
- Workflow definitions require an organization member and organization-admin writes.
- Integration configuration writes are restricted to organization admins or Zippyaero Super Admin.
- Workflow execution records are read-only in RLS and require server-side execution provisioning.
- Public industry and module catalogs must remain explicitly read-only.


## Migration 0004 — Customer project-file uploads

Adds a separate Supabase Storage INSERT policy for authenticated business owners and managers. It validates the business and project path segments against the signed-in user's existing business membership. The existing agency-admin/staff upload policy is unchanged, and this policy does not grant any additional read or delete access. Test on a disposable Supabase project before applying to production.


Migration `0004_customer_project_file_upload.sql` also scopes webhook idempotency to direction/provider so an inbound n8n callback can safely reuse the outbound event key without colliding with the outbound audit row.


Migration `0004` also re-pins every SECURITY DEFINER helper and the lead conversion RPC to `pg_catalog, public`, preventing public-schema objects from shadowing built-in functions in privileged execution contexts.


Customer organization members can read their organization and module/industry assignments, but workflow definitions, execution details, custom field configuration, integration metadata and business event logs are restricted to organization admins/staff (integration metadata: organization admins only). Ordinary customers do not see operational automation internals.
