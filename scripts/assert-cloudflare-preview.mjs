// Refuse to build the public showcase with credentials or connected services.
// Report variable names only: never log their values.
import { existsSync } from "node:fs";
const prohibited = [
  "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY",
  "N8N_WEBHOOK_URL", "N8N_WEBHOOK_SECRET", "RESEND_API_KEY",
  "EMAIL_FROM", "LEADS_NOTIFICATION_EMAIL", "OPENAI_API_KEY", "GEMINI_API_KEY",
];
const configured = prohibited.filter((name) => process.env[name]?.trim());
const dotenv = [".env", ".env.local", ".env.production", ".env.production.local",
  ".env.development", ".env.development.local", ".dev.vars"].filter(existsSync);
if (configured.length || dotenv.length || (process.env.AI_PROVIDER && process.env.AI_PROVIDER !== "none")) {
  console.error("Public showcase build refused. Remove connected-service variables/local environment files:", [...configured, ...dotenv].join(", "));
  process.exit(1);
}
console.log("Public showcase preflight: no connected-service variables or local dotenv files.");
