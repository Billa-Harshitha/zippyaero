import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/lib/auth/session";
import { getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MarkReadSchema = z.object({
  notificationId: z.string().min(1),
});

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = MarkReadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notificationId" }, { status: 400 });
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data, error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", parsed.data.notificationId)
      .eq("user_id", session.user.id)
      .select("id")
      .maybeSingle();
    if (error) return operationFailure("db", "notifications", "Could not complete the database operation.", 400);
    if (!data) return NextResponse.json({ error: "Notification not found or unavailable." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  const store = getLocalStore();
  const notif = store.notifications.find(
    (n) => n.id === parsed.data.notificationId && n.userId === session.user.id
  );
  if (!notif) return NextResponse.json({ error: "Not found" }, { status: 404 });
  notif.readAt = new Date().toISOString();
  return NextResponse.json({ ok: true, notification: notif });
}
