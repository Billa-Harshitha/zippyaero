import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { TicketReplySchema } from "@/lib/validation/schemas";
import { getLocalStore } from "@/lib/data/local-store";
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

  const parsed = TicketReplySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  }

  const isAgencyStaffOrAdmin =
    hasPermission(session.roles, "tickets:read_all") || session.roles.includes("staff");

  // Customers can never post internal-only notes
  const isInternal = isAgencyStaffOrAdmin ? parsed.data.isInternal : false;

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data, error } = await supabase
      .from("ticket_messages")
      .insert({
        ticket_id: id,
        sender_id: session.user.id,
        body: parsed.data.body,
        is_internal: isInternal,
      })
      .select("*")
      .single();
    if (error) return operationFailure("db", "tickets.by_id.messages", "Could not complete the database operation.", 403);
    return NextResponse.json({ ok: true, message: data }, { status: 201 });
  }

  const store = getLocalStore();
  const ticket = store.tickets.find((t) => t.id === id);
  if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

  const isMember = session.businessMemberships.some(
    (bm) => bm.businessId === ticket.businessId && bm.memberRole !== "viewer"
  );
  const isAssignedStaff = session.roles.includes("staff") && ticket.assignedTo === session.user.id;
  const isAdmin = hasPermission(session.roles, "tickets:read_all");

  if (!isAdmin && !isAssignedStaff && !isMember) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const message = {
    id: `tm-${crypto.randomUUID().slice(0, 8)}`,
    ticketId: id,
    senderId: session.user.id,
    senderName: session.user.fullName,
    body: parsed.data.body,
    isInternal,
    createdAt: new Date().toISOString(),
  };
  store.ticketMessages.push(message);
  ticket.updatedAt = new Date().toISOString();

  return NextResponse.json({ ok: true, message }, { status: 201 });
}
