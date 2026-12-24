import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { ProjectCreateSchema } from "@/lib/validation/schemas";
import { appendAuditLog, getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.roles, "projects:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = ProjectCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  const code = `ZA-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data, error } = await supabase
      .from("projects")
      .insert({
        project_code: code,
        business_id: parsed.data.businessId,
        manager_id: session.user.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        project_type: parsed.data.projectType,
        target_end_date: parsed.data.targetEndDate || null,
      })
      .select("*")
      .single();
    if (error) return operationFailure("db", "projects", "Could not complete the database operation.", 400);
    return NextResponse.json({ ok: true, project: data }, { status: 201 });
  }

  const store = getLocalStore();
  if (!store.businesses.some((b) => b.id === parsed.data.businessId)) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  const project = {
    id: `prj-${crypto.randomUUID().slice(0, 8)}`,
    projectCode: code,
    businessId: parsed.data.businessId,
    managerId: session.user.id,
    title: parsed.data.title,
    description: parsed.data.description || undefined,
    projectType: parsed.data.projectType,
    status: "scoping" as const,
    progressPct: 0,
    targetEndDate: parsed.data.targetEndDate || undefined,
    createdAt: now,
    updatedAt: now,
  };
  store.projects.unshift(project);
  appendAuditLog(session.user.id, session.roles[0], "project.created", "project", project.id);

  return NextResponse.json({ ok: true, project }, { status: 201 });
}
