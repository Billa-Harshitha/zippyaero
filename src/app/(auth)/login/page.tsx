import React from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/AuthForms";
import { getCurrentSession } from "@/lib/auth/session";
import { getPrimaryDashboardPath } from "@/lib/security/rbac";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export const metadata = { title: "Login" };

export default async function LoginPage() {
  const session = await getCurrentSession();
  if (session) {
    redirect(getPrimaryDashboardPath(session.roles));
  }
  const showDevSandbox = !isSupabaseConfigured() && process.env.NODE_ENV !== "production";

  return <LoginForm showDevSandbox={showDevSandbox} />;
}
