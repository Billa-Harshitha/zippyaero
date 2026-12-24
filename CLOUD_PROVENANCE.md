# ZIPPYAERO cloud development provenance

**Scope:** isolated cloud-only continuation requested on 24 December 2026. This is a portable release-candidate branch, not the original Windows checkout or backup and not a deployed application.

| Artifact | Verified identity |
| --- | --- |
| User-supplied baseline archive | `zippyaero-supabase-auth-configured (6).zip` |
| Baseline archive SHA-256 | `6e9833e6fcb0bddf1e4038130aeb65a685246746957923271746ad16872e66d9` |
| Previously verified cloud candidate | `ad70587f2f12130e5319e816c1881fd59e6f7fc3` |
| Continuation branch | `cloud/overnight-20261224` |
| Original light ZA SVG SHA-256 | `b6a263785e8d4baf83e50d2167e867fe8fe4bc0ddd57835b87de31121a64e037` |
| Original dark ZA SVG SHA-256 | `4d30208979d4b6f9ba60dc6d3540b46a88c6ac2921d3b71ced83bde3d0026d4b` |

The archive and previous candidate are retained separately without edits. The new branch inherits an explicitly labeled local snapshot baseline, not real original Git history. No original Windows project, local backup, Codex CLI, or private GitHub repository was accessed during this continuation. No source was pushed, cloud app deployed, real customer data processed, paid service activated, or production database changed.

## Handoff and audit boundaries

- Compare the original, verified backup, and current local Git checkout only after the owner explicitly makes them available for a future handoff. Never overwrite the backup.
- Import the **changes** from this branch into the actual source history; do not substitute a reconstructed history for the original.
- Build with Node 24 and the pinned lockfile. Use the local preview mode for fictional dashboards and the local development sandbox for private-role fixtures; never treat either as real provider integration.
- For public production or AWS preview publication, verify account authorization, repository privacy, selected plan, staging RLS and real provider configuration. This overnight task authorizes no remote publishing.
- Review the exact release candidate's staged/source and historical records for credentials and private data before any future approved push. Exclude dependency/build folders, backups, credentials, local storage and large archives.
