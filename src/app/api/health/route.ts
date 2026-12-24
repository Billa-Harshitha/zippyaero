import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isN8nConfigured } from "@/lib/integrations/n8n";
import { isEmailConfigured } from "@/lib/integrations/email";
import { isAiProviderConfigured } from "@/lib/integrations/ai-assistant";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "zippyaero-platform",
    timestamp: new Date().toISOString(),
    integrations: {
      supabaseConfigured: isSupabaseConfigured(),
      n8nConfigured: isN8nConfigured(),
      emailConfigured: isEmailConfigured(),
      aiProviderConfigured: isAiProviderConfigured(),
    },
  });
}
