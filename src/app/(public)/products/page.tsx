import React from "react";
import { TemplateStudioPreview } from "@/components/factory/TemplateStudioPreview";
import { getPublicTemplates } from "@/lib/data/repository";
import { getCurrentSession } from "@/lib/auth/session";
import { hasPermission } from "@/lib/security/rbac";
import { PublicCtaBand, PublicPageHero } from "@/components/public/PublicPageShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Products & Website Factory",
  description:
    "Reusable industry website templates, configurable themes, and the Zippyaero client portal architecture.",
};

export default async function ProductsPage() {
  const [templates, session] = await Promise.all([
    getPublicTemplates(),
    getCurrentSession(),
  ]);
  const canSave = session ? hasPermission(session.roles, "templates:manage") : false;

  return (
    <div className="public-content">
      <PublicPageHero
        variant="product"
        eyebrow="Website Factory"
        title={<>Reusable foundations. Distinctive final experiences.</>}
        description="Explore configurable industry templates, shared design tokens, versioned layouts, and a clear path from preview to production."
        primaryHref="/contact?service=Industry%20Website%20Factory"
        primaryLabel="Launch a template site"
        secondaryHref="/solutions"
        secondaryLabel="Browse industries"
      />
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        {templates.length ? <TemplateStudioPreview templates={templates} canSaveConfig={canSave} /> : <div className="premium-card rounded-2xl p-7"><h2 className="font-heading text-xl font-semibold">Template catalog unavailable</h2><p className="mt-3 text-sm">No published templates are available right now. Try the industry dashboard demonstrations from the navigation.</p></div>}
      </div>
      <PublicCtaBand
        title="Move from template preview to a managed launch."
        description="We can configure, brand, validate, and integrate a reusable website foundation with the operational workflows your team needs."
      />
    </div>
  );
}
