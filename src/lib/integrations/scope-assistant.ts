/** Deterministic business-scope classifier. No network, credentials or side effects. */
export const SCOPE_TOPICS = [
  { id: "website", service: "Website Design & Development", tier: "standard", question: "What pages and customer actions should the website support?" },
  { id: "workflow", service: "AI Chatbots, Agents & Automation", tier: "premium", question: "Which repetitive enquiries or workflow steps should be automated, and which require human approval?" },
  { id: "portal", service: "Web Application Development", tier: "premium", question: "Which users, permission levels, and daily workflows should the portal cover?" },
  { id: "industry", service: "Industry Website Factory", tier: "basic", question: "Which industry and ready-made features fit your business?" },
  { id: "support", service: "Website Maintenance & Support", tier: "basic", question: "Which existing site or feature needs maintenance, and how urgent is it?" },
  { id: "custom", service: "Custom Business Dashboards", tier: "custom", question: "What decisions should the dashboard support, and which data sources and integrations are needed?" },
] as const;

export type ScopeContext = "public_enquiry" | "support_triage" | "lead_qualification";
export type ScopeTopic = typeof SCOPE_TOPICS[number];
type ScopeId = ScopeTopic["id"];

const patterns: Record<ScopeId, RegExp> = {
  website: /\b(website|landing page|web design|company site)\b|వెబ్‌సైట్|వెబ్సైట్/i,
  workflow: /\b(ai|voice agent|chatbots?|bot|automation|automate|n8n|whatsapp|workflow)\b|చాట్‌బాట్|చాట్బాట్|ఆటోమేషన్|వాయిస్ ఏజెంట్/i,
  portal: /\b(portal|crm|saas|web application|web app)\b|పోర్టల్/i,
  industry: /\b(salon|restaurant|cafe|pharmacy|clinic|fashion|template)\b/i,
  support: /\b(maintain|maintenance|support|fix|broken|repair)\b|నిర్వహణ/i,
  custom: /\b(dashboard|enterprise|integration|analytics|custom)\b|డాష్‌బోర్డ్|డాష్బోర్డ్/i,
};

// Prioritize requested workflow, portal and dashboard intent before industry labels.
export function classifyScope(message: string): ScopeTopic {
  const ids: ScopeId[] = ["workflow", "portal", "custom", "support", "industry", "website"];
  const match = ids.find((id) => patterns[id].test(message));
  return SCOPE_TOPICS.find((topic) => topic.id === match) ?? SCOPE_TOPICS[0];
}

export function scopeRecommendation(message: string, context: ScopeContext = "public_enquiry") {
  const topic = classifyScope(message);
  const qualificationQuestions = context === "support_triage"
    ? ["Which project or module is affected?", "Is this blocking live customer access?", "What are the safe steps to reproduce the issue?"]
    : [
        topic.question,
        "Which systems or data sources need to connect, if any?",
        "What is the target launch timeline and review process?",
      ];
  const reply = context === "support_triage"
    ? `This request appears relevant to ${topic.service}. A human should review the specific problem and its impact before changing anything.`
    : `A starting point is ${topic.service}. Explore the ${topic.tier} scope, then confirm requirements with the team before pricing, integration or implementation decisions.`;
  return { suggestedService: topic.service, suggestedTier: topic.tier, qualificationQuestions, reply };
}
