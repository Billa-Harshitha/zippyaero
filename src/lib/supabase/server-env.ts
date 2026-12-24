import { isSupabaseConfigured, readLegacyJwtRole } from "./env";

// This module is imported only by server route handlers and Server Components.
// Do not import it in any browser component or return its values in responses.
export function getSupabaseSecretKey(): string | null {
  if (typeof window !== "undefined") throw new Error("Server credentials are not accessible in the browser.");
  const key = process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!key) return null;
  return key.startsWith("sb_secret_") && key.length > "sb_secret_".length
    || readLegacyJwtRole(key) === "service_role" ? key : null;
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(isSupabaseConfigured() && getSupabaseSecretKey());
}
