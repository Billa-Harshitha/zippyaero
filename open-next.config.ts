import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No additional R2, KV, D1, or Images resources for the public showcase.
// Private data and files remain in Supabase, never in Worker assets.
export default defineCloudflareConfig();
