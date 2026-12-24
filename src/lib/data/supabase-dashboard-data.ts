import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isN8nConfigured } from "@/lib/integrations/n8n";
import { isEmailConfigured as isResendConfigured } from "@/lib/integrations/email";
import type {
  AppRole,
  AuditLogItem,
  BusinessRecord,
  LeadNote,
  LeadRecord,
  NotificationItem,
  PlatformSettingsMap,
  PricingPackage,
  ProjectFile,
  ProjectMilestone,
  ProjectRecord,
  ProjectTask,
  ProjectUpdate,
  SupportTicket,
  TicketMessage,
  UserProfile,
  WebsiteTemplate,
} from "@/types/domain";

type Row = Record<string, unknown>;
type QueryResult = { data?: unknown; error?: unknown; count?: number | null };

function str(row: Row, key: string, fallback = ""): string {
  const value = row[key];
  return typeof value === "string" ? value : fallback;
}

function optionalStr(row: Row, key: string): string | undefined {
  const value = row[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function num(row: Row, key: string, fallback = 0): number {
  const value = row[key];
  return typeof value === "number" ? value : Number(value ?? fallback) || fallback;
}

function bool(row: Row, key: string, fallback = false): boolean {
  return typeof row[key] === "boolean" ? (row[key] as boolean) : fallback;
}

function jsonObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function mapBusiness(row: Row): BusinessRecord {
  return {
    id: str(row, "id"),
    name: str(row, "name"),
    industry: str(row, "industry", "general"),
    contactEmail: optionalStr(row, "contact_email"),
    phone: optionalStr(row, "phone"),
    websiteUrl: optionalStr(row, "website_url"),
    status: str(row, "status", "active") as BusinessRecord["status"],
    createdAt: str(row, "created_at"),
  };
}

function mapLead(row: Row): LeadRecord {
  return {
    id: str(row, "id"),
    fullName: str(row, "full_name"),
    email: str(row, "email"),
    phone: optionalStr(row, "phone"),
    businessName: optionalStr(row, "business_name"),
    industry: str(row, "industry", "general"),
    requiredService: str(row, "required_service"),
    packageInterest: optionalStr(row, "package_interest"),
    projectDescription: str(row, "project_description"),
    budgetRange: optionalStr(row, "budget_range"),
    expectedTimeline: optionalStr(row, "expected_timeline"),
    businessSize: optionalStr(row, "business_size"),
    desiredOutcome: optionalStr(row, "desired_outcome"),
    automationRequirements: optionalStr(row, "automation_requirements"),
    industryRequirements: optionalStr(row, "industry_requirements"),
    enquirySource: str(row, "enquiry_source", "website_contact") as LeadRecord["enquirySource"],
    status: str(row, "status", "new") as LeadRecord["status"],
    assignedTo: optionalStr(row, "assigned_to"),
    convertedBusinessId: optionalStr(row, "converted_business_id"),
    nextFollowUpAt: optionalStr(row, "next_follow_up_at"),
    consentGiven: bool(row, "consent_given"),
    consentAt: optionalStr(row, "consent_at"),
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
  };
}

function mapProject(row: Row): ProjectRecord {
  return {
    id: str(row, "id"),
    projectCode: str(row, "project_code"),
    businessId: str(row, "business_id"),
    leadId: optionalStr(row, "lead_id"),
    managerId: optionalStr(row, "manager_id"),
    title: str(row, "title"),
    description: optionalStr(row, "description"),
    projectType: str(row, "project_type", "custom") as ProjectRecord["projectType"],
    status: str(row, "status", "scoping") as ProjectRecord["status"],
    progressPct: num(row, "progress_pct"),
    startDate: optionalStr(row, "start_date"),
    targetEndDate: optionalStr(row, "target_end_date"),
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
  };
}

function mapTask(row: Row): ProjectTask {
  return {
    id: str(row, "id"),
    projectId: str(row, "project_id"),
    milestoneId: optionalStr(row, "milestone_id"),
    assignedTo: optionalStr(row, "assigned_to"),
    title: str(row, "title"),
    description: optionalStr(row, "description"),
    priority: str(row, "priority", "medium") as ProjectTask["priority"],
    status: str(row, "status", "todo") as ProjectTask["status"],
    dueDate: optionalStr(row, "due_date"),
    createdAt: str(row, "created_at"),
  };
}

function mapTicket(row: Row): SupportTicket {
  return {
    id: str(row, "id"),
    ticketNumber: str(row, "ticket_number"),
    businessId: str(row, "business_id"),
    projectId: optionalStr(row, "project_id"),
    createdBy: str(row, "created_by"),
    assignedTo: optionalStr(row, "assigned_to"),
    subject: str(row, "subject"),
    category: str(row, "category", "general") as SupportTicket["category"],
    priority: str(row, "priority", "medium") as SupportTicket["priority"],
    status: str(row, "status", "open") as SupportTicket["status"],
    createdAt: str(row, "created_at"),
    updatedAt: str(row, "updated_at"),
  };
}

function mapFile(row: Row): ProjectFile {
  return {
    id: str(row, "id"),
    projectId: str(row, "project_id"),
    uploadedBy: optionalStr(row, "uploaded_by"),
    fileName: str(row, "file_name"),
    // Never serialize private storage paths into React Server Component props.
    storagePath: "",
    mimeType: str(row, "mime_type", "application/octet-stream"),
    sizeBytes: num(row, "size_bytes"),
    visibility: str(row, "visibility", "shared_with_client") as ProjectFile["visibility"],
    uploadStatus: str(row, "upload_status", "pending_upload") as ProjectFile["uploadStatus"],
    createdAt: str(row, "created_at"),
  };
}

function mapMilestone(row: Row): ProjectMilestone {
  return {
    id: str(row, "id"),
    projectId: str(row, "project_id"),
    title: str(row, "title"),
    description: optionalStr(row, "description"),
    sortOrder: num(row, "sort_order"),
    status: str(row, "status", "pending") as ProjectMilestone["status"],
    dueDate: optionalStr(row, "due_date"),
    clientFeedback: optionalStr(row, "client_feedback"),
    approvedAt: optionalStr(row, "approved_at"),
  };
}

function mapNotification(row: Row): NotificationItem {
  return {
    id: str(row, "id"),
    userId: str(row, "user_id"),
    title: str(row, "title"),
    body: str(row, "body"),
    linkUrl: optionalStr(row, "link_url"),
    readAt: optionalStr(row, "read_at"),
    createdAt: str(row, "created_at"),
  };
}

function mapProfile(row: Row, roles: AppRole[] = []): UserProfile {
  return {
    id: str(row, "id"),
    fullName: str(row, "full_name"),
    email: str(row, "email"),
    phone: optionalStr(row, "phone"),
    accountStatus: str(row, "account_status", "active") as UserProfile["accountStatus"],
    roles,
    createdAt: str(row, "created_at"),
    lastSeenAt: optionalStr(row, "last_seen_at"),
  };
}

function rows(result: QueryResult | null | undefined): Row[] {
  if (!Array.isArray(result?.data)) return [];
  return result.data.filter(
    (value): value is Row => Boolean(value) && typeof value === "object" && !Array.isArray(value)
  );
}

function hasError(results: Array<QueryResult | null | undefined>): boolean {
  return results.some((result) => Boolean(result?.error));
}

async function getNotifications(supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>, userId: string) {
  const result = await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30);
  return { data: rows(result as QueryResult).map(mapNotification), error: Boolean(result.error) };
}

export async function getSupabaseAdminDashboardData(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { data: null, loadError: true };
  const [leadResult, noteResult, businessResult, projectResult, taskResult, ticketResult, roleResult, profileResult, notificationResult] = await Promise.all([
    supabase.from("leads").select("*").order("created_at", { ascending: false }),
    supabase.from("lead_notes").select("*").order("created_at", { ascending: false }),
    supabase.from("businesses").select("*").order("created_at", { ascending: false }),
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    supabase.from("project_tasks").select("*").order("created_at", { ascending: false }),
    supabase.from("support_tickets").select("*").order("created_at", { ascending: false }),
    supabase.from("user_roles").select("user_id, role").in("role", ["staff", "admin"]),
    supabase.from("profiles").select("id, full_name, email, phone, account_status, created_at, last_seen_at"),
    getNotifications(supabase, userId),
  ]);
  const profiles = rows(profileResult as QueryResult);
  const roleRows = rows(roleResult as QueryResult);
  const staffIds = new Set(roleRows.map((row) => str(row, "user_id")));
  const staffRoleMap = new Map<string, AppRole[]>();
  for (const row of roleRows) {
    const id = str(row, "user_id");
    const current = staffRoleMap.get(id) ?? [];
    current.push(str(row, "role") as AppRole);
    staffRoleMap.set(id, current);
  }
  const profileMap = new Map(profiles.map((row) => [str(row, "id"), str(row, "full_name", "Team member")]));
  const notes: LeadNote[] = rows(noteResult as QueryResult).map((row) => ({
    id: str(row, "id"),
    leadId: str(row, "lead_id"),
    authorId: str(row, "author_id"),
    authorName: profileMap.get(str(row, "author_id")) ?? "Team member",
    body: str(row, "body"),
    isPinned: bool(row, "is_pinned"),
    createdAt: str(row, "created_at"),
  }));
  return {
    data: {
      leads: rows(leadResult as QueryResult).map(mapLead),
      leadNotes: notes,
      businesses: rows(businessResult as QueryResult).map(mapBusiness),
      projects: rows(projectResult as QueryResult).map(mapProject),
      tasks: rows(taskResult as QueryResult).map(mapTask),
      tickets: rows(ticketResult as QueryResult).map(mapTicket),
      staffUsers: profiles.filter((row) => staffIds.has(str(row, "id"))).map((row) => mapProfile(row, staffRoleMap.get(str(row, "id")) ?? [])),
      notifications: notificationResult.data,
    },
    loadError: hasError([leadResult, noteResult, businessResult, projectResult, taskResult, ticketResult, roleResult, profileResult]) || notificationResult.error,
  };
}

export async function getSupabaseStaffDashboardData(userId: string) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { data: null, loadError: true };
  const [projectResult, taskResult, leadResult, ticketResult, fileResult, notificationResult] = await Promise.all([
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    supabase.from("project_tasks").select("*").order("created_at", { ascending: false }),
    supabase.from("leads").select("*").order("created_at", { ascending: false }),
    supabase.from("support_tickets").select("*").order("created_at", { ascending: false }),
    supabase.from("project_files").select("*").is("deleted_at", null).order("created_at", { ascending: false }),
    getNotifications(supabase, userId),
  ]);
  return {
    data: {
      projects: rows(projectResult as QueryResult).map(mapProject),
      tasks: rows(taskResult as QueryResult).map(mapTask),
      assignedLeads: rows(leadResult as QueryResult).map(mapLead),
      assignedTickets: rows(ticketResult as QueryResult).map(mapTicket),
      files: rows(fileResult as QueryResult).map(mapFile),
      notifications: notificationResult.data,
    },
    loadError: hasError([projectResult, taskResult, leadResult, ticketResult, fileResult]) || notificationResult.error,
  };
}

export async function getSupabasePortalDashboardData(userId: string, businessIds: string[], canMutate: boolean) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { data: null, loadError: true };
  if (businessIds.length === 0) {
    const notificationResult = await getNotifications(supabase, userId);
    return {
      data: { businesses: [], projects: [], milestones: [], tasks: [], updates: [], files: [], tickets: [], ticketMessages: [], canMutate: false, notifications: notificationResult.data },
      loadError: notificationResult.error,
    };
  }

  const [businessResult, projectResult, ticketResult, notificationResult] = await Promise.all([
    supabase.from("businesses").select("*").in("id", businessIds),
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    supabase.from("support_tickets").select("*").in("business_id", businessIds).order("created_at", { ascending: false }),
    getNotifications(supabase, userId),
  ]);
  const projects = rows(projectResult as QueryResult).map(mapProject);
  const projectIds = projects.map((project) => project.id);
  const [milestoneResult, taskResult, updateResult, fileResult] = projectIds.length > 0
    ? await Promise.all([
        supabase.from("project_milestones").select("*").in("project_id", projectIds).order("sort_order", { ascending: true }),
        supabase.from("project_tasks").select("*").in("project_id", projectIds).order("created_at", { ascending: false }),
        supabase.from("project_updates").select("*").in("project_id", projectIds).eq("visibility", "client_visible").order("created_at", { ascending: false }),
        supabase.from("project_files").select("*").in("project_id", projectIds).eq("visibility", "shared_with_client").eq("upload_status", "verified").is("deleted_at", null).order("created_at", { ascending: false }),
      ])
    : [null, null, null, null];
  const tickets = rows(ticketResult as QueryResult).map(mapTicket);
  const ticketIds = tickets.map((ticket) => ticket.id);
  const messageResult = ticketIds.length > 0
    ? await supabase.from("ticket_messages").select("*").in("ticket_id", ticketIds).eq("is_internal", false).order("created_at", { ascending: true })
    : null;
  const senderIds = [...new Set(rows(messageResult as QueryResult).map((row) => str(row, "sender_id")).filter(Boolean))];
  const senderResult = senderIds.length > 0
    ? await supabase.from("profiles").select("id, full_name").in("id", senderIds)
    : null;
  const senderMap = new Map(rows(senderResult as QueryResult).map((row) => [str(row, "id"), str(row, "full_name", "Customer")]));
  const ticketMessages: TicketMessage[] = rows(messageResult as QueryResult).map((row) => ({
    id: str(row, "id"),
    ticketId: str(row, "ticket_id"),
    senderId: optionalStr(row, "sender_id"),
    senderName: senderMap.get(str(row, "sender_id")) ?? "Team member",
    body: str(row, "body"),
    isInternal: bool(row, "is_internal"),
    createdAt: str(row, "created_at"),
  }));
  const authorIds = [...new Set(rows(updateResult as QueryResult).map((row) => str(row, "author_id")).filter(Boolean))];
  const authorResult = authorIds.length > 0
    ? await supabase.from("profiles").select("id, full_name").in("id", authorIds)
    : null;
  const authorMap = new Map(rows(authorResult as QueryResult).map((row) => [str(row, "id"), str(row, "full_name", "Zippyaero Team")]));
  const updates: ProjectUpdate[] = rows(updateResult as QueryResult).map((row) => ({
    id: str(row, "id"),
    projectId: str(row, "project_id"),
    authorId: optionalStr(row, "author_id"),
    authorName: authorMap.get(str(row, "author_id")) ?? "Zippyaero Team",
    title: str(row, "title"),
    body: str(row, "body"),
    visibility: "client_visible",
    createdAt: str(row, "created_at"),
  }));
  const businesses = rows(businessResult as QueryResult).map(mapBusiness);
  return {
    data: {
      businesses,
      projects,
      milestones: rows(milestoneResult as QueryResult).map(mapMilestone),
      tasks: rows(taskResult as QueryResult).map(mapTask),
      updates,
      files: rows(fileResult as QueryResult).map(mapFile),
      tickets,
      ticketMessages,
      canMutate,
      notifications: notificationResult.data,
    },
    loadError: hasError([businessResult, projectResult, ticketResult, notificationResult, milestoneResult, taskResult, updateResult, fileResult, messageResult, senderResult, authorResult]),
  };
}

export async function getSupabaseSuperAdminDashboardData() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { data: null, loadError: true };
  const [profileResult, roleResult, packageResult, templateResult, auditResult, settingsResult, userCount, leadCount, projectCount, ticketCount] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, phone, account_status, created_at, last_seen_at").order("created_at", { ascending: false }),
    supabase.from("user_roles").select("user_id, role"),
    supabase.from("pricing_packages").select("*").order("sort_order", { ascending: true }),
    supabase.from("website_templates").select("*").order("created_at", { ascending: false }),
    supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(30),
    supabase.from("platform_settings").select("key, value_json"),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("leads").select("id", { count: "exact", head: true }),
    supabase.from("projects").select("id", { count: "exact", head: true }).not("status", "in", "(completed,cancelled)"),
    supabase.from("support_tickets").select("id", { count: "exact", head: true }).not("status", "in", "(resolved,closed)"),
  ]);
  const roleMap = new Map<string, AppRole[]>();
  for (const row of rows(roleResult as QueryResult)) {
    const id = str(row, "user_id");
    roleMap.set(id, [...(roleMap.get(id) ?? []), str(row, "role") as AppRole]);
  }
  const users = rows(profileResult as QueryResult).map((row) => mapProfile(row, roleMap.get(str(row, "id")) ?? []));
  const packages: PricingPackage[] = rows(packageResult as QueryResult).map((row) => ({
    id: str(row, "id"),
    slug: str(row, "slug"),
    tierCode: str(row, "tier_code", "custom") as PricingPackage["tierCode"],
    name: str(row, "name"),
    tagline: str(row, "tagline"),
    startingPriceInr: typeof row.starting_price_inr === "number" ? row.starting_price_inr : null,
    startingPriceUsd: typeof row.starting_price_usd === "number" ? row.starting_price_usd : null,
    billingLabel: str(row, "billing_label", "Starting Estimate"),
    features: stringArray(row.features_json),
    isHighlighted: bool(row, "is_highlighted"),
    isActive: bool(row, "is_active", true),
    sortOrder: num(row, "sort_order"),
    updatedAt: str(row, "updated_at"),
  }));
  const templates: WebsiteTemplate[] = rows(templateResult as QueryResult).map((row) => {
    const theme = jsonObject(row.default_theme_json);
    return {
      id: str(row, "id"),
      slug: str(row, "slug"),
      name: str(row, "name"),
      industry: str(row, "industry") as WebsiteTemplate["industry"],
      version: str(row, "version", "1.0.0"),
      description: str(row, "description"),
      defaultTheme: {
        primary: str(theme, "primary", "#4A1025"),
        accent: str(theme, "accent", "#C8A46A"),
        surface: str(theme, "surface", "#F7F3EA"),
        headingFont: str(theme, "headingFont", "Manrope"),
      },
      defaultSections: stringArray(row.default_sections_json),
      status: str(row, "status", "ready") as WebsiteTemplate["status"],
    };
  });
  const auditLogs: AuditLogItem[] = rows(auditResult as QueryResult).map((row) => ({
    id: str(row, "id"),
    actorId: optionalStr(row, "actor_id"),
    actorRole: optionalStr(row, "actor_role"),
    action: str(row, "action"),
    resourceType: str(row, "resource_type"),
    resourceId: optionalStr(row, "resource_id"),
    details: jsonObject(row.details_json),
    createdAt: str(row, "created_at"),
  }));
  const settings = new Map(rows(settingsResult as QueryResult).map((row) => [str(row, "key"), jsonObject(row.value_json)]));
  const aiConfig = settings.get("aiAssistant") ?? {};
  const n8nConfig = settings.get("n8nIntegration") ?? {};
  const emailConfig = settings.get("emailNotifications") ?? {};
  const platformSettings: PlatformSettingsMap = {
    aiAssistant: {
      enabled: false,
      provider: (() => {
        const configured = str(aiConfig, "provider", process.env.AI_PROVIDER?.trim().toLowerCase() || "none");
        return configured === "openai" || configured === "gemini" ? configured : "none";
      })(),
      // The current assistant is deterministic rule-based logic, not a cloud LLM.
      mode: "local_rule_fallback",
    },
    n8nIntegration: {
      enabled: bool(n8nConfig, "enabled", isN8nConfigured()) && isN8nConfigured(),
      webhookConfigured: isN8nConfigured(),
    },
    emailNotifications: {
      enabled: bool(emailConfig, "enabled", isResendConfigured()) && isResendConfigured(),
      provider: isResendConfigured() ? "resend" : "unconfigured",
    },
  };
  return {
    data: {
      users,
      packages,
      templates,
      auditLogs,
      platformSettings,
      metrics: {
        totalUsers: userCount.count ?? 0,
        totalLeads: leadCount.count ?? 0,
        activeProjects: projectCount.count ?? 0,
        openTickets: ticketCount.count ?? 0,
      },
    },
    loadError: hasError([profileResult, roleResult, packageResult, templateResult, auditResult, settingsResult, userCount, leadCount, projectCount, ticketCount]),
  };
}
