import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { LeadUpdateSchema } from "@/lib/validation/schemas";
import { getLocalStore, updateLeadInLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const canReadAll = hasPermission(session.roles, "leads:read_all");
  const canReadAssigned = hasPermission(session.roles, "leads:read_assigned");
  if (!canReadAll && !canReadAssigned) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = LeadUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update" },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

    const updates: Record<string, unknown> = {};
    if (parsed.data.status) updates.status = parsed.data.status;
    if (parsed.data.assignedTo !== undefined && canReadAll) {
      updates.assigned_to = parsed.data.assignedTo;
    }
    if (parsed.data.nextFollowUpAt !== undefined) {
      updates.next_follow_up_at = parsed.data.nextFollowUpAt;
    }

    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.from("leads").update(updates).eq("id", id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (parsed.data.note) {
      await supabase.from("lead_notes").insert({
        lead_id: id,
        author_id: session.user.id,
        body: parsed.data.note,
      });
    }
    return NextResponse.json({ ok: true });
  }

  const store = getLocalStore();
  const target = store.leads.find((l) => l.id === id);
  if (!target) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  if (!canReadAll && target.assignedTo !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = updateLeadInLocalStore({
    leadId: id,
    actorId: session.user.id,
    actorName: session.user.fullName,
    status: parsed.data.status,
    assignedTo: canReadAll ? parsed.data.assignedTo : undefined,
    nextFollowUpAt: parsed.data.nextFollowUpAt,
    note: parsed.data.note,
  });

  return NextResponse.json({ ok: true, lead: updated });
}
