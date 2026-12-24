import type { AppRole, BusinessMemberRole } from "@/types/domain";

export type PermissionAction =
  | "roles:manage"
  | "platform_settings:write"
  | "pricing:edit"
  | "services:edit"
  | "templates:manage"
  | "leads:read_all"
  | "leads:read_assigned"
  | "leads:convert"
  | "projects:read_all"
  | "projects:manage"
  | "tasks:update_assigned"
  | "tickets:read_all"
  | "audit:read"
  | "portal:access";

const ROLE_PERMISSIONS: Record<AppRole, Set<PermissionAction>> = {
  super_admin: new Set<PermissionAction>([
    "roles:manage",
    "platform_settings:write",
    "pricing:edit",
    "services:edit",
    "templates:manage",
    "leads:read_all",
    "leads:read_assigned",
    "leads:convert",
    "projects:read_all",
    "projects:manage",
    "tasks:update_assigned",
    "tickets:read_all",
    "audit:read",
  ]),
  admin: new Set<PermissionAction>([
    "pricing:edit",
    "services:edit",
    "templates:manage",
    "leads:read_all",
    "leads:read_assigned",
    "leads:convert",
    "projects:read_all",
    "projects:manage",
    "tasks:update_assigned",
    "tickets:read_all",
    "audit:read",
  ]),
  staff: new Set<PermissionAction>([
    "leads:read_assigned",
    "tasks:update_assigned",
  ]),
  customer: new Set<PermissionAction>(["portal:access"]),
};

export function hasPermission(roles: AppRole[], action: PermissionAction): boolean {
  return roles.some((role) => ROLE_PERMISSIONS[role]?.has(action) ?? false);
}

export function getPrimaryDashboardPath(roles: AppRole[]): string {
  if (roles.includes("super_admin")) return "/super-admin";
  if (roles.includes("admin")) return "/admin";
  if (roles.includes("staff")) return "/staff";
  return "/portal";
}

export function canAssignPrivilegedRole(actorRoles: AppRole[]): boolean {
  return actorRoles.includes("super_admin");
}

export function canApproveMilestone(
  actorRoles: AppRole[],
  memberRole: BusinessMemberRole | null
): boolean {
  if (actorRoles.includes("super_admin") || actorRoles.includes("admin")) return true;
  return memberRole === "owner" || memberRole === "manager";
}

export function canAccessProjectAsStaff(
  actorId: string,
  actorRoles: AppRole[],
  projectManagerId: string | undefined,
  assignedMemberIds: string[]
): boolean {
  if (actorRoles.includes("super_admin") || actorRoles.includes("admin")) return true;
  if (!actorRoles.includes("staff")) return false;
  return projectManagerId === actorId || assignedMemberIds.includes(actorId);
}
