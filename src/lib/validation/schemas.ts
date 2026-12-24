import { z } from "zod";

export const LeadSubmissionSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  businessName: z.string().trim().max(140).optional().or(z.literal("")),
  industry: z.string().trim().min(2).max(80).default("general"),
  requiredService: z.string().trim().min(2).max(100),
  packageInterest: z.string().trim().max(60).optional().or(z.literal("")),
  projectDescription: z
    .string()
    .trim()
    .min(15, "Please describe your project requirements in at least 15 characters")
    .max(3000),
  budgetRange: z.string().trim().max(80).optional().or(z.literal("")),
  expectedTimeline: z.string().trim().max(80).optional().or(z.literal("")),
  businessSize: z.string().trim().max(80).optional().or(z.literal("")),
  desiredOutcome: z.string().trim().max(2000).optional().or(z.literal("")),
  automationRequirements: z.string().trim().max(2000).optional().or(z.literal("")),
  industryRequirements: z.string().trim().max(3000).optional().or(z.literal("")),
  enquirySource: z
    .enum(["website_contact", "service_enquiry", "custom_quote", "admin_manual", "ai_assistant"])
    .default("website_contact"),
  consentGiven: z.literal(true, {
    error: "Consent to data processing is required before submitting.",
  }),
  websiteTrap: z.string().max(0, "Spam check triggered").optional().or(z.literal("")),
  turnstileToken: z.string().max(4096).optional(),
});

export const LeadUpdateSchema = z.object({
  status: z
    .enum(["new", "contacted", "qualified", "proposal", "negotiation", "converted", "lost"])
    .optional(),
  assignedTo: z.string().optional().nullable(),
  nextFollowUpAt: z.iso.datetime({ offset: true }).optional().nullable(),
  note: z.string().trim().min(1).max(2000).optional(),
});

export const LeadConvertSchema = z.object({
  businessName: z.string().trim().min(2).max(140).optional(),
  createProject: z.boolean().default(true),
  projectTitle: z.string().trim().min(2).max(160).optional(),
});

export const PricingPackageUpdateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(4).max(220),
  startingPriceInr: z.number().int().min(0).max(50000000).nullable(),
  startingPriceUsd: z.number().int().min(0).max(1000000).nullable(),
  billingLabel: z.string().trim().min(2).max(80),
  features: z.array(z.string().trim().min(2).max(160)).min(1).max(12),
  isHighlighted: z.boolean(),
});

export const ProjectCreateSchema = z.object({
  businessId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(3000).optional().or(z.literal("")),
  projectType: z.enum(["custom", "template", "ai_automation", "maintenance", "dashboard"]),
  targetEndDate: z.string().optional().or(z.literal("")),
});

export const TaskCreateSchema = z.object({
  projectId: z.string().min(1),
  milestoneId: z.string().optional(),
  assignedTo: z.string().optional(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  dueDate: z.string().optional(),
});

export const TaskStatusUpdateSchema = z.object({
  status: z.enum(["todo", "in_progress", "in_review", "blocked", "done"]),
});

export const MilestoneDecisionSchema = z.object({
  decision: z.enum(["approved", "revision_requested"]),
  feedback: z.string().trim().max(1500).optional(),
});

export const SupportTicketCreateSchema = z.object({
  businessId: z.string().min(1),
  projectId: z.string().optional(),
  subject: z.string().trim().min(4, "Subject must be at least 4 characters").max(180),
  category: z.enum(["general", "bug", "change_request", "maintenance", "account"]).default("general"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  message: z.string().trim().min(10, "Please describe the issue in at least 10 characters").max(4000),
});

export const TicketReplySchema = z.object({
  body: z.string().trim().min(2).max(4000),
  isInternal: z.boolean().default(false),
});

export const RoleChangeSchema = z.object({
  targetUserId: z.string().min(1).max(128),
  roles: z.array(z.enum(["super_admin", "admin", "staff", "customer"])).min(1).max(4).refine((roles) => new Set(roles).size === roles.length, "Roles must be unique"),
  accountStatus: z.enum(["active", "suspended", "deactivated"]).optional(),
});

export const TemplateConfigSaveSchema = z.object({
  action: z.enum(["save", "generate", "publish"]).default("save"),
  templateId: z.string().min(1),
  configName: z.string().trim().min(2).max(120),
  brandName: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(4).max(200),
  subheadline: z.string().trim().min(4).max(320),
  ctaLabel: z.string().trim().min(2).max(60),
  city: z.string().trim().max(80).optional(),
  headingFont: z.enum(["Manrope", "DM Sans", "Instrument Serif"]).optional(),
  imageUrl: z.string().trim().url("Image URL must be valid").optional().or(z.literal("")),
  enabledSections: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Valid hex color required"),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Valid hex color required"),
});

export const AiAssistantQuerySchema = z.object({
  message: z.string().trim().min(2).max(1000),
  context: z.enum(["public_enquiry", "support_triage", "lead_qualification"]).default("public_enquiry"),
});

export const LoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const RegisterSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Enter a valid email address"),
  password: z
    .string()
    .min(10, "Use at least 10 characters")
    .regex(/[A-Z]/, "Include an uppercase letter")
    .regex(/[0-9]/, "Include a number"),
  consentGiven: z.literal(true, {
    error: "You must accept the Privacy Policy and Terms.",
  }),
});
