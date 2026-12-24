import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { PricingPackageUpdateSchema } from "@/lib/validation/schemas";
import { appendAuditLog, getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.roles, "pricing:edit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = PricingPackageUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation failed" },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const { data, error } = await supabase
      .from("pricing_packages")
      .update({
        name: parsed.data.name,
        tagline: parsed.data.tagline,
        starting_price_inr: parsed.data.startingPriceInr,
        starting_price_usd: parsed.data.startingPriceUsd,
        billing_label: parsed.data.billingLabel,
        features_json: parsed.data.features,
        is_highlighted: parsed.data.isHighlighted,
        updated_by: session.user.id,
      })
      .eq("id", parsed.data.id)
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true, package: data });
  }

  const store = getLocalStore();
  const pkg = store.pricingPackages.find((p) => p.id === parsed.data.id);
  if (!pkg) return NextResponse.json({ error: "Pricing package not found" }, { status: 404 });

  pkg.name = parsed.data.name;
  pkg.tagline = parsed.data.tagline;
  pkg.startingPriceInr = parsed.data.startingPriceInr;
  pkg.startingPriceUsd = parsed.data.startingPriceUsd;
  pkg.billingLabel = parsed.data.billingLabel;
  pkg.features = parsed.data.features;
  pkg.isHighlighted = parsed.data.isHighlighted;
  pkg.updatedAt = new Date().toISOString();

  appendAuditLog(session.user.id, session.roles[0], "pricing.updated", "pricing_package", pkg.id, {
    name: pkg.name,
    inr: pkg.startingPriceInr,
    usd: pkg.startingPriceUsd,
  });

  return NextResponse.json({ ok: true, package: pkg });
}
