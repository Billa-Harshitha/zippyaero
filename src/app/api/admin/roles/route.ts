import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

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
    !parsed.data.roles.includes("super_admin")
  ) {
    return NextResponse.json(
      { error: "Super Admin cannot remove their own super_admin role in this session." },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ error: "Admin client unavailable" }, { status: 503 });

    await admin.from("user_roles").delete().eq("user_id", parsed.data.targetUserId);
    const { error: insertErr } = await admin.from("user_roles").insert(
      parsed.data.roles.map((role) => ({
        user_id: parsed.data.targetUserId,
        role,
        granted_by: session.user.id,
      }))
    );
    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 400 });
    }
    if (parsed.data.accountStatus) {
      await admin
        .from("profiles")
        .update({ account_status: parsed.data.accountStatus })
        .eq("id", parsed.data.targetUserId);
    }
    await admin.from("audit_logs").insert({
      actor_id: session.user.id,
      actor_role: "super_admin",
      action: "user_roles.updated",
      resource_type: "profile",
      resource_id: parsed.data.targetUserId,
      details_json: { roles: parsed.data.roles, accountStatus: parsed.data.accountStatus },
    });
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

  return NextResponse.json({ ok: true, user: target });
}
