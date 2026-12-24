import { readBoundedJson, operationFailure } from "@/lib/server/api-safety";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { TemplateConfigSaveSchema } from "@/lib/validation/schemas";
import { appendAuditLog, getLocalStore } from "@/lib/data/local-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasPermission(session.roles, "templates:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const input = await readBoundedJson(request);
  if (!input.ok) return input.response;
  const body = input.data;

  const parsed = TemplateConfigSaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid template configuration" },
      { status: 400 }
    );
  }

  if (session.mode === "supabase") {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });
    const themeOverrides = { primary: parsed.data.primaryColor, accent: parsed.data.accentColor };
    const contentOverrides = {
      brandName: parsed.data.brandName,
      headline: parsed.data.headline,
      subheadline: parsed.data.subheadline,
      ctaLabel: parsed.data.ctaLabel,
      city: parsed.data.city ?? "",
      headingFont: parsed.data.headingFont ?? "Manrope",
      imageUrl: parsed.data.imageUrl ?? "",
      enabledSections: parsed.data.enabledSections ?? [],
    };
    if (parsed.data.action === "publish") {
      const { data, error } = await supabase.rpc("publish_template_config_atomic", {
        p_template_id: parsed.data.templateId,
        p_config_name: parsed.data.configName,
        p_theme: themeOverrides,
        p_content: contentOverrides,
      });
      if (error || !data) return operationFailure("db", "template.publish", "Template configuration was not changed. Please retry after the database capability is verified.");
      return NextResponse.json({ ok: true, action: "publish", status: "publish_requested", config: data }, { status: 201 });
    }
    const { data, error } = await supabase
      .from("template_configs")
      .insert({
        template_id: parsed.data.templateId,
        config_name: parsed.data.configName,
        template_version: "1.0.0",
        theme_overrides_json: {
          primary: parsed.data.primaryColor,
          accent: parsed.data.accentColor,
        },
        content_overrides_json: {
          brandName: parsed.data.brandName,
          headline: parsed.data.headline,
          subheadline: parsed.data.subheadline,
          ctaLabel: parsed.data.ctaLabel,
          city: parsed.data.city ?? "",
          headingFont: parsed.data.headingFont ?? "Manrope",
          imageUrl: parsed.data.imageUrl ?? "",
          enabledSections: parsed.data.enabledSections ?? [],
        },
        is_active: parsed.data.action !== "generate",
        created_by: session.user.id,
      })
      .select("*")
      .single();
    if (error || !data) return operationFailure("db", "templates.configs", "Could not complete the database operation.", 400);
    return NextResponse.json({
      ok: true,
      action: parsed.data.action,
      status: parsed.data.action === "generate" ? "generated" : "saved",
      config: data,
    }, { status: 201 });
  }

  const store = getLocalStore();
  const tpl = store.templates.find((t) => t.id === parsed.data.templateId);
  if (!tpl) return NextResponse.json({ error: "Template not found" }, { status: 404 });

  if (parsed.data.action === "publish") {
    store.templateConfigs
      .filter((config) => config.templateId === tpl.id)
      .forEach((config) => {
        config.isActive = false;
      });
  }

  const config = {
    id: `tc-${crypto.randomUUID().slice(0, 8)}`,
    templateId: tpl.id,
    configName: parsed.data.configName,
    templateVersion: tpl.version,
    themeOverrides: {
      primary: parsed.data.primaryColor,
      accent: parsed.data.accentColor,
    },
    contentOverrides: {
      brandName: parsed.data.brandName,
      headline: parsed.data.headline,
      subheadline: parsed.data.subheadline,
      ctaLabel: parsed.data.ctaLabel,
      city: parsed.data.city,
      headingFont: parsed.data.headingFont,
      imageUrl: parsed.data.imageUrl,
      enabledSections: parsed.data.enabledSections,
    },
    isActive: parsed.data.action !== "generate",
    updatedAt: new Date().toISOString(),
  };
  store.templateConfigs.unshift(config);
  appendAuditLog(
    session.user.id,
    session.roles[0],
    `template_config.${parsed.data.action}`,
    "template_config",
    config.id
  );

  return NextResponse.json({
    ok: true,
    action: parsed.data.action,
    status: parsed.data.action === "publish"
      ? "publish_requested"
      : parsed.data.action === "generate"
        ? "generated"
        : "saved",
    config,
  }, { status: 201 });
}
