import { NextResponse } from "next/server";
import { AiAssistantQuerySchema } from "@/lib/validation/schemas";
import { checkRateLimit, hashIpAddress } from "@/lib/security/rate-limit";
import { runEnquiryAssistant } from "@/lib/integrations/ai-assistant";

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local-client";
  const rl = checkRateLimit(`ai:${hashIpAddress(ip)}`, 15, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Assistant rate limit reached. Please try again shortly." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = AiAssistantQuerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid prompt" },
      { status: 400 }
    );
  }

  const result = await runEnquiryAssistant(parsed.data.message, parsed.data.context);
  return NextResponse.json(result);
}
