-- ============================================================================
-- ZIPPYAERO 2.0 — SEED DATA (DEMONSTRATION / CATALOG ITEMS ONLY)
-- Clearly labelled demonstration content; no fake testimonials or client metrics.
-- ============================================================================

INSERT INTO public.services (slug, name, category, tagline, description, deliverables_json, ideal_for, sort_order)
VALUES
  (
    'custom-websites',
    'Custom Business Websites',
    'web_development',
    'High-velocity, conversion-engineered websites tailored to your brand.',
    'Responsive Next.js websites built from first principles for speed, accessibility, and search visibility.',
    '["Custom UI/UX architecture", "Responsive desktop, tablet & mobile build", "Technical SEO & metadata", "Contact & lead capture pipeline"]'::jsonb,
    'Growing businesses seeking credible digital positioning',
    1
  ),
  (
    'web-applications-dashboards',
    'Web Apps & Custom Dashboards',
    'dashboards',
    'Operational portals, internal CRMs, and role-based workflows.',
    'Full-stack web applications with PostgreSQL data models, strict role-based security, and clean team workflows.',
    '["Role-based portals (Admin, Staff, Customer)", "PostgreSQL schema & RLS security", "Audit trails & analytics", "API & webhook integrations"]'::jsonb,
    'Teams replacing fragmented spreadsheets and manual ops',
    2
  ),
  (
    'ai-agents-automation',
    'AI Chatbots & Workflow Automation',
    'ai_automation',
    'Practical AI assistants and n8n automations with human guardrails.',
    'Lead qualification assistants, automated alerts, and CRM synchronization designed around reliability and cost control.',
    '["Enquiry triage & qualification flows", "n8n workflow orchestration", "CRM & email alert automation", "Guardrailed AI prompt architecture"]'::jsonb,
    'Agencies and service businesses scaling response speed',
    3
  ),
  (
    'industry-website-factory',
    'Industry Website Templates',
    'templates',
    'Modular, industry-ready foundations launched in a fraction of custom timelines.',
    'Versioned, configurable website foundations across 11+ SMB industries powered by shared design tokens.',
    '["Industry-tuned section layouts", "Custom brand colors & typography", "Configurable service/catalog blocks", "SEO-ready static & SSR structure"]'::jsonb,
    'SMBs in retail, hospitality, healthcare, salons & services',
    4
  ),
  (
    'website-maintenance',
    'Website Maintenance & Support',
    'maintenance',
    'Continuous reliability, security updates, and structured change requests.',
    'Ongoing technical care including dependency patching, uptime checks, performance audits, and support ticket SLAs.',
    '["Security & dependency updates", "Performance & Core Web Vitals checks", "Structured support ticket portal", "Backup & recovery verification"]'::jsonb,
    'Businesses wanting peace of mind post-launch',
    5
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.pricing_packages (slug, tier_code, name, tagline, starting_price_inr, starting_price_usd, billing_label, features_json, is_highlighted, sort_order)
VALUES
  (
    'basic-launch',
    'basic',
    'Basic',
    'Clean digital launch built on an industry-ready foundation.',
    18000,
    299,
    'Starting Estimate (One-Time)',
    '["Up to 5 responsive pages", "Industry template customization", "Contact form & lead capture", "On-page SEO & mobile optimization", "Email enquiry notifications"]'::jsonb,
    false,
    1
  ),
  (
    'standard-growth',
    'standard',
    'Standard',
    'Custom-designed agency website with CRM lead intake & CMS controls.',
    45000,
    799,
    'Starting Estimate (One-Time)',
    '["Custom UI/UX design system", "Up to 12 pages + case studies", "CRM lead pipeline & admin view", "n8n lead alert automation", "Performance & accessibility QA"]'::jsonb,
    true,
    2
  ),
  (
    'premium-platform',
    'premium',
    'Premium',
    'Full-stack web app, customer portal, and AI workflow automation.',
    95000,
    1800,
    'Starting Estimate (One-Time)',
    '["Custom web application & portals", "Role-based Admin, Staff & Customer access", "PostgreSQL + Row Level Security", "AI enquiry assistant & n8n workflows", "Dedicated milestone tracking"]'::jsonb,
    false,
    3
  ),
  (
    'custom-enterprise',
    'custom',
    'Custom',
    'Tailored multi-module architecture, dashboards, and ongoing retainers.',
    NULL,
    NULL,
    'Tailored Scope Quotation',
    '["Custom software & dashboard engineering", "Multi-system API integrations", "AI agents with human approval gates", "Ongoing maintenance & SLA options", "Dedicated architecture discovery"]'::jsonb,
    false,
    4
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.portfolio_projects (slug, title, industry, is_demonstration, summary, problem_md, architecture_md, outcome_md, tech_stack, is_published, sort_order)
VALUES
  (
    'demo-aurora-clinic-portal',
    'Aurora Care — Patient Enquiry & Clinic Portal (Demonstration Build)',
    'healthcare',
    true,
    'Demonstration architecture illustrating how clinics centralize enquiries, appointment requests, and patient resources.',
    'Clinics often lose enquiries across phone calls, WhatsApp messages, and static forms without auditability or status tracking.',
    'Built on a unified Next.js + PostgreSQL RLS architecture separating public clinic info from private patient support threads.',
    'Demonstration blueprint showcasing role isolation, accessible forms, and sub-2s static landing loads.',
    ARRAY['Next.js', 'TypeScript', 'Tailwind CSS', 'PostgreSQL', 'RLS'],
    true,
    1
  ),
  (
    'demo-velvet-atelier-lookbook',
    'Velvet Atelier — Fashion Lookbook & Wholesale Enquiry (Demonstration Build)',
    'fashion',
    true,
    'Demonstration storefront-style showcase engineered for boutique fashion brands seeking B2B & custom styling leads.',
    'Lookbook sites frequently suffer from heavy unoptimized imagery and poor mobile navigation.',
    'Modular Website Factory template configured with high-contrast dark editorial tokens, responsive grids, and structured quote intake.',
    'Demonstration reference illustrating reusable theme tokens without duplicating application code.',
    ARRAY['Next.js', 'Framer Motion', 'Website Factory', 'Zod'],
    true,
    2
  ),
  (
    'demo-nexus-ops-automation',
    'Nexus Ops — AI Enquiry Triage & CRM Sync (Demonstration Build)',
    'professional_services',
    true,
    'Demonstration automation pipeline routing inbound service enquiries into structured CRM records with human approval.',
    'Consulting teams spend hours manually qualifying vague enquiries and copying lead data between tools.',
    'Webhook-driven n8n orchestration paired with Zod-validated APIs, idempotency keys, and optional AI summarization.',
    'Demonstration workflow proving reliable asynchronous alerting without exposing credentials client-side.',
    ARRAY['n8n', 'Webhooks', 'TypeScript', 'Supabase'],
    true,
    3
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.website_templates (slug, name, industry, version, description, default_theme_json, default_sections_json, status)
VALUES
  (
    'atelier-fashion-v1',
    'Atelier Editorial',
    'fashion',
    '1.0.0',
    'High-contrast editorial showcase for fashion boutiques, apparel labels, and custom tailoring studios.',
    '{"primary":"#D946EF","accent":"#22D3EE","surface":"#0B0F19","headingFont":"Space Grotesk"}'::jsonb,
    '["hero","collections","craftsmanship","consultation_cta","faq"]'::jsonb,
    'ready'
  ),
  (
    'bistro-hospitality-v1',
    'Bistro & Café Reserve',
    'restaurants',
    '1.0.0',
    'Warm dark hospitality layout for restaurants, cafés, and artisanal kitchens with menu highlights and table/catering enquiries.',
    '{"primary":"#F59E0B","accent":"#38BDF8","surface":"#0F1117","headingFont":"Space Grotesk"}'::jsonb,
    '["hero","signature_menu","ambiance","catering_enquiry","hours_location"]'::jsonb,
    'ready'
  ),
  (
    'clinic-care-v1',
    'MedCore Clinic',
    'healthcare',
    '1.0.0',
    'Trust-first accessible clinic and pharmacy template focused on clear specialties, practitioner profiles, and enquiry intake.',
    '{"primary":"#14B8A6","accent":"#6366F1","surface":"#09131C","headingFont":"Space Grotesk"}'::jsonb,
    '["hero","specialties","practitioners","patient_enquiry","faq"]'::jsonb,
    'ready'
  ),
  (
    'estate-horizon-v1',
    'Horizon Realty',
    'real_estate',
    '1.0.0',
    'Architectural property showcase for developers, brokerages, and commercial spaces with viewing enquiry capture.',
    '{"primary":"#8B5CF6","accent":"#43E8F5","surface":"#070910","headingFont":"Space Grotesk"}'::jsonb,
    '["hero","featured_properties","neighborhoods","viewing_enquiry","faq"]'::jsonb,
    'ready'
  ),
  (
    'lumiere-salon-v1',
    'Lumière Beauty Studio',
    'salons',
    '1.0.0',
    'Refined treatment catalogue, bridal packages, specialist profiles, and consultation intake.',
    '{"primary":"#EC4899","accent":"#A78BFA","surface":"#0D0B16","headingFont":"Instrument Serif"}'::jsonb,
    '["hero","treatment_catalog","bridal_packages","specialists","consultation"]'::jsonb,
    'ready'
  ),
  (
    'apex-advisory-v1',
    'Apex Advisory',
    'professional_services',
    '1.0.0',
    'Executive consulting and advisory layout for authority-led B2B engagement.',
    '{"primary":"#6366F1","accent":"#22D3EE","surface":"#090D18","headingFont":"Manrope"}'::jsonb,
    '["hero","capabilities","engagement_process","case_blueprints","quote"]'::jsonb,
    'ready'
  ),
  (
    'nimbus-ai-v1',
    'Nimbus AI',
    'ai_saas',
    '1.0.0',
    'Product-led SaaS launch system with workflow demonstrations, use cases, and plan comparison.',
    '{"primary":"#7C3AED","accent":"#22D3EE","surface":"#090A12","headingFont":"Manrope"}'::jsonb,
    '["product_demo","workflow_visualization","features","use_cases","plan_comparison","faq"]'::jsonb,
    'ready'
  ),
  (
    'noir-creative-v1',
    'NOIR / Creative',
    'creative_agency',
    '1.0.0',
    'Editorial agency system built around large statements, selected work, disciplines, and contact.',
    '{"primary":"#F8FAFC","accent":"#A78BFA","surface":"#111116","headingFont":"Instrument Serif"}'::jsonb,
    '["manifesto","selected_work","disciplines","studio_notes","enquiry"]'::jsonb,
    'ready'
  ),
  (
    'folio-direction-v1',
    'Folio / Direction',
    'portfolio',
    '1.0.0',
    'Disciplined personal portfolio for designers and developers with case studies and availability.',
    '{"primary":"#C4B5FD","accent":"#67E8F9","surface":"#0C0D10","headingFont":"Instrument Serif"}'::jsonb,
    '["identity","selected_projects","process","about","availability"]'::jsonb,
    'ready'
  ),
  (
    'maison-commerce-v1',
    'Maison Commerce',
    'ecommerce',
    '1.0.0',
    'Premium collection storefront with editorial campaigns, category discovery, and product modules.',
    '{"primary":"#E11D48","accent":"#F59E0B","surface":"#100E0D","headingFont":"Manrope"}'::jsonb,
    '["campaign","collections","product_grid","brand_story","store_enquiry"]'::jsonb,
    'ready'
  ),
  (
    'lumen-learning-v1',
    'Lumen Learning',
    'education',
    '1.0.0',
    'Structured learning portal with course discovery, instructors, outcomes, and admissions intake.',
    '{"primary":"#2563EB","accent":"#FBBF24","surface":"#0B1324","headingFont":"Manrope"}'::jsonb,
    '["course_discovery","programme_cards","outcomes","instructors","admissions"]'::jsonb,
    'ready'
  ),
  (
    'axis-architecture-v1',
    'AXIS / Architecture',
    'construction',
    '1.0.0',
    'Restrained architectural and construction portfolio with project indexes and tender enquiries.',
    '{"primary":"#CBD5E1","accent":"#38BDF8","surface":"#111318","headingFont":"Manrope"}'::jsonb,
    '["project_index","featured_builds","services","technical_process","tender"]'::jsonb,
    'ready'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.platform_settings (key, value_json, description)
VALUES
  ('ai_assistant', '{"enabled": false, "provider": "unconfigured", "mode": "local_rule_fallback"}'::jsonb, 'AI enquiry & support assistant configuration (no paid API active by default)'),
  ('n8n_integration', '{"enabled": false, "webhookConfigured": false}'::jsonb, 'n8n Cloud outbound webhook status'),
  ('email_notifications', '{"enabled": false, "provider": "unconfigured"}'::jsonb, 'Transactional email provider status')
ON CONFLICT (key) DO NOTHING;
