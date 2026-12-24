import { scopeRecommendation } from "@/lib/integrations/scope-assistant";

export interface AiAssistantResponse {
  reply: string;
  suggestedService: string;
  suggestedTier: "basic" | "standard" | "premium" | "custom";
  qualificationQuestions: string[];
  mode: "local_rule_fallback" | "cloud_api";
  providerConfigured: boolean;
}

export function isAiProviderConfigured(): boolean {
  const provider = process.env.AI_PROVIDER?.trim().toLowerCase();
  if (!provider || provider === "none") return false;
  if (provider === "openai") return Boolean(process.env.OPENAI_API_KEY?.trim());
  if (provider === "gemini") return Boolean(process.env.GEMINI_API_KEY?.trim());
  return false;
}

/**
 * Safe deterministic enquiry & qualification assistant.
 * Never executes privileged actions and never exposes API keys client-side.
 * If external AI credentials are configured & enabled, server-side LLM calls can be wired here.
 */
export async function runEnquiryAssistant(
  message: string,
  context: "public_enquiry" | "support_triage" | "lead_qualification"
): Promise<AiAssistantResponse> {
  return {
    ...scopeRecommendation(message, context),
    mode: "local_rule_fallback",
    providerConfigured: isAiProviderConfigured(),
  };
}
