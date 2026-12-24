# Deployment migration record

Actual deployment-specific identifiers, migration versions and verification records are retained separately. This public source includes local migration files, not an assertion that they have been applied to any target environment.

Reconcile the target project's history, inspect the SQL, and validate all RLS and storage safeguards on an authorized staging database before applying any changes. Never replay migrations against a live project without approval.
