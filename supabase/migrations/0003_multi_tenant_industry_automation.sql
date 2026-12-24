-- ZIPPYAERO 2.0 — MULTI-TENANT, INDUSTRY & AUTOMATION FOUNDATION
-- This migration is proposed only. It has not been applied to any live project.

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS business_size text,
  ADD COLUMN IF NOT EXISTS desired_outcome text,
  ADD COLUMN IF NOT EXISTS automation_requirements text,
  ADD COLUMN IF NOT EXISTS industry_requirements text;

CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid UNIQUE REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE,
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'suspended', 'archived')),
  settings_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'customer'
    CHECK (role IN ('organization_admin', 'organization_staff', 'customer')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_organization_member UNIQUE (organization_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.industry_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  terminology_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.organization_industries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  industry_id uuid NOT NULL REFERENCES public.industry_catalog(id) ON DELETE RESTRICT,
  is_primary boolean NOT NULL DEFAULT false,
  configuration_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_organization_industry UNIQUE (organization_id, industry_id)
);

CREATE TABLE IF NOT EXISTS public.module_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  category text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.organization_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.module_catalog(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'disabled'
    CHECK (status IN ('disabled', 'enabled', 'pending')),
  settings_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  enabled_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_organization_module UNIQUE (organization_id, module_id)
);

CREATE TABLE IF NOT EXISTS public.custom_field_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  field_key text NOT NULL,
  label text NOT NULL,
  field_type text NOT NULL CHECK (field_type IN ('text', 'number', 'boolean', 'date', 'select', 'multiselect')),
  options_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_required boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  CONSTRAINT uq_org_custom_field UNIQUE (organization_id, entity_type, field_key)
);

CREATE TABLE IF NOT EXISTS public.workflow_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  trigger_type text NOT NULL,
  trigger_config_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  conditions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  actions_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'paused', 'archived')),
  version integer NOT NULL DEFAULT 1,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workflow_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflow_definitions(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  idempotency_key text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'succeeded', 'failed', 'retrying', 'cancelled')),
  attempts integer NOT NULL DEFAULT 0,
  input_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  output_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_text text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_workflow_idempotency UNIQUE (workflow_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.integration_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_type text NOT NULL CHECK (provider_type IN ('n8n', 'email', 'ai', 'calendar', 'messaging', 'crm', 'custom_api')),
  status text NOT NULL DEFAULT 'unconfigured'
    CHECK (status IN ('unconfigured', 'configured', 'disabled', 'error')),
  configuration_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  secret_reference text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_org_integration UNIQUE (organization_id, provider)
);

CREATE TABLE IF NOT EXISTS public.business_event_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  entity_type text,
  entity_id text,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- Security-definer membership lookup prevents policies from recursively querying
-- organization_members while RLS is evaluating that same table.
CREATE OR REPLACE FUNCTION public.is_organization_member(
  p_organization_id uuid,
  p_roles text[] DEFAULT NULL
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    JOIN public.profiles profile ON profile.id = om.user_id
    WHERE om.organization_id = p_organization_id
      AND om.user_id = auth.uid()
      AND om.is_active = true
      AND profile.account_status = 'active'
      AND profile.deleted_at IS NULL
      AND (p_roles IS NULL OR om.role = ANY(p_roles))
  );
$$;

REVOKE ALL ON FUNCTION public.is_organization_member(uuid, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_organization_member(uuid, text[]) TO authenticated;

-- Backfill the new organization layer from the existing business tenancy model.
-- The existing business_members table remains the source of truth until the
-- application is fully migrated to organization-based authorization.
INSERT INTO public.organizations (business_id, name, slug, status)
SELECT
  b.id,
  b.name,
  coalesce(nullif(trim(both '-' from regexp_replace(lower(trim(b.name)), '[^a-z0-9]+', '-', 'g')), ''), 'business')
    || '-' || replace(b.id::text, '-', ''),
  CASE b.status
    WHEN 'archived' THEN 'archived'
    WHEN 'inactive' THEN 'suspended'
    ELSE 'active'
  END
FROM public.businesses b
ON CONFLICT (business_id) DO NOTHING;

INSERT INTO public.organization_members (organization_id, user_id, role, is_active)
SELECT
  o.id,
  bm.user_id,
  CASE WHEN bm.member_role IN ('owner', 'manager') THEN 'organization_admin' ELSE 'customer' END,
  profile.account_status = 'active' AND profile.deleted_at IS NULL
FROM public.business_members bm
JOIN public.organizations o ON o.business_id = bm.business_id
JOIN public.profiles profile ON profile.id = bm.user_id
ON CONFLICT (organization_id, user_id) DO NOTHING;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.industry_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_industries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.module_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_field_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_event_logs ENABLE ROW LEVEL SECURITY;

-- Public catalog discovery; management remains restricted to platform admins.
CREATE POLICY industry_catalog_read ON public.industry_catalog
  FOR SELECT TO authenticated USING (is_active = true);
CREATE POLICY module_catalog_read ON public.module_catalog
  FOR SELECT TO authenticated USING (is_active = true);

CREATE POLICY organizations_read ON public.organizations
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_agency_admin()
    OR public.is_organization_member(organizations.id)
  );

CREATE POLICY organizations_platform_manage ON public.organizations
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY organization_members_read ON public.organization_members
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR user_id = auth.uid()
    OR public.is_organization_member(
      organization_members.organization_id,
      ARRAY['organization_admin']::text[]
    )
  );

CREATE POLICY organization_members_platform_manage ON public.organization_members
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY organization_industries_read ON public.organization_industries
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(organization_industries.organization_id)
  );

CREATE POLICY organization_modules_read ON public.organization_modules
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(organization_modules.organization_id)
  );

CREATE POLICY custom_fields_org_read ON public.custom_field_definitions
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      custom_field_definitions.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );

CREATE POLICY workflows_org_read ON public.workflow_definitions
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      workflow_definitions.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );

CREATE POLICY workflow_executions_org_read ON public.workflow_executions
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      workflow_executions.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );

CREATE POLICY integrations_org_read ON public.integration_configs
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(integration_configs.organization_id, ARRAY['organization_admin']::text[])
  );

CREATE POLICY business_events_org_read ON public.business_event_logs
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      business_event_logs.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );

CREATE POLICY organization_members_org_admin_manage ON public.organization_members
  FOR ALL TO authenticated
  USING (public.is_organization_member(organization_members.organization_id, ARRAY['organization_admin']::text[]))
  WITH CHECK (public.is_organization_member(organization_members.organization_id, ARRAY['organization_admin']::text[]));

CREATE POLICY organization_industries_org_admin_manage ON public.organization_industries
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(organization_industries.organization_id, ARRAY['organization_admin']::text[])
  )
  WITH CHECK (
    public.is_super_admin()
    OR public.is_organization_member(organization_industries.organization_id, ARRAY['organization_admin']::text[])
  );

CREATE POLICY organization_modules_org_admin_manage ON public.organization_modules
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(organization_modules.organization_id, ARRAY['organization_admin']::text[])
  )
  WITH CHECK (
    public.is_super_admin()
    OR public.is_organization_member(organization_modules.organization_id, ARRAY['organization_admin']::text[])
  );

CREATE POLICY workflows_org_admin_manage ON public.workflow_definitions
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(workflow_definitions.organization_id, ARRAY['organization_admin']::text[])
  )
  WITH CHECK (
    public.is_super_admin()
    OR public.is_organization_member(workflow_definitions.organization_id, ARRAY['organization_admin']::text[])
  );

CREATE POLICY integration_configs_org_admin_manage ON public.integration_configs
  FOR ALL TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(integration_configs.organization_id, ARRAY['organization_admin']::text[])
  )
  WITH CHECK (
    public.is_super_admin()
    OR public.is_organization_member(integration_configs.organization_id, ARRAY['organization_admin']::text[])
  );

INSERT INTO public.industry_catalog (key, name, description, terminology_json, sort_order)
VALUES
  ('real_estate', 'Real Estate', 'Listings, agents, site visits and qualified property enquiries.', '{"primaryEntity":"Property","customerEntity":"Buyer or tenant"}', 1),
  ('salon_beauty', 'Salon & Beauty', 'Services, staff, appointments and customer history.', '{}', 2),
  ('spa_wellness', 'Spa & Wellness', 'Treatment menus, therapist schedules and bookings.', '{}', 3),
  ('food_hospitality', 'Food & Hospitality', 'Reservations, menus and customer enquiries.', '{}', 4),
  ('healthcare', 'Healthcare & Clinics', 'Appointments, practitioners and privacy-first patient communication.', '{}', 5),
  ('education', 'Education & Training', 'Courses, admissions and learner enquiries.', '{}', 6),
  ('retail_ecommerce', 'Retail & E-commerce', 'Catalogues, inventory, orders and repeat customer workflows.', '{}', 7),
  ('fitness', 'Fitness & Gyms', 'Memberships, classes, trainers and trial enquiries.', '{}', 8),
  ('manufacturing', 'Manufacturing', 'Products, suppliers, enquiries and operational workflows.', '{}', 9),
  ('distribution', 'Distribution & Wholesale', 'Products, accounts, orders and territory management.', '{}', 10),
  ('professional_services', 'Professional Services', 'Practice areas, discovery calls and B2B engagement.', '{}', 11),
  ('travel', 'Travel & Tourism', 'Packages, itineraries, enquiries and trip planning.', '{}', 12),
  ('construction', 'Construction & Architecture', 'Projects, specifications, tenders and client enquiries.', '{}', 13),
  ('automotive', 'Automotive Services', 'Services, bookings, fleet enquiries and customer follow-up.', '{}', 14),
  ('other', 'Other Business', 'Configurable modules for a custom operating model.', '{}', 15)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.organization_industries (organization_id, industry_id, is_primary)
SELECT
  o.id,
  ic.id,
  true
FROM public.organizations o
JOIN public.businesses b ON b.id = o.business_id
JOIN public.industry_catalog ic ON ic.key = CASE
  WHEN b.industry IN ('real_estate', 'real-estate', 'property') THEN 'real_estate'
  WHEN b.industry IN ('salon', 'salons', 'beauty', 'salon_beauty') THEN 'salon_beauty'
  WHEN b.industry IN ('spa', 'wellness', 'spa_wellness') THEN 'spa_wellness'
  WHEN b.industry IN ('restaurant', 'restaurants', 'hotel', 'hotels', 'hospitality', 'food') THEN 'food_hospitality'
  WHEN b.industry IN ('healthcare', 'clinic', 'clinics', 'pharmacy', 'pharmacies') THEN 'healthcare'
  WHEN b.industry IN ('education', 'training', 'school', 'college') THEN 'education'
  WHEN b.industry IN ('retail', 'ecommerce', 'e_commerce', 'retail_ecommerce') THEN 'retail_ecommerce'
  WHEN b.industry IN ('fitness', 'gym', 'gyms') THEN 'fitness'
  WHEN b.industry IN ('manufacturing', 'factory') THEN 'manufacturing'
  WHEN b.industry IN ('distribution', 'wholesale') THEN 'distribution'
  WHEN b.industry IN ('professional_services', 'consulting', 'legal', 'finance') THEN 'professional_services'
  WHEN b.industry IN ('travel', 'tourism') THEN 'travel'
  WHEN b.industry IN ('construction', 'architecture') THEN 'construction'
  WHEN b.industry IN ('automotive', 'auto', 'car_service') THEN 'automotive'
  ELSE 'other'
END
ON CONFLICT (organization_id, industry_id) DO NOTHING;

INSERT INTO public.module_catalog (key, name, description, category, sort_order)
VALUES
  ('crm_leads', 'CRM & Lead Automation', 'Qualification, assignment, notes and follow-up workflows.', 'growth', 1),
  ('appointments', 'Appointments & Scheduling', 'Availability, bookings and reminder workflows.', 'operations', 2),
  ('inventory_orders', 'Inventory & Orders', 'Catalogues, stock and order enquiries.', 'operations', 3),
  ('customer_portal', 'Customer Portal', 'Projects, files, milestones and support conversations.', 'experience', 4),
  ('workflow_automation', 'Workflow Automation', 'Triggers, conditions, actions and execution history.', 'automation', 5),
  ('dashboards', 'Business Dashboards', 'Operational visibility and role-aware reporting.', 'intelligence', 6),
  ('document_workflows', 'Document Workflows', 'Document intake, routing and approval processes.', 'operations', 7),
  ('ai_assistant', 'AI Assistant', 'Safe assisted classification and enquiry support.', 'automation', 8)
ON CONFLICT (key) DO NOTHING;
