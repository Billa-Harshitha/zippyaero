import { logOperationFailure, operationFailure, readBoundedJson } from "@/lib/server/api-safety";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { DEV_SESSION_COOKIE, getCurrentSession, publicSessionUser } from "@/lib/auth/session";
import { getLocalStore, appendAuditLog, hashLocalPassword, verifyLocalPassword } from "@/lib/data/local-store";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LoginSchema, RegisterSchema } from "@/lib/validation/schemas";
import { getPrimaryDashboardPath } from "@/lib/security/rbac";
import { checkRateLimit, hashIpAddress } from "@/lib/security/rate-limit";

const DevSwitchSchema = z.object({
  action: z.literal("dev_switch"),
  userId: z.string().min(1),
});

function getAuthOrigin(request: Request): string | null {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw && process.env.NODE_ENV === "production") return null;
  try {
    const url = new URL(raw || request.url);
    if (url.username || url.password || (raw && (url.pathname !== "/" || url.search || url.hash))) return null;
    if (!["http:", "https:"].includes(url.protocol)) return null;
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return null;
    return url.origin;
  } catch { return null; }
}

function rateLimitAuthRequest(request: Request, action: "register" | "forgot_password", email: string) {
  const sourceIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim() || "unknown-client";
  const emailKey = crypto.createHash("sha256").update(email.toLowerCase()).digest("hex");
  const account = checkRateLimit(`${action}:email:${emailKey}`, 5, 15 * 60 * 1000);
  const ip = checkRateLimit(`${action}:ip:${hashIpAddress(sourceIp)}`, 20, 15 * 60 * 1000);
  return account.allowed && ip.allowed;
}

export async function GET() {
  const session = await getCurrentSession();
  return NextResponse.json({ session });
}

export async function POST(request: Request) {
  const input = await readBoundedJson(request, 16 * 1024);
  if (!input.ok) return input.response;
  const body = input.data;
  const action = typeof body === "object" && body !== null ? (body as Record<string, unknown>).action : undefined;

  if (action === "logout") {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) return operationFailure("auth", "logout.client", "Sign-out could not be verified. Please retry.");
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) return operationFailure("auth", "logout.provider", "Sign-out could not be verified. Please retry.");
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.delete(DEV_SESSION_COOKIE);
    return res;
  }

  if (action === "dev_switch") {
    if (isSupabaseConfigured() || process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Local sandbox role switching is disabled when Supabase or production mode is active." },
        { status: 403 }
      );
    }
    const parsed = DevSwitchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid userId" }, { status: 400 });
    }
    const store = getLocalStore();
    const target = store.profiles.find((p) => p.id === parsed.data.userId);
    if (!target || target.accountStatus !== "active") {
      return NextResponse.json({ error: "User not found or inactive" }, { status: 404 });
    }
    const res = NextResponse.json({ ok: true, user: publicSessionUser(target) });
    res.cookies.set(DEV_SESSION_COOKIE, target.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    return res;
  }

  if (action === "dev_create_reset_token") {
    if (isSupabaseConfigured() || process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Local reset tokens are disabled." }, { status: 403 });
    }
    const parsed = z
      .object({ email: z.string().trim().email() })
      .safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }
    const store = getLocalStore();
    const user = store.profiles.find(
      (profile) => profile.email.toLowerCase() === parsed.data.email.toLowerCase()
    );
    if (!user) {
      return NextResponse.json({ error: "Local account not found" }, { status: 404 });
    }
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    store.passwordResetTokens.push({
      id: `prt-${crypto.randomUUID().slice(0, 8)}`,
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, resetToken: token });
  }

  if (action === "register") {
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation failed" },
        { status: 400 }
      );
    }

    if (!rateLimitAuthRequest(request, "register", parsed.data.email)) {
      return NextResponse.json({ error: "Too many registration attempts. Please wait before retrying." }, { status: 429 });
    }
    if (isSupabaseConfigured()) {
      const origin = getAuthOrigin(request);
      if (!origin) return operationFailure("auth", "register.origin", "Registration is not configured for this environment.");
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Auth service unavailable" }, { status: 503 });
      }
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName },
          emailRedirectTo: `${origin}/auth/confirm?next=/portal`,
        },
      });
      if (error) return operationFailure("auth", "register.provider", "Registration could not be completed. Please try again.", 400);
      return NextResponse.json({
        ok: true,
        message: "If your account is eligible, check your email for confirmation instructions.",
      });
    }

    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Authentication provider not configured" }, { status: 503 });
    }

    const store = getLocalStore();
    const emailLower = parsed.data.email.toLowerCase();
    if (store.profiles.some((p) => p.email.toLowerCase() === emailLower)) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const now = new Date().toISOString();
    const newId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const profile = {
      id: newId,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      accountStatus: "active" as const,
      roles: ["customer" as const], // Always strictly customer on self-registration
      createdAt: now,
      lastSeenAt: now,
      localPasswordHash: hashLocalPassword(parsed.data.password, newId),
    };
    const bizId = `biz-${crypto.randomUUID().slice(0, 8)}`;
    store.profiles.push(profile);
    store.businesses.push({
      id: bizId,
      name: `${parsed.data.fullName} Workspace`,
      industry: "general",
      contactEmail: parsed.data.email,
      status: "active",
      createdAt: now,
    });
    store.businessMembers.push({
      id: `bm-${crypto.randomUUID().slice(0, 8)}`,
      businessId: bizId,
      userId: newId,
      memberRole: "owner",
    });
    appendAuditLog(newId, "customer", "auth.registered", "profile", newId);

    const res = NextResponse.json({ ok: true, user: publicSessionUser(profile) });
    res.cookies.set(DEV_SESSION_COOKIE, newId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    return res;
  }

  if (action === "login") {
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid credentials" },
        { status: 400 }
      );
    }

    // Best-effort in-process throttling for both account and source address.
    // Configure provider-side brute-force protection/WAF for distributed production deployments.
    const sourceIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || request.headers.get("x-real-ip")?.trim()
      || "unknown-client";
    const emailKey = crypto.createHash("sha256").update(parsed.data.email.toLowerCase()).digest("hex");
    const emailLimit = checkRateLimit(`login:email:${emailKey}`, 10, 15 * 60 * 1000);
    const ipLimit = checkRateLimit(`login:ip:${hashIpAddress(sourceIp)}`, 40, 15 * 60 * 1000);
    if (!emailLimit.allowed || !ipLimit.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait 15 minutes before trying again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Auth service unavailable" }, { status: 503 });
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });
      if (error) return operationFailure("auth", "login.provider", "Sign-in could not be completed with those credentials.", 401);
      const session = await getCurrentSession();
      if (!session) {
        // Supabase identity alone is not sufficient for application access.
        await supabase.auth.signOut({ scope: "local" });
        return operationFailure("auth", "login.authorization", "This account is not available for workspace access.", 403);
      }
      return NextResponse.json({ ok: true, redirectTo: getPrimaryDashboardPath(session.roles) });
    }

    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Authentication provider not configured" }, { status: 503 });
    }

    const store = getLocalStore();
    const user = store.profiles.find(
      (p) => p.email.toLowerCase() === parsed.data.email.toLowerCase()
    );
    if (!user || user.accountStatus !== "active") {
      return NextResponse.json(
        {
          error:
            "Account not found in local dev store. Use one of the Demo Role Sign-In buttons or register a new customer account.",
        },
        { status: 401 }
      );
    }
    if (
      !user.localPasswordHash ||
      !verifyLocalPassword(parsed.data.password, user.id, user.localPasswordHash)
    ) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const res = NextResponse.json({
      ok: true,
      user: publicSessionUser(user),
      redirectTo: getPrimaryDashboardPath(user.roles),
    });
    res.cookies.set(DEV_SESSION_COOKIE, user.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
    });
    return res;
  }

  if (action === "forgot_password") {
    const emailParse = z
      .object({
        email: z.string().trim().email(),
      })
      .safeParse(body);
    if (!emailParse.success) {
      return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    }
    if (!rateLimitAuthRequest(request, "forgot_password", emailParse.data.email)) {
      return NextResponse.json({ error: "Too many recovery requests. Please wait before retrying." }, { status: 429 });
    }
    if (isSupabaseConfigured()) {
      const appOrigin = getAuthOrigin(request);
      const supabase = await createSupabaseServerClient();
      if (!appOrigin || !supabase) return operationFailure("auth", "recovery.configure", "Recovery is unavailable at the moment.");
      const { error } = await supabase.auth.resetPasswordForEmail(emailParse.data.email, {
        redirectTo: `${appOrigin}/auth/confirm?next=/reset-password`,
      });
      // Preserve account-enumeration privacy. Reject genuine provider failures without publishing details.
      if (error) {
        logOperationFailure("auth", "recovery.provider", 503);
        return NextResponse.json({ error: "Recovery could not be processed right now. Please try again later." }, { status: 503 });
      }
    } else if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Password recovery is unavailable." }, { status: 503 });
    } else {
      const store = getLocalStore();
      const user = store.profiles.find(
        (profile) => profile.email.toLowerCase() === emailParse.data.email
      );
      if (user) {
        const token = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        const now = Date.now();
        store.passwordResetTokens.push({
          id: `prt-${crypto.randomUUID().slice(0, 8)}`,
          userId: user.id,
          tokenHash,
          expiresAt: new Date(now + 30 * 60 * 1000).toISOString(),
          createdAt: new Date(now).toISOString(),
        });
        appendAuditLog(user.id, "customer", "auth.password_reset_requested", "profile", user.id);
      }
    }
    // Uniform response to prevent account enumeration
    return NextResponse.json({
      ok: true,
      message:
        "If an eligible account exists and email recovery is enabled, follow any instructions you receive.",
    });
  }

  if (action === "reset_password") {
    const parsed = z
      .object({
        token: z.string().trim().min(32).max(128),
        password: z
          .string()
          .min(10)
          .regex(/[A-Z]/)
          .regex(/[0-9]/),
      })
      .safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid or expired reset request." }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Use the configured Supabase recovery callback to update the password." },
        { status: 400 }
      );
    }

    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Password reset is unavailable." }, { status: 503 });
    }

    const store = getLocalStore();
    const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
    const reset = store.passwordResetTokens.find(
      (item) => item.tokenHash === tokenHash && !item.usedAt
    );
    if (
      !reset ||
      new Date(reset.expiresAt).getTime() <= Date.now()
    ) {
      return NextResponse.json({ error: "Reset link is invalid or expired." }, { status: 400 });
    }

    const user = store.profiles.find((profile) => profile.id === reset.userId);
    if (!user) {
      return NextResponse.json({ error: "Reset link is invalid." }, { status: 400 });
    }

    user.localPasswordHash = hashLocalPassword(parsed.data.password, user.id);
    reset.usedAt = new Date().toISOString();
    appendAuditLog(user.id, user.roles[0], "auth.password_reset_completed", "profile", user.id);
    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  }

  return NextResponse.json({ error: "Unsupported auth action" }, { status: 400 });
}
