import { logOperationFailure } from "@/lib/server/api-safety";
import { cookies } from "next/headers";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocalStore } from "@/lib/data/local-store";
import type { AppRole, BusinessMember, UserProfile } from "@/types/domain";

export const DEV_SESSION_COOKIE = "za_dev_uid";

export function publicSessionUser(user: UserProfile): UserProfile {
  // Local sandbox hashes are still credentials; never serialize them to clients.
  const { localPasswordHash: _privateHash, ...publicUser } = user;
  void _privateHash;
  return publicUser;
}

export interface SessionContext {
  mode: "supabase" | "local_dev_sandbox";
  user: UserProfile;
  roles: AppRole[];
  businessMemberships: BusinessMember[];
}

export async function getCurrentSession(): Promise<SessionContext | null> {
  if (isSupabaseConfigured()) {
    try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;

    const [
      { data: profile, error: profileError },
      { data: roleRows, error: roleError },
      { data: bmRows, error: membershipError },
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("user_roles").select("role").eq("user_id", user.id),
      supabase
        .from("business_members")
        .select("id, business_id, user_id, member_role")
        .eq("user_id", user.id),
    ]);

    if (profileError || roleError || membershipError ||
      !profile || profile.account_status !== "active" || profile.deleted_at) {
      return null;
    }

    // A confirmed signup has an explicit customer role from the database
    // trigger. Missing roles are not an implicit grant.
    const allowedRoles: AppRole[] = ["super_admin", "admin", "staff", "customer"];
    const roles = (roleRows ?? [])
      .map((r) => r.role)
      .filter((role): role is AppRole => allowedRoles.includes(role as AppRole));
    if (roles.length === 0) return null;

    return {
      mode: "supabase",
      user: {
        id: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        phone: profile.phone ?? undefined,
        accountStatus: profile.account_status,
        roles,
        createdAt: profile.created_at,
        lastSeenAt: profile.last_seen_at ?? undefined,
      },
      roles,
      businessMemberships: (bmRows ?? []).map((bm) => ({
        id: bm.id,
        businessId: bm.business_id,
        userId: bm.user_id,
        memberRole: bm.member_role,
      })),
    };
    } catch {
      logOperationFailure("auth", "session.lookup", 503);
      return null;
    }
  }

  // Fail closed in production when Supabase is not configured
  if (process.env.NODE_ENV === "production") {
    return null;
  }

  const cookieStore = await cookies();
  const uid = cookieStore.get(DEV_SESSION_COOKIE)?.value;
  if (!uid) return null;

  const store = getLocalStore();
  const profile = store.profiles.find((p) => p.id === uid);
  if (!profile || profile.accountStatus !== "active") return null;

  return {
    mode: "local_dev_sandbox",
    user: publicSessionUser(profile),
    roles: profile.roles,
    businessMemberships: store.businessMembers.filter((bm) => bm.userId === profile.id),
  };
}
