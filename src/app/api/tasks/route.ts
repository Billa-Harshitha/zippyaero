import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { canAccessProjectAsStaff, hasPermission } from "@/lib/security/rbac";
import { TaskCreateSchema, TaskStatusUpdateSchema } from "@/lib/validation/schemas";
import {
  createTaskInLocalStore,
  getLocalStore,
  updateTaskStatusInLocalStore,
} from "@/lib/data/local-store";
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

  const parsed = TaskCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid task payload" },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data, error } = await supabase
      .from("project_tasks")
      .insert({
        project_id: parsed.data.projectId,
        milestone_id: parsed.data.milestoneId || null,
        assigned_to: parsed.data.assignedTo || null,
        created_by: session.user.id,
        title: parsed.data.title,
        description: parsed.data.description || null,
        priority: parsed.data.priority,
        due_date: parsed.data.dueDate || null,
      })
      .select("*")
      .single();
    if (error) return operationFailure("db", "tasks", "Could not complete the database operation.", 400);
    return NextResponse.json({ ok: true, task: data }, { status: 201 });
  }

  const task = createTaskInLocalStore({
    projectId: parsed.data.projectId,
    milestoneId: parsed.data.milestoneId,
    assignedTo: parsed.data.assignedTo,
    title: parsed.data.title,
    description: parsed.data.description,
    priority: parsed.data.priority,
    dueDate: parsed.data.dueDate,
    actorId: session.user.id,
  });
  return NextResponse.json({ ok: true, task }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.roles, "tasks:update_assigned")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const taskId = typeof body === "object" && body !== null ? String((body as Record<string, unknown>).taskId ?? "") : "";
  if (!taskId) {
    return NextResponse.json({ error: "taskId is required" }, { status: 400 });
  }

  const parsed = TaskStatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data, error } = await supabase
      .from("project_tasks")
      .update({ status: parsed.data.status })
      .eq("id", taskId)
      .select("*")
      .single();
    if (error) return operationFailure("db", "tasks", "Could not complete the database operation.", 403);
    return NextResponse.json({ ok: true, task: data });
  }

  const store = getLocalStore();
  const task = store.tasks.find((t) => t.id === taskId);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const project = store.projects.find((p) => p.id === task.projectId);
  const memberIds = store.projectMembers
    .filter((pm) => pm.projectId === task.projectId && pm.projectRole !== "client_contact")
    .map((pm) => pm.userId);

  const authorized =
    task.assignedTo === session.user.id ||
    canAccessProjectAsStaff(session.user.id, session.roles, project?.managerId, memberIds);

  if (!authorized) {
    return NextResponse.json({ error: "Forbidden: task is not assigned to you" }, { status: 403 });
  }

  const updated = updateTaskStatusInLocalStore(taskId, parsed.data.status, session.user.id);
  return NextResponse.json({ ok: true, task: updated });
}
