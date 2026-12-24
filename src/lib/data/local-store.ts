import crypto from "node:crypto";
import {
  SEED_PORTFOLIO,
  SEED_PRICING_PACKAGES,
  SEED_SERVICES,
  SEED_TEMPLATES,
} from "./seed-data";
import type {
  AppRole,
  AuditLogItem,
  BusinessMember,
  BusinessRecord,
  LeadActivity,
  LeadNote,
  LeadRecord,
  LeadStatus,
  MilestoneStatus,
  NotificationItem,
  PlatformSettingsMap,
  PortfolioProject,
  PricingPackage,
  ProjectFile,
  ProjectMember,
  ProjectMilestone,
  ProjectRecord,
  ProjectTask,
  ProjectUpdate,
  ServiceItem,
  SupportTicket,
  TaskPriority,
  TaskStatus,
  TemplateConfig,
  TicketMessage,
  UserProfile,
  WebsiteTemplate,
} from "@/types/domain";

export interface LocalStoreState {
  profiles: UserProfile[];
  businesses: BusinessRecord[];
  businessMembers: BusinessMember[];
  services: ServiceItem[];
  pricingPackages: PricingPackage[];
  portfolioProjects: PortfolioProject[];
  leads: LeadRecord[];
  leadNotes: LeadNote[];
  leadActivities: LeadActivity[];
  projects: ProjectRecord[];
  projectMembers: ProjectMember[];
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  projectUpdates: ProjectUpdate[];
  projectFiles: ProjectFile[];
  tickets: SupportTicket[];
  ticketMessages: TicketMessage[];
  templates: WebsiteTemplate[];
  templateConfigs: TemplateConfig[];
  notifications: NotificationItem[];
  auditLogs: AuditLogItem[];
  platformSettings: PlatformSettingsMap;
  passwordResetTokens: Array<{
    id: string;
    userId: string;
    tokenHash: string;
    expiresAt: string;
    usedAt?: string;
    createdAt: string;
  }>;
}

export function hashLocalPassword(password: string, accountId: string): string {
  return crypto.pbkdf2Sync(password, `zippyaero-sandbox:${accountId}`, 120_000, 32, "sha256").toString("hex");
}

export function verifyLocalPassword(password: string, accountId: string, storedHash: string): boolean {
  const candidate = hashLocalPassword(password, accountId);
  const supplied = Buffer.from(candidate, "hex");
  const stored = Buffer.from(storedHash, "hex");
  return supplied.length === stored.length && crypto.timingSafeEqual(supplied, stored);
}

function createInitialState(): LocalStoreState {
  const now = "2026-12-13T10:00:00.000Z";
  return {
    profiles: [
      {
        id: "usr-super-admin",
        fullName: "Demo Super Admin",
        email: "superadmin@demo.zippyaero.local",
        accountStatus: "active",
        roles: ["super_admin"],
        createdAt: now,
        lastSeenAt: now,
        localPasswordHash: hashLocalPassword("ZippySuper123!", "usr-super-admin"),
      },
      {
        id: "usr-admin",
        fullName: "Demo Operations Admin",
        email: "admin@demo.zippyaero.local",
        accountStatus: "active",
        roles: ["admin"],
        createdAt: now,
        lastSeenAt: now,
        localPasswordHash: hashLocalPassword("ZippyAdmin123!", "usr-admin"),
      },
      {
        id: "usr-staff",
        fullName: "Demo Full-Stack Engineer",
        email: "staff@demo.zippyaero.local",
        accountStatus: "active",
        roles: ["staff"],
        createdAt: now,
        lastSeenAt: now,
        localPasswordHash: hashLocalPassword("ZippyStaff123!", "usr-staff"),
      },
      {
        id: "usr-customer",
        fullName: "Demo Client Owner",
        email: "client@demo.zippyaero.local",
        accountStatus: "active",
        roles: ["customer"],
        createdAt: now,
        lastSeenAt: now,
        localPasswordHash: hashLocalPassword("ZippyClient123!", "usr-customer"),
      },
    ],
    businesses: [
      {
        id: "biz-demo-aurora",
        name: "Aurora Care Clinic (Demo Workspace)",
        industry: "healthcare",
        contactEmail: "client@demo.zippyaero.local",
        status: "active",
        createdAt: now,
      },
    ],
    businessMembers: [
      {
        id: "bm-1",
        businessId: "biz-demo-aurora",
        userId: "usr-customer",
        memberRole: "owner",
      },
    ],
    services: structuredClone(SEED_SERVICES),
    pricingPackages: structuredClone(SEED_PRICING_PACKAGES),
    portfolioProjects: structuredClone(SEED_PORTFOLIO),
    leads: [
      {
        id: "lead-demo-1",
        fullName: "Rohan Mehta (Demo Lead)",
        email: "rohan.demo@example.invalid",
        businessName: "Mehta Dental Studio",
        industry: "healthcare",
        requiredService: "Website Design & Development",
        packageInterest: "standard",
        projectDescription:
          "Need a responsive clinic website with specialty pages and enquiry routing.",
        budgetRange: "$500 – $800",
        expectedTimeline: "4 weeks",
        enquirySource: "website_contact",
        status: "qualified",
        assignedTo: "usr-staff",
        consentGiven: true,
        consentAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ],
    leadNotes: [
      {
        id: "ln-1",
        leadId: "lead-demo-1",
        authorId: "usr-admin",
        authorName: "Demo Operations Admin",
        body: "Reviewed clinic requirements; aligns well with MedCore Clinic foundation + custom intake.",
        isPinned: true,
        createdAt: now,
      },
    ],
    leadActivities: [
      {
        id: "la-1",
        leadId: "lead-demo-1",
        actorId: "usr-admin",
        actorName: "Demo Operations Admin",
        activityType: "status_change",
        summary: "Qualified lead after initial scope review",
        createdAt: now,
      },
    ],
    projects: [
      {
        id: "prj-demo-1",
        projectCode: "ZA-2026-DEMO01",
        businessId: "biz-demo-aurora",
        managerId: "usr-admin",
        title: "Aurora Care Portal — Demonstration Project",
        description:
          "Demonstration project tracking UI tokens, role permissions, and milestone handoff.",
        projectType: "custom",
        status: "in_progress",
        progressPct: 60,
        startDate: "2026-12-01",
        targetEndDate: "2026-12-30",
        createdAt: now,
        updatedAt: now,
      },
    ],
    projectMembers: [
      {
        id: "pm-1",
        projectId: "prj-demo-1",
        userId: "usr-staff",
        projectRole: "lead",
      },
    ],
    milestones: [
      {
        id: "ms-1",
        projectId: "prj-demo-1",
        title: "Design System & Architecture",
        description: "Color tokens, responsive grids, and PostgreSQL RLS blueprint.",
        sortOrder: 1,
        status: "approved",
        dueDate: "2026-12-08",
        approvedAt: now,
      },
      {
        id: "ms-2",
        projectId: "prj-demo-1",
        title: "Portal & Enquiry Workflows",
        description: "Customer login, ticket threads, and validation suite.",
        sortOrder: 2,
        status: "ready_for_review",
        dueDate: "2026-12-20",
      },
    ],
    tasks: [
      {
        id: "tsk-1",
        projectId: "prj-demo-1",
        milestoneId: "ms-2",
        assignedTo: "usr-staff",
        title: "Verify RLS isolation across client workspaces",
        priority: "high",
        status: "in_progress",
        dueDate: "2026-12-18",
        createdAt: now,
      },
      {
        id: "tsk-2",
        projectId: "prj-demo-1",
        milestoneId: "ms-2",
        assignedTo: "usr-staff",
        title: "Responsive QA on tablet & mobile viewports",
        priority: "medium",
        status: "todo",
        dueDate: "2026-12-19",
        createdAt: now,
      },
    ],
    projectUpdates: [
      {
        id: "pu-1",
        projectId: "prj-demo-1",
        authorId: "usr-staff",
        authorName: "Demo Full-Stack Engineer",
        title: "Milestone 2 staged for client review",
        body: "Core portal views and ticket validation are ready for your review in the Milestones tab.",
        visibility: "client_visible",
        createdAt: now,
      },
    ],
    projectFiles: [
      {
        id: "pf-1",
        projectId: "prj-demo-1",
        uploadedBy: "usr-staff",
        fileName: "architecture-overview-demo.pdf",
        storagePath: "biz-demo-aurora/prj-demo-1/architecture-overview-demo.pdf",
        mimeType: "application/pdf",
        sizeBytes: 245760,
        visibility: "shared_with_client",
        uploadStatus: "verified",
        createdAt: now,
      },
    ],
    tickets: [
      {
        id: "tkt-demo-1",
        ticketNumber: "ZAT-1001",
        businessId: "biz-demo-aurora",
        projectId: "prj-demo-1",
        createdBy: "usr-customer",
        assignedTo: "usr-staff",
        subject: "Update clinic weekend hours on hero banner",
        category: "change_request",
        priority: "medium",
        status: "in_progress",
        createdAt: now,
        updatedAt: now,
      },
    ],
    ticketMessages: [
      {
        id: "tm-1",
        ticketId: "tkt-demo-1",
        senderId: "usr-customer",
        senderName: "Demo Client Owner",
        body: "Please update Saturday clinic hours to 9:00 AM – 2:00 PM IST.",
        isInternal: false,
        createdAt: now,
      },
    ],
    templates: structuredClone(SEED_TEMPLATES),
    templateConfigs: [
      {
        id: "tc-demo-1",
        templateId: "tpl-healthcare-1",
        businessId: "biz-demo-aurora",
        configName: "Aurora Care Theme Config",
        templateVersion: "1.0.0",
        themeOverrides: { primary: "#14B8A6", accent: "#43E8F5" },
        contentOverrides: {
          brandName: "Aurora Care Clinic",
          headline: "Compassionate care backed by modern diagnostics.",
          subheadline: "Book consultations or submit patient enquiries online in seconds.",
          ctaLabel: "Request Appointment",
          city: "Hyderabad",
        },
        isActive: true,
        updatedAt: now,
      },
    ],
    notifications: [
      {
        id: "ntf-1",
        userId: "usr-customer",
        title: "Milestone ready for review",
        body: "Portal & Enquiry Workflows is ready for your approval.",
        linkUrl: "/portal",
        createdAt: now,
      },
      {
        id: "ntf-2",
        userId: "usr-staff",
        title: "Assigned task due soon",
        body: "Verify RLS isolation across client workspaces.",
        linkUrl: "/staff",
        createdAt: now,
      },
    ],
    auditLogs: [
      {
        id: "aud-1",
        actorId: "usr-super-admin",
        actorRole: "super_admin",
        action: "platform.initialized_demo_store",
        resourceType: "system",
        details: { mode: "local_dev_sandbox" },
        createdAt: now,
      },
    ],
    platformSettings: {
      aiAssistant: {
        enabled: false,
        provider: "none",
        mode: "local_rule_fallback",
      },
      n8nIntegration: {
        enabled: false,
        webhookConfigured: false,
      },
      emailNotifications: {
        enabled: false,
        provider: "unconfigured",
      },
    },
    passwordResetTokens: [],
  };
}

declare global {
  var __zippyaeroLocalStore: LocalStoreState | undefined;
}

export function getLocalStore(): LocalStoreState {
  if (!globalThis.__zippyaeroLocalStore) {
    globalThis.__zippyaeroLocalStore = createInitialState();
  }
  return globalThis.__zippyaeroLocalStore;
}

export function resetLocalStoreForTest(): LocalStoreState {
  globalThis.__zippyaeroLocalStore = createInitialState();
  return globalThis.__zippyaeroLocalStore;
}

export function appendAuditLog(
  actorId: string | undefined,
  actorRole: AppRole | string | undefined,
  action: string,
  resourceType: string,
  resourceId?: string,
  details: Record<string, unknown> = {}
): void {
  const store = getLocalStore();
  store.auditLogs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actorId,
    actorRole,
    action,
    resourceType,
    resourceId,
    details,
    createdAt: new Date().toISOString(),
  });
}

export function addLeadToLocalStore(input: {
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
  enquirySource: LeadRecord["enquirySource"];
}): { lead: LeadRecord; duplicateDetected: boolean } {
  const store = getLocalStore();
  const normalizedEmail = input.email.trim().toLowerCase();
  const duplicate = store.leads.find(
    (l) => l.email.trim().toLowerCase() === normalizedEmail && l.status !== "lost"
  );

  const now = new Date().toISOString();
  const lead: LeadRecord = {
    id: `lead-${crypto.randomUUID().slice(0, 8)}`,
    fullName: input.fullName,
    email: input.email,
    phone: input.phone || undefined,
    businessName: input.businessName || undefined,
    industry: input.industry,
    requiredService: input.requiredService,
    packageInterest: input.packageInterest || undefined,
    projectDescription: input.projectDescription,
    budgetRange: input.budgetRange || undefined,
    expectedTimeline: input.expectedTimeline || undefined,
    businessSize: input.businessSize || undefined,
    desiredOutcome: input.desiredOutcome || undefined,
    automationRequirements: input.automationRequirements || undefined,
    industryRequirements: input.industryRequirements || undefined,
    enquirySource: input.enquirySource,
    status: "new",
    consentGiven: true,
    consentAt: now,
    createdAt: now,
    updatedAt: now,
  };

  store.leads.unshift(lead);
  store.leadActivities.unshift({
    id: `la-${crypto.randomUUID().slice(0, 8)}`,
    leadId: lead.id,
    activityType: "created",
    summary: duplicate
      ? `New enquiry captured (duplicate email flagged against ${duplicate.id})`
      : "New enquiry captured from website",
    createdAt: now,
  });

  // Notify admins
  for (const admin of store.profiles.filter(
    (p) => p.roles.includes("super_admin") || p.roles.includes("admin")
  )) {
    store.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      userId: admin.id,
      title: `New lead: ${lead.fullName}`,
      body: `${lead.requiredService} (${lead.industry})`,
      linkUrl: "/admin",
      createdAt: now,
    });
  }

  return { lead, duplicateDetected: Boolean(duplicate) };
}

export function convertLeadInLocalStore(params: {
  leadId: string;
  actorId: string;
  businessName?: string;
  createProject: boolean;
  projectTitle?: string;
}): { alreadyConverted: boolean; businessId: string; projectId?: string } {
  const store = getLocalStore();
  const lead = store.leads.find((l) => l.id === params.leadId);
  if (!lead) {
    throw new Error("Lead not found");
  }
  if (lead.status === "converted" && lead.convertedBusinessId) {
    return { alreadyConverted: true, businessId: lead.convertedBusinessId };
  }

  const now = new Date().toISOString();
  const emailLower = lead.email.trim().toLowerCase();
  let biz = store.businesses.find(
    (b) => b.contactEmail?.trim().toLowerCase() === emailLower
  );

  if (!biz) {
    biz = {
      id: `biz-${crypto.randomUUID().slice(0, 8)}`,
      name: params.businessName || lead.businessName || `${lead.fullName} Workspace`,
      industry: lead.industry,
      contactEmail: lead.email,
      phone: lead.phone,
      status: "active",
      createdAt: now,
    };
    store.businesses.unshift(biz);
  }

  const matchingUser = store.profiles.find(
    (p) => p.email.trim().toLowerCase() === emailLower
  );
  if (
    matchingUser &&
    !store.businessMembers.some(
      (bm) => bm.businessId === biz!.id && bm.userId === matchingUser.id
    )
  ) {
    store.businessMembers.push({
      id: `bm-${crypto.randomUUID().slice(0, 8)}`,
      businessId: biz.id,
      userId: matchingUser.id,
      memberRole: "owner",
    });
  }

  let projectId: string | undefined;
  if (params.createProject) {
    projectId = `prj-${crypto.randomUUID().slice(0, 8)}`;
    store.projects.unshift({
      id: projectId,
      projectCode: `ZA-${new Date().getFullYear()}-${crypto
        .randomUUID()
        .slice(0, 4)
        .toUpperCase()}`,
      businessId: biz.id,
      leadId: lead.id,
      managerId: lead.assignedTo || params.actorId,
      title: params.projectTitle || `${lead.requiredService} — ${biz.name}`,
      description: lead.projectDescription,
      projectType: "custom",
      status: "scoping",
      progressPct: 10,
      createdAt: now,
      updatedAt: now,
    });
  }

  lead.status = "converted";
  lead.convertedBusinessId = biz.id;
  lead.updatedAt = now;

  store.leadActivities.unshift({
    id: `la-${crypto.randomUUID().slice(0, 8)}`,
    leadId: lead.id,
    actorId: params.actorId,
    activityType: "converted",
    summary: `Converted lead to business ${biz.name}`,
    createdAt: now,
  });

  appendAuditLog(params.actorId, "admin", "lead.converted", "lead", lead.id, {
    businessId: biz.id,
    projectId,
  });

  return { alreadyConverted: false, businessId: biz.id, projectId };
}

export function updateLeadInLocalStore(params: {
  leadId: string;
  actorId: string;
  actorName: string;
  status?: LeadStatus;
  assignedTo?: string | null;
  nextFollowUpAt?: string | null;
  note?: string;
}): LeadRecord {
  const store = getLocalStore();
  const lead = store.leads.find((l) => l.id === params.leadId);
  if (!lead) throw new Error("Lead not found");
  const now = new Date().toISOString();

  if (params.status && params.status !== lead.status) {
    const prev = lead.status;
    lead.status = params.status;
    store.leadActivities.unshift({
      id: `la-${crypto.randomUUID().slice(0, 8)}`,
      leadId: lead.id,
      actorId: params.actorId,
      actorName: params.actorName,
      activityType: "status_change",
      summary: `Status changed from ${prev} to ${params.status}`,
      createdAt: now,
    });
  }
  if (params.assignedTo !== undefined) {
    lead.assignedTo = params.assignedTo || undefined;
  }
  if (params.nextFollowUpAt !== undefined) {
    lead.nextFollowUpAt = params.nextFollowUpAt || undefined;
  }
  if (params.note) {
    store.leadNotes.unshift({
      id: `ln-${crypto.randomUUID().slice(0, 8)}`,
      leadId: lead.id,
      authorId: params.actorId,
      authorName: params.actorName,
      body: params.note,
      isPinned: false,
      createdAt: now,
    });
    store.leadActivities.unshift({
      id: `la-${crypto.randomUUID().slice(0, 8)}`,
      leadId: lead.id,
      actorId: params.actorId,
      actorName: params.actorName,
      activityType: "note",
      summary: "Internal note added",
      createdAt: now,
    });
  }
  lead.updatedAt = now;
  return lead;
}

export function updateTaskStatusInLocalStore(
  taskId: string,
  status: TaskStatus,
  actorId: string
): ProjectTask {
  const store = getLocalStore();
  const task = store.tasks.find((t) => t.id === taskId);
  if (!task) throw new Error("Task not found");
  task.status = status;

  const projectTasks = store.tasks.filter((t) => t.projectId === task.projectId);
  const doneCount = projectTasks.filter((t) => t.status === "done").length;
  const project = store.projects.find((p) => p.id === task.projectId);
  if (project && projectTasks.length > 0) {
    project.progressPct = Math.round((doneCount / projectTasks.length) * 100);
    project.updatedAt = new Date().toISOString();
  }

  appendAuditLog(actorId, "staff", "task.status_updated", "project_task", taskId, {
    status,
  });
  return task;
}

export function createTaskInLocalStore(params: {
  projectId: string;
  milestoneId?: string;
  assignedTo?: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  dueDate?: string;
  actorId: string;
}): ProjectTask {
  const store = getLocalStore();
  const task: ProjectTask = {
    id: `tsk-${crypto.randomUUID().slice(0, 8)}`,
    projectId: params.projectId,
    milestoneId: params.milestoneId,
    assignedTo: params.assignedTo,
    title: params.title,
    description: params.description,
    priority: params.priority,
    status: "todo",
    dueDate: params.dueDate,
    createdAt: new Date().toISOString(),
  };
  store.tasks.unshift(task);
  appendAuditLog(params.actorId, "admin", "task.created", "project_task", task.id, {
    projectId: params.projectId,
  });
  return task;
}

export function decideMilestoneInLocalStore(params: {
  milestoneId: string;
  decision: Extract<MilestoneStatus, "approved" | "revision_requested">;
  feedback?: string;
  actorId: string;
}): ProjectMilestone {
  const store = getLocalStore();
  const ms = store.milestones.find((m) => m.id === params.milestoneId);
  if (!ms) throw new Error("Milestone not found");
  ms.status = params.decision;
  ms.clientFeedback = params.feedback || undefined;
  ms.approvedAt = params.decision === "approved" ? new Date().toISOString() : undefined;
  appendAuditLog(params.actorId, "customer", `milestone.${params.decision}`, "project_milestone", ms.id);
  return ms;
}
