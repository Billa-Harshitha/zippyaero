import { getSupabasePublicEnv, isSupabaseConfigured } from "@/lib/supabase/env";
import { isSupabaseAdminConfigured } from "@/lib/supabase/server-env";
import { isN8nConfigured } from "@/lib/integrations/n8n";
import { isEmailConfigured } from "@/lib/integrations/email";
import { isAiProviderConfigured } from "@/lib/integrations/ai-assistant";

type Check = "not_configured" | "configured_unverified" | "incomplete";
type Probe = "not_performed" | "reachable" | "unreachable" | "not_applicable";
let cached: { key: string; until: number; result: Probe } | undefined;
let pending: { key: string; result: Promise<Probe> } | undefined;

function hasInput() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

function publicOriginValid() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_APP_URL || "");
    return url.protocol === "https:" && !url.username && !url.password
      && url.pathname === "/" && !url.search && !url.hash;
  } catch { return false; }
}

/** Read-only anonymous HEAD on the public service catalog; no payload, secrets, or identifiers returned. */
async function probePublicCatalog(): Promise<Probe> {
  if (!isSupabaseConfigured()) return "not_applicable";
  const { url, anonKey } = getSupabasePublicEnv();
  const key = url + " " + anonKey;
  if (cached?.key === key && Date.now() < cached.until) return cached.result;
  if (pending?.key === key) return pending.result;
  const result = (async (): Promise<Probe> => {
    try {
      const headers: Record<string, string> = { apikey: anonKey };
      if (!anonKey.startsWith("sb_publishable_")) headers.Authorization = `Bearer ${anonKey}`;
      const response = await fetch(`${url}/rest/v1/services?select=id&limit=1`, {
        method: "HEAD",
        headers,
        signal: AbortSignal.timeout(2500),
        redirect: "error",
        cache: "no-store",
      });
      return response.ok ? "reachable" : "unreachable";
    } catch { return "unreachable"; }
  })();
  pending = { key, result };
  try {
    const status = await result;
    cached = { key, result: status, until: Date.now() + 60_000 };
    return status;
  } finally {
    if (pending?.result === result) pending = undefined;
  }
}

export async function getServiceHealth(runProbe = false) {
  const supabaseConfigured = isSupabaseConfigured();
  const supabaseAdminConfigured = isSupabaseAdminConfigured();
  const turnstileSecret = Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
  const turnstilePublic = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
  const turnstile = turnstileSecret && turnstilePublic;
  const preview = process.env.ZIPPYAERO_PUBLIC_PREVIEW === "true" && !hasInput();
  const development = process.env.NODE_ENV !== "production";
  const mode = preview ? "public_showcase" : supabaseConfigured ? "connected" : development ? "local_development" : "unconfigured";
  const publicCatalog: Probe = supabaseConfigured ? (runProbe ? await probePublicCatalog() : "not_performed") : "not_applicable";
  const dbConfig: Check = !hasInput() ? "not_configured" : supabaseAdminConfigured ? "configured_unverified" : "incomplete";
  const intakeConfig: Check = turnstile ? "configured_unverified" : turnstileSecret || turnstilePublic ? "incomplete" : "not_configured";
  const ready = preview || development && !hasInput() || (
    supabaseConfigured && supabaseAdminConfigured && publicOriginValid() && turnstile && publicCatalog === "reachable"
  );
  return {
    status: "ok" as const, // process liveness, not proof of provider availability
    service: "zippyaero-platform",
    timestamp: new Date().toISOString(),
    mode,
    readiness: {
      status: ready ? "ready" : runProbe ? "not_ready" : supabaseConfigured ? "not_probed" : "not_ready",
      scope: preview ? "public_showcase_only" : "public_catalog_and_required_configuration",
      publicCatalog,
      databaseConfiguration: dbConfig,
      leadProtectionConfiguration: intakeConfig,
      privateWorkflows: "not_verified",
    },
    // Keep existing consumers compatible; these flags report configuration only.
    integrations: {
      supabaseConfigured,
      n8nConfigured: isN8nConfigured(),
      emailConfigured: isEmailConfigured(),
      aiProviderConfigured: isAiProviderConfigured(),
    },
    integrationVerification: {
      n8n: "not_probed",
      email: "not_probed",
      ai: "rule_based_only",
    },
  };
}

export function clearReadinessCacheForTest() {
  cached = undefined;
  pending = undefined;
}
