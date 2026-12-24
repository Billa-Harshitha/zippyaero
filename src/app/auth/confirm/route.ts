import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const allowedOtpTypes = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function safeNextPath(value: string | null): string {
  // Only the two expected post-auth destinations are accepted. This avoids
  // open redirects, including encoded or browser-normalized path variants.
  return value === "/reset-password" ? "/reset-password" : "/portal";
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type") as EmailOtpType | null;
  const nextPath = safeNextPath(url.searchParams.get("next"));
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return NextResponse.redirect(new URL("/login?error=auth_not_configured", request.url));
  }

  let error: { message: string } | null = null;
  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && otpType && allowedOtpTypes.has(otpType)) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: otpType }));
  } else {
    return NextResponse.redirect(new URL("/login?error=invalid_auth_callback", request.url));
  }

  if (error) {
    return NextResponse.redirect(new URL("/login?error=auth_confirmation_failed", request.url));
  }

  return NextResponse.redirect(new URL(nextPath, request.url));
}
