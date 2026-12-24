import { createClient } from "@supabase/supabase-js";
import { getSupabaseSecretKey, isSupabaseAdminConfigured } from "./server-env";
import { getSupabaseUrl } from "./env";

export function createSupabaseAdminClient() {
  if (!isSupabaseAdminConfigured()) {
    return null;
  }
  const url = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();
  if (!url || !secretKey) return null;

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
