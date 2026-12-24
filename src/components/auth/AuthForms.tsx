"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle, CheckCircle2, Shield } from "lucide-react";

const DEV_DEMO_ACCOUNTS = [
  { id: "usr-super-admin", label: "Super Admin", email: "superadmin@demo.zippyaero.local", path: "/super-admin" },
  { id: "usr-admin", label: "Admin", email: "admin@demo.zippyaero.local", path: "/admin" },
  { id: "usr-staff", label: "Staff", email: "staff@demo.zippyaero.local", path: "/staff" },
  { id: "usr-customer", label: "Customer", email: "client@demo.zippyaero.local", path: "/portal" },
];

export function LoginForm({ showDevSandbox }: { showDevSandbox: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Login failed");
      } else {
        router.push(json.redirectTo ?? "/portal");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDevSwitch(userId: string, redirectPath: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "dev_switch", userId }),
      });
      if (res.ok) {
        router.push(redirectPath);
        router.refresh();
      } else {
        const json = await res.json();
        setError(json.error ?? "Unable to switch sandbox role");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleLogin} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold text-[#EAF1FF]">Sign In</h1>
          <p className="text-xs text-[#A1AAB8]">
            Access your Customer Portal, Staff tasks, or Agency Operations dashboard.
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="block text-xs text-[#A1AAB8] mb-1.5">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="text-xs text-[#A1AAB8]">
              Password
            </label>
            <Link href="/forgot-password" className="text-xs text-[#43E8F5] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#43E8F5] px-5 py-3 text-sm font-semibold text-[#070910] disabled:opacity-60"
        >
          <Lock className="h-4 w-4" />
          {loading ? "Signing In..." : "Sign In"}
        </button>

        <p className="text-center text-xs text-[#A1AAB8]">
          New client?{" "}
          <Link href="/register" className="font-semibold text-[#43E8F5] hover:underline">
            Create a customer account
          </Link>
        </p>
      </form>

      {showDevSandbox && (
        <div className="glass-panel rounded-2xl border border-amber-400/30 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <Shield className="h-4 w-4" />
            <span>Local Dev Sandbox (Supabase Not Connected)</span>
          </div>
          <p className="text-[11px] text-[#A1AAB8]">
            Supabase credentials are not configured yet. Preview role-isolated dashboards locally
            using the demonstration roles below:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEV_DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.id}
                type="button"
                disabled={loading}
                onClick={() => handleDevSwitch(acc.id, acc.path)}
                className="rounded-xl border border-white/10 bg-[#070910] px-3 py-2 text-left hover:border-[#43E8F5]/60 transition-colors"
              >
                <div className="text-xs font-semibold text-[#EAF1FF]">{acc.label}</div>
                <div className="truncate font-mono-tech text-[10px] text-[#A1AAB8]">
                  {acc.path}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consentGiven, setConsentGiven] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          fullName,
          email,
          password,
          consentGiven,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Registration failed");
      } else if (json.message) {
        setSuccessMsg(json.message);
      } else {
        router.push("/portal");
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleRegister} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-bold text-[#EAF1FF]">Create Client Account</h1>
        <p className="text-xs text-[#A1AAB8]">
          Self-registration creates a Customer workspace account. Privileged team roles require Super Admin authorization.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-[#43E8F5]/40 bg-[#43E8F5]/10 p-3 text-xs text-[#EAF1FF]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#43E8F5] mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      <div>
        <label htmlFor="reg-name" className="block text-xs text-[#A1AAB8] mb-1.5">
          Full Name *
        </label>
        <input
          id="reg-name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your full name"
          className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-email" className="block text-xs text-[#A1AAB8] mb-1.5">
          Work Email *
        </label>
        <input
          id="reg-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-password" className="block text-xs text-[#A1AAB8] mb-1.5">
          Password * (10+ chars, uppercase &amp; number)
        </label>
        <input
          id="reg-password"
          type="password"
          required
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="StrongPass123"
          className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
        />
      </div>

      <label className="flex items-start gap-2 text-xs text-[#A1AAB8] cursor-pointer">
        <input
          type="checkbox"
          required
          checked={consentGiven}
          onChange={(e) => setConsentGiven(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#8B5CF6]"
        />
        <span>
          I accept the{" "}
          <Link href="/privacy" className="text-[#43E8F5] hover:underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/terms" className="text-[#43E8F5] hover:underline">
            Terms
          </Link>
          .
        </span>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#43E8F5] px-5 py-3 text-sm font-semibold text-[#070910] disabled:opacity-60"
      >
        {loading ? "Creating Account..." : "Create Account"}
      </button>

      <p className="text-center text-xs text-[#A1AAB8]">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-[#43E8F5] hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "forgot_password",
          email,
          redirectTo: `${window.location.origin}/reset-password`,
        }),
      });
      const json = await res.json();
      setMessage(json.message ?? json.error ?? "Request processed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-bold text-[#EAF1FF]">Reset Password</h1>
        <p className="text-xs text-[#A1AAB8]">
          Enter your registered email to receive password reset instructions via our auth provider.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-[#43E8F5]/40 bg-[#43E8F5]/10 p-3 text-xs text-[#EAF1FF]">
          {message}
        </div>
      )}

      <div>
        <label htmlFor="fp-email" className="block text-xs text-[#A1AAB8] mb-1.5">
          Email Address
        </label>
        <input
          id="fp-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#43E8F5] px-5 py-3 text-sm font-semibold text-[#070910] disabled:opacity-60"
      >
        {loading ? "Sending..." : "Send Reset Link"}
      </button>

      <p className="text-center text-xs text-[#A1AAB8]">
        Remembered your password?{" "}
        <Link href="/login" className="font-semibold text-[#43E8F5] hover:underline">
          Back to login
        </Link>
      </p>
    </form>
  );
}
