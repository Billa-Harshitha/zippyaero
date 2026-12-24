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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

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

  const ticketNum = `ZAT-${crypto.randomInt(1000, 9999)}`;

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data: ticket, error } = await supabase
      .from("support_tickets")
      .insert({
        ticket_number: ticketNum,
        business_id: parsed.data.businessId,
        project_id: parsed.data.projectId || null,
        created_by: session.user.id,
        subject: parsed.data.subject,
        category: parsed.data.category,
        priority: parsed.data.priority,
      })
      .select("*")
      .single();
    if (error || !ticket) {
      return NextResponse.json({ error: error?.message ?? "Failed to create ticket" }, { status: 400 });
    }
    await supabase.from("ticket_messages").insert({
      ticket_id: ticket.id,
      sender_id: session.user.id,
      body: parsed.data.message,
      is_internal: false,
    });
    return NextResponse.json({ ok: true, ticket }, { status: 201 });
  }

  const store = getLocalStore();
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
