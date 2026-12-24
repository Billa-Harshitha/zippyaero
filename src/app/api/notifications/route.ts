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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = MarkReadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid notificationId" }, { status: 400 });
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", parsed.data.notificationId)
      .eq("user_id", session.user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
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
