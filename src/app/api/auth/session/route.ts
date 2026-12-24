import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { DEV_SESSION_COOKIE, getCurrentSession } from "@/lib/auth/session";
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

async function readLimitedJson(request: Request, maxBytes = 16_384): Promise<unknown> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Request body is empty");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunks: string[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new RangeError("Request body exceeds the size limit");
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return JSON.parse(chunks.join("")) as unknown;
  } finally {
    reader.releaseLock();
  }
}

export async function GET() {
  const session = await getCurrentSession();
  return NextResponse.json({ session });
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
  }
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 16_384) {
    return NextResponse.json({ error: "Request body exceeds the 16 KB limit." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await readLimitedJson(request);
  } catch (error) {
    if (error instanceof RangeError) {
      return NextResponse.json({ error: "Request body exceeds the 16 KB limit." }, { status: 413 });
    }
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const action = typeof body === "object" && body !== null ? (body as Record<string, unknown>).action : undefined;

  if (action === "logout") {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      await supabase?.auth.signOut();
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
    const res = NextResponse.json({ ok: true, user: target });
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

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json({ error: "Auth service unavailable" }, { status: 503 });
      }
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: { full_name: parsed.data.fullName },
          emailRedirectTo: `${(process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(request.url).origin).replace(/\/$/, "")}/auth/confirm?next=/portal`,
        },
      });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({
        ok: true,
        message: "Account created. Please check your email to verify if confirmation is enabled.",
        userId: data.user?.id,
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

    const res = NextResponse.json({ ok: true, user: profile });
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
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 401 });
      }
      const session = await getCurrentSession();
      return NextResponse.json({
        ok: true,
        redirectTo: getPrimaryDashboardPath(session?.roles ?? ["customer"]),
      });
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
      user,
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
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const appOrigin = (
        process.env.NEXT_PUBLIC_APP_URL?.trim() || new URL(request.url).origin
      ).replace(/\/$/, "");
      await supabase?.auth.resetPasswordForEmail(emailParse.data.email, {
        redirectTo: `${appOrigin}/auth/confirm?next=/reset-password`,
      });
    } else if (process.env.NODE_ENV !== "production") {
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
        "If an account exists for that email, password reset instructions have been queued.",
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
