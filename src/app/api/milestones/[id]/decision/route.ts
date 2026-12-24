import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { canApproveMilestone } from "@/lib/security/rbac";
import { MilestoneDecisionSchema } from "@/lib/validation/schemas";
import { decideMilestoneInLocalStore, getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = MilestoneDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid decision" },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data, error } = await supabase
      .from("project_milestones")
      .update({
        status: parsed.data.decision,
        client_feedback: parsed.data.feedback ?? null,
        approved_by: parsed.data.decision === "approved" ? session.user.id : null,
        approved_at: parsed.data.decision === "approved" ? new Date().toISOString() : null,
      })
      .eq("id", id)
      .select("*")
      .single();
    if (error) return operationFailure("db", "milestones.by_id.decision", "Could not complete the database operation.", 403);
    return NextResponse.json({ ok: true, milestone: data });
  }

  const store = getLocalStore();
  const ms = store.milestones.find((m) => m.id === id);
  if (!ms) return NextResponse.json({ error: "Milestone not found" }, { status: 404 });

  const project = store.projects.find((p) => p.id === ms.projectId);
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const membership = session.businessMemberships.find(
    (bm) => bm.businessId === project.businessId
  );

  if (!canApproveMilestone(session.roles, membership?.memberRole ?? null)) {
    return NextResponse.json(
      { error: "Forbidden: insufficient business role to approve milestones" },
      { status: 403 }
    );
  }

  const updated = decideMilestoneInLocalStore({
    milestoneId: id,
    decision: parsed.data.decision,
    feedback: parsed.data.feedback,
    actorId: session.user.id,
  });

  return NextResponse.json({ ok: true, milestone: updated });
}
