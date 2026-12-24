import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import { NextResponse } from "next/server";
import { getCurrentSession, publicSessionUser } from "@/lib/auth/session";
import { canAssignPrivilegedRole } from "@/lib/security/rbac";
import { RoleChangeSchema } from "@/lib/validation/schemas";
import { appendAuditLog, getLocalStore } from "@/lib/data/local-store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Strictly Super Admin only — Admin, Staff, Customer cannot grant/elevate roles
  if (!canAssignPrivilegedRole(session.roles)) {
    return NextResponse.json(
      { error: "Only Super Admin can modify roles or account permissions." },
      { status: 403 }
    );
  }

  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = RoleChangeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }

  // Prevent locking out the sole super_admin via self-demotion accidentally
  if (
    parsed.data.targetUserId === session.user.id &&
    (!parsed.data.roles.includes("super_admin") || (parsed.data.accountStatus && parsed.data.accountStatus !== "active"))
  ) {
    return NextResponse.json(
      { error: "Super Admin cannot remove their own privileged access or suspend their own account." },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ error: "Admin client unavailable" }, { status: 503 });

    // Atomic role replacement, status change and audit. No legacy
    // delete-then-insert fallback if migration is not installed.
    const { data, error } = await admin.rpc("replace_user_roles_atomic", {
      p_actor_id: session.user.id,
      p_target_id: parsed.data.targetUserId,
      p_roles: parsed.data.roles,
      p_account_status: parsed.data.accountStatus ?? null,
    });
    if (error || data !== true) {
      return operationFailure("db", "admin.roles", "Role update could not be completed safely. Contact your administrator.");
    }
    return NextResponse.json({ ok: true });
  }

  const store = getLocalStore();
  const target = store.profiles.find((p) => p.id === parsed.data.targetUserId);
  if (!target) return NextResponse.json({ error: "User not found" }, { status: 404 });

  target.roles = parsed.data.roles;
  if (parsed.data.accountStatus) {
    target.accountStatus = parsed.data.accountStatus;
  }

  appendAuditLog(
    session.user.id,
    "super_admin",
    "user_roles.updated",
    "profile",
    target.id,
    { roles: target.roles, accountStatus: target.accountStatus }
  );

  return NextResponse.json({ ok: true, user: publicSessionUser(target) });
}
