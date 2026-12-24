import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocalStore } from "@/lib/data/local-store";
import { SEED_SERVICES, SEED_PORTFOLIO, SEED_TEMPLATES } from "@/lib/data/seed-data";

// This is an intentional public showcase, not a recovery path for a live
// database. No mutable local data or unapproved package prices are read here.
function publicPreviewEnabled(): boolean {
  return process.env.ZIPPYAERO_PUBLIC_PREVIEW === "true"
    && !isSupabaseConfigured();
}

function localSandboxEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && !isSupabaseConfigured();
}
import type {
  PortfolioProject,
  PricingPackage,
  ServiceItem,
  WebsiteTemplate,
} from "@/types/domain";

export async function getPublicServices(): Promise<ServiceItem[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (!error && data) {
        return data.map((s) => ({
          id: s.id,
          slug: s.slug,
          name: s.name,
          category: s.category,
          tagline: s.tagline,
          description: s.description,
          deliverables: Array.isArray(s.deliverables_json) ? s.deliverables_json : [],
          idealFor: s.ideal_for ?? "",
          isActive: s.is_active,
          sortOrder: s.sort_order,
        }));
      }
    }
  }
  if (isSupabaseConfigured()) return [];
  if (localSandboxEnabled()) return getLocalStore().services.filter((s) => s.isActive);
  if (publicPreviewEnabled()) return SEED_SERVICES.filter((s) => s.isActive);
  return [];
}

export async function getPublicPricingPackages(): Promise<PricingPackage[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("pricing_packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true });
      if (!error && data) {
        return data.map((p) => ({
          id: p.id,
          slug: p.slug,
          tierCode: p.tier_code,
          name: p.name,
          tagline: p.tagline,
          startingPriceInr: p.starting_price_inr,
          startingPriceUsd: p.starting_price_usd,
          billingLabel: p.billing_label,
          features: Array.isArray(p.features_json) ? p.features_json : [],
          isHighlighted: p.is_highlighted,
          isActive: p.is_active,
          sortOrder: p.sort_order,
          updatedAt: p.updated_at,
        }));
      }
    }
  }
  if (isSupabaseConfigured()) return [];
  if (localSandboxEnabled()) return getLocalStore().pricingPackages.filter((p) => p.isActive);
  // Preview deployments cannot imply that bundled illustrative prices
  // are current commercial offers.
  return [];
}

export async function getPublicPortfolio(): Promise<PortfolioProject[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("portfolio_projects")
        .select("*")
        .eq("is_published", true)
        .order("sort_order", { ascending: true });
      if (!error && data) {
        return data.map((item) => ({
          id: item.id,
          slug: item.slug,
          title: item.title,
          industry: item.industry,
          isDemonstration: item.is_demonstration,
          summary: item.summary,
          problemMd: item.problem_md,
          architectureMd: item.architecture_md,
          outcomeMd: item.outcome_md,
          techStack: Array.isArray(item.tech_stack) ? item.tech_stack : [],
          isPublished: item.is_published,
        }));
      }
    }
  }
  if (isSupabaseConfigured()) return [];
  if (localSandboxEnabled()) return getLocalStore().portfolioProjects.filter((p) => p.isPublished);
  if (publicPreviewEnabled()) return SEED_PORTFOLIO.filter((p) => p.isPublished && p.isDemonstration);
  return [];
}

export async function getPublicTemplates(): Promise<WebsiteTemplate[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from("website_templates")
        .select("*")
        .eq("status", "ready");
      if (!error && data) {
        return data.map((t) => ({
          id: t.id,
          slug: t.slug,
          name: t.name,
          industry: t.industry,
          version: t.version,
          description: t.description,
          defaultTheme: t.default_theme_json,
          defaultSections: Array.isArray(t.default_sections_json)
            ? t.default_sections_json
            : [],
          status: t.status,
        }));
      }
    }
  }
  if (isSupabaseConfigured()) return [];
  if (localSandboxEnabled()) return getLocalStore().templates.filter((t) => t.status === "ready");
  if (publicPreviewEnabled()) return SEED_TEMPLATES.filter((t) => t.status === "ready");
  return [];
}
