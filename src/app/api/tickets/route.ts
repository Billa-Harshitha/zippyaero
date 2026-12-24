import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { SupportTicketCreateSchema } from "@/lib/validation/schemas";
import { appendAuditLog, getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = SupportTicketCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid ticket payload" },
      { status: 400 }
    );
  }

  const isAdmin = hasPermission(session.roles, "tickets:read_all");
  const membership = session.businessMemberships.find(
    (bm) => bm.businessId === parsed.data.businessId
  );
  if (!isAdmin && (!membership || membership.memberRole === "viewer")) {
    return NextResponse.json(
      { error: "Forbidden: cannot create tickets for this business" },
      { status: 403 }
    );
  }

  const ticketNum = `ZAT-${crypto.randomUUID().slice(0, 13).toUpperCase()}`;

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data: ticket, error } = await supabase.rpc("create_support_ticket_atomic", {
      p_ticket_number: ticketNum,
      p_business_id: parsed.data.businessId,
      p_project_id: parsed.data.projectId || null,
      p_subject: parsed.data.subject,
      p_category: parsed.data.category,
      p_priority: parsed.data.priority,
      p_message: parsed.data.message,
    });
    if (error || !ticket) {
      return operationFailure("db", "ticket.create", "Ticket could not be created safely. Your draft has not been cleared.");
    }
    return NextResponse.json({ ok: true, ticket }, { status: 201 });
  }

  const store = getLocalStore();
  if (!store.businesses.some((b) => b.id === parsed.data.businessId) ||
      (parsed.data.projectId && !store.projects.some((p) => p.id === parsed.data.projectId && p.businessId === parsed.data.businessId))) {
    return NextResponse.json({ error: "Business or project not found or unavailable." }, { status: 404 });
  }
  const now = new Date().toISOString();
  const ticket = {
    id: `tkt-${crypto.randomUUID().slice(0, 8)}`,
    ticketNumber: ticketNum,
    businessId: parsed.data.businessId,
    projectId: parsed.data.projectId,
    createdBy: session.user.id,
    subject: parsed.data.subject,
    category: parsed.data.category,
    priority: parsed.data.priority,
    status: "open" as const,
    createdAt: now,
    updatedAt: now,
  };
  store.tickets.unshift(ticket);
  store.ticketMessages.push({
    id: `tm-${crypto.randomUUID().slice(0, 8)}`,
    ticketId: ticket.id,
    senderId: session.user.id,
    senderName: session.user.fullName,
    body: parsed.data.message,
    isInternal: false,
    createdAt: now,
  });

  appendAuditLog(session.user.id, session.roles[0], "ticket.created", "support_ticket", ticket.id);
  return NextResponse.json({ ok: true, ticket }, { status: 201 });
}
