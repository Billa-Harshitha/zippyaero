import { operationFailure } from "@/lib/server/api-safety";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const canReadAll = hasPermission(session.roles, "leads:read_all");
  const canReadAssigned = hasPermission(session.roles, "leads:read_assigned");
  if (!canReadAll && !canReadAssigned) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const query = url.searchParams.get("q")?.trim().toLowerCase();

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    let dbQuery = supabase.from("leads").select("*").order("created_at", { ascending: false });
    if (!canReadAll) {
      dbQuery = dbQuery.eq("assigned_to", session.user.id);
    }
    if (status && status !== "all") {
      dbQuery = dbQuery.eq("status", status);
    }
    const { data, error } = await dbQuery;
    if (error) return operationFailure("db", "admin.leads", "Could not complete the database operation.", 500);
    return NextResponse.json({ leads: data ?? [] });
  }

  const store = getLocalStore();
  let leads = canReadAll
    ? store.leads
    : store.leads.filter((l) => l.assignedTo === session.user.id);

  if (status && status !== "all") {
    leads = leads.filter((l) => l.status === status);
  }
  if (query) {
    leads = leads.filter(
      (l) =>
        l.fullName.toLowerCase().includes(query) ||
        l.email.toLowerCase().includes(query) ||
        (l.businessName ?? "").toLowerCase().includes(query) ||
        l.requiredService.toLowerCase().includes(query)
    );
  }

  return NextResponse.json({ leads });
}
