"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const localToken = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 10) {
      setError("Use at least 10 characters.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (localToken) {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "reset_password",
            token: localToken,
            password,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Reset link is invalid or expired.");
          return;
        }
        setMessage(json.message ?? "Password updated successfully.");
        window.setTimeout(() => router.replace("/login"), 1200);
        return;
      }
      if (!supabase) {
        setError("Password reset requires a configured authentication provider.");
        return;
      }
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setMessage("Password updated successfully.");
      window.setTimeout(() => router.replace("/login"), 1200);
    } catch {
      setError("Could not update your password. Please request a new reset link.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-5">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-bold text-[#EAF1FF]">Choose a New Password</h1>
        <p className="text-xs text-[#A1AAB8]">
          Use this page only after opening a valid password-reset link.
        </p>
      </div>
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="flex items-start gap-2 rounded-xl border border-[#43E8F5]/40 bg-[#43E8F5]/10 p-3 text-xs text-[#EAF1FF]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#43E8F5]" />
          <span>{message}</span>
        </div>
      )}
      <div>
        <label htmlFor="new-password" className="mb-1.5 block text-xs text-[#A1AAB8]">
          New Password
        </label>
        <input
          id="new-password"
          type="password"
          required
          minLength={10}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="confirm-password" className="mb-1.5 block text-xs text-[#A1AAB8]">
          Confirm Password
        </label>
        <input
          id="confirm-password"
          type="password"
          required
          minLength={10}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#070910] px-3.5 py-2.5 text-sm text-[#EAF1FF] focus:border-[#43E8F5] focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#4A1025] px-5 py-3 text-sm font-semibold text-[#F7F3EA] disabled:opacity-60"
      >
        <Lock className="h-4 w-4" />
        {loading ? "Updating..." : "Update Password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="text-sm text-[#69675f]">Loading reset form...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
