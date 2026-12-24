import { readBoundedJson } from "@/lib/server/api-safety";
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
  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = LeadUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update" },
      { status: 400 }
    );
  }

  if (parsed.data.assignedTo !== undefined && !canReadAll) {
    return NextResponse.json({ error: "Forbidden: only administrators can assign leads." }, { status: 403 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.status) updates.status = parsed.data.status;
  if (parsed.data.assignedTo !== undefined) updates.assigned_to = parsed.data.assignedTo;
  if (parsed.data.nextFollowUpAt !== undefined) updates.next_follow_up_at = parsed.data.nextFollowUpAt;
  const hasUpdates = Object.keys(updates).length > 0;
  if (!hasUpdates && !parsed.data.note) {
    return NextResponse.json({ error: "No lead changes were provided." }, { status: 400 });
  }
  // A note insert and lead update are separate DB statements; keep requests atomic.
  if (hasUpdates && parsed.data.note) {
    return NextResponse.json({ error: "Save lead changes and notes separately." }, { status: 400 });
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

    // RLS remains authoritative. Also restrict assigned-only staff explicitly and
    // verify that a visible row actually exists before attempting the operation.
    let lookup = supabase.from("leads").select("id").eq("id", id);
    if (!canReadAll) lookup = lookup.eq("assigned_to", session.user.id);
    const { data: lead, error: lookupError } = await lookup.maybeSingle();
    if (lookupError) return NextResponse.json({ error: "Could not verify lead access." }, { status: 400 });
    if (!lead) return NextResponse.json({ error: "Lead not found or unavailable." }, { status: 404 });

    if (hasUpdates) {
      let update = supabase.from("leads").update(updates).eq("id", id);
      if (!canReadAll) update = update.eq("assigned_to", session.user.id);
      const { data, error } = await update.select("id").maybeSingle();
      if (error) return NextResponse.json({ error: "Could not save the lead change." }, { status: 400 });
      if (!data) return NextResponse.json({ error: "Lead not found or unavailable." }, { status: 404 });
    }

    if (parsed.data.note) {
      const { error } = await supabase.from("lead_notes").insert({
        lead_id: id,
        author_id: session.user.id,
        body: parsed.data.note,
      });
      if (error) return NextResponse.json({ error: "Could not save the note. Your draft is still available." }, { status: 400 });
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
    assignedTo: parsed.data.assignedTo,
    nextFollowUpAt: parsed.data.nextFollowUpAt,
    note: parsed.data.note,
  });

  if (!updated) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  return NextResponse.json({ ok: true, lead: updated });
}
