# Supabase authentication setup

Use an authorized staging project with the project URL and publishable key supplied via environment configuration. Keep the service-role/secret key server-only; never commit actual credentials or deployment identifiers. Set the exact HTTPS application origin and callback URL, and verify signup, email confirmation, sign-in, sign-out and password recovery.

Public registration receives the customer role only. Privileged roles require an authorized owner/bootstrap procedure. Before any migration, reconcile the target environment's migration history; review RLS, storage and role safeguards. Do not deploy or modify a live project without owner authorization.

See the applicable hosting documentation and, where present, `AWS_AMPLIFY_DEPLOYMENT.md` and `.env.example`. Private environment details are maintained separately.
