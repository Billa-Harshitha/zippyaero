// Only browser-safe values belong in this module. A publishable key must
// actually be public; refuse a misplaced elevated key before creating clients.
export function readLegacyJwtRole(value: string): unknown {
  try {
    const parts = value.split(".");
    if (parts.length !== 3) return null;
    return (JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))) as { role?: unknown }).role;
  } catch { return null; }
}

export function isPublicSupabaseKey(key: string): boolean {
  return (key.startsWith("sb_publishable_") && key.length > "sb_publishable_".length)
    || readLegacyJwtRole(key) === "anon";
}

export function getSupabasePublicKey(): string | null {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!key) return null;
  return isPublicSupabaseKey(key) ? key : null;
}

export function getSupabaseUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) return null;
    return url.origin;
  } catch { return null; }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublicKey());
}

export function getSupabasePublicEnv(): { url: string; anonKey: string } {
  const url = getSupabaseUrl();
  const anonKey = getSupabasePublicKey();
  if (!url || !anonKey) throw new Error("Supabase public environment variables are not configured correctly.");
  return { url, anonKey };
}
