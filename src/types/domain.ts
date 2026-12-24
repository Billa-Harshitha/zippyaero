export type AppRole = "super_admin" | "admin" | "staff" | "customer";

export type AccountStatus = "active" | "suspended" | "deactivated";

export type BusinessMemberRole = "owner" | "manager" | "viewer";

export type LeadStatus =
  | "new"
  | "contacted"
  | "qualified"
  | "proposal"
  | "negotiation"
  | "converted"
  | "lost";

export type LeadSource =
  | "website_contact"
  | "service_enquiry"
  | "custom_quote"
  | "admin_manual"
  | "ai_assistant";

export type ProjectStatus =
  | "scoping"
  | "in_progress"
  | "review"
  | "revision"
  | "on_hold"
  | "completed"
  | "cancelled";

export type MilestoneStatus =
  | "pending"
  | "in_progress"
  | "ready_for_review"
  | "revision_requested"
  | "approved";

export type TaskStatus = "todo" | "in_progress" | "in_review" | "blocked" | "done";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type TicketStatus =
  | "open"
  | "in_progress"
  | "waiting_customer"
  | "resolved"
  | "closed";

export type IndustryKey =
  | "real_estate"
  | "salons"
  | "spa_wellness"
  | "restaurants"
  | "healthcare"
  | "education"
  | "retail"
  | "ecommerce"
  | "fitness"
  | "manufacturing"
  | "distribution"
  | "professional_services"
  | "travel"
  | "construction"
  | "automotive"
  | "other"
  | "fashion"
  | "hotels"
  | "pharmacies"
  | "ai_saas"
  | "creative_agency"
  | "portfolio";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  accountStatus: AccountStatus;
  roles: AppRole[];
  createdAt: string;
  lastSeenAt?: string;
  localPasswordHash?: string;
}

export interface BusinessRecord {
  id: string;
  name: string;
  industry: string;
  contactEmail?: string;
  phone?: string;
  websiteUrl?: string;
  status: "active" | "inactive" | "archived";
  createdAt: string;
}

export interface BusinessMember {
  id: string;
  businessId: string;
  userId: string;
  memberRole: BusinessMemberRole;
}

export interface OrganizationRecord {
  id: string;
  businessId: string;
  name: string;
  slug: string;
  status: "active" | "suspended" | "archived";
  settings: Record<string, unknown>;
  createdAt: string;
}

export interface IndustryCatalogItem {
  id: string;
  key: string;
  name: string;
  description: string;
  terminology: Record<string, unknown>;
  isActive: boolean;
  sortOrder: number;
}

export interface ModuleCatalogItem {
  id: string;
  key: string;
  name: string;
  description: string;
  category: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ServiceItem {
  id: string;
  slug: string;
  name: string;
  category:
    | "web_development"
    | "web_apps"
    | "dashboards"
    | "ai_automation"
    | "templates"
    | "maintenance"
    | "digital_transformation";
  tagline: string;
  description: string;
  deliverables: string[];
  idealFor: string;
  isActive: boolean;
  sortOrder: number;
}

export interface PricingPackage {
  id: string;
  slug: string;
  tierCode: "basic" | "standard" | "premium" | "custom";
  name: string;
  tagline: string;
  startingPriceInr: number | null;
  startingPriceUsd: number | null;
  billingLabel: string;
  features: string[];
  isHighlighted: boolean;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface LeadRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  businessName?: string;
  industry: string;
  requiredService: string;
  packageInterest?: string;
  projectDescription: string;
  budgetRange?: string;
  expectedTimeline?: string;
  businessSize?: string;
  desiredOutcome?: string;
  automationRequirements?: string;
  industryRequirements?: string;
  enquirySource: LeadSource;
  status: LeadStatus;
  assignedTo?: string;
  convertedBusinessId?: string;
  nextFollowUpAt?: string;
  consentGiven: boolean;
  consentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeadNote {
  id: string;
  leadId: string;
  authorId: string;
  authorName: string;
  body: string;
  isPinned: boolean;
  createdAt: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  actorId?: string;
  actorName?: string;
  activityType:
    | "created"
    | "status_change"
    | "assignment"
    | "note"
    | "call"
    | "email"
    | "meeting"
    | "follow_up_scheduled"
    | "converted";
  summary: string;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  projectCode: string;
  businessId: string;
  leadId?: string;
  managerId?: string;
  title: string;
  description?: string;
  projectType: "custom" | "template" | "ai_automation" | "maintenance" | "dashboard";
  status: ProjectStatus;
  progressPct: number;
  startDate?: string;
  targetEndDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  projectRole: "lead" | "developer" | "designer" | "automation_engineer" | "client_contact";
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  sortOrder: number;
  status: MilestoneStatus;
  dueDate?: string;
  clientFeedback?: string;
  approvedAt?: string;
}

export interface ProjectTask {
  id: string;
  projectId: string;
  milestoneId?: string;
  assignedTo?: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  createdAt: string;
}

export interface ProjectUpdate {
  id: string;
  projectId: string;
  authorId?: string;
  authorName: string;
  title: string;
  body: string;
  visibility: "client_visible" | "internal_only";
  createdAt: string;
}

export interface ProjectFile {
  id: string;
  projectId: string;
  uploadedBy?: string;
  fileName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  visibility: "shared_with_client" | "internal_only";
  uploadStatus: "pending_upload" | "verified" | "rejected";
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  businessId: string;
  projectId?: string;
  createdBy: string;
  assignedTo?: string;
  subject: string;
  category: "general" | "bug" | "change_request" | "maintenance" | "account";
  priority: TaskPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderId?: string;
  senderName: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface PortfolioProject {
  id: string;
  slug: string;
  title: string;
  industry: string;
  isDemonstration: boolean;
  summary: string;
  problemMd: string;
  architectureMd: string;
  outcomeMd: string;
  techStack: string[];
  isPublished: boolean;
}

export interface TemplateTheme {
  primary: string;
  accent: string;
  surface: string;
  headingFont: string;
}

export interface WebsiteTemplate {
  id: string;
  slug: string;
  name: string;
  industry: IndustryKey;
  version: string;
  description: string;
  defaultTheme: TemplateTheme;
  defaultSections: string[];
  status: "draft" | "ready" | "archived";
}

export interface TemplateConfig {
  id: string;
  templateId: string;
  businessId?: string;
  configName: string;
  templateVersion: string;
  themeOverrides: Partial<TemplateTheme>;
  contentOverrides: {
    brandName?: string;
    headline?: string;
    subheadline?: string;
    ctaLabel?: string;
    city?: string;
    headingFont?: "Manrope" | "DM Sans" | "Instrument Serif";
    imageUrl?: string;
    enabledSections?: string[];
  };
  isActive: boolean;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  linkUrl?: string;
  readAt?: string;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  actorId?: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface PlatformSettingsMap {
  aiAssistant: {
    enabled: boolean;
    provider: "none" | "openai" | "gemini";
    mode: "local_rule_fallback" | "cloud_api";
  };
  n8nIntegration: {
    enabled: boolean;
    webhookConfigured: boolean;
  };
  emailNotifications: {
    enabled: boolean;
    provider: "unconfigured" | "resend";
  };
}
