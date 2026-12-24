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
  const lower = message.toLowerCase();

  let suggestedService = "Website Design & Development";
  let suggestedTier: AiAssistantResponse["suggestedTier"] = "standard";

  if (lower.includes("ai") || lower.includes("bot") || lower.includes("automation") || lower.includes("n8n")) {
    suggestedService = "AI Chatbots, Agents & Automation";
    suggestedTier = "premium";
  } else if (lower.includes("portal") || lower.includes("dashboard") || lower.includes("crm") || lower.includes("saas")) {
    suggestedService = "Web Application Development";
    suggestedTier = "premium";
  } else if (
    lower.includes("salon") ||
    lower.includes("restaurant") ||
    lower.includes("cafe") ||
    lower.includes("pharmacy") ||
    lower.includes("clinic") ||
    lower.includes("fashion") ||
    lower.includes("template")
  ) {
    suggestedService = "Industry Website Factory";
    suggestedTier = "basic";
  } else if (lower.includes("maintain") || lower.includes("support") || lower.includes("fix")) {
    suggestedService = "Website Maintenance & Support";
    suggestedTier = "basic";
  } else if (lower.includes("enterprise") || lower.includes("integration") || lower.includes("custom")) {
    suggestedService = "Custom Business Dashboards";
    suggestedTier = "custom";
  }

  const questions =
    context === "support_triage"
      ? [
          "Which project or module is affected?",
          "Is this blocking live customer access or a scheduled enhancement?",
          "Can you share the exact route URL or steps to reproduce?",
        ]
      : [
          "Which industry does your business operate in?",
          "Do you need a fast industry template launch or a custom portal/dashboard?",
          "What is your target launch timeline (e.g., 2–4 weeks, 1–2 months)?",
        ];

  const reply =
    context === "support_triage"
      ? `Based on your note, this aligns with "${suggestedService}". Please open or update a ticket in your Customer Portal with the affected route and priority so an assigned engineer can review it.`
      : `Based on your requirements, we recommend exploring **${suggestedService}** (typically starting around our **${suggestedTier.toUpperCase()}** tier). Use the Contact / Quote form to send your brief—our team reviews every enquiry manually and arranges all commercial terms independently outside the platform.`;

  return {
    reply,
    suggestedService,
    suggestedTier,
    qualificationQuestions: questions,
    mode: "local_rule_fallback",
    providerConfigured: isAiProviderConfigured(),
  };
}
