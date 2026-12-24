import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { LeadConvertSchema } from "@/lib/validation/schemas";
import { convertLeadInLocalStore } from "@/lib/data/local-store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.roles, "leads:convert")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = LeadConvertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const admin = createSupabaseAdminClient();
    if (!admin) return NextResponse.json({ error: "Admin DB client unavailable" }, { status: 503 });

    const { data, error } = await admin.rpc("convert_lead_to_customer", {
      p_lead_id: id,
      p_actor_id: session.user.id,
      p_business_name: parsed.data.businessName ?? null,
      p_create_project: parsed.data.createProject,
      p_project_title: parsed.data.projectTitle ?? null,
    });
    if (error) return operationFailure("db", "admin.leads.by_id.convert", "Could not complete the database operation.", 400);
    return NextResponse.json({ ok: true, result: data });
  }

  try {
    const result = convertLeadInLocalStore({
      leadId: id,
      actorId: session.user.id,
      businessName: parsed.data.businessName,
      createProject: parsed.data.createProject,
      projectTitle: parsed.data.projectTitle,
    });
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Conversion failed" },
      { status: 404 }
    );
  }
}
