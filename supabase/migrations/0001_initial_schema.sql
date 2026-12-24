-- ============================================================================
-- ZIPPYAERO 2.0 — INITIAL DATABASE SCHEMA (UNAPPLIED LOCAL MIGRATION)
-- Excludes all payment gateway/billing and Xerox/PrintFlow modules permanently.
-- Target: PostgreSQL 15+ (Supabase)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Shared Updated-At Trigger Function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. IDENTITY & ACCESS
-- ----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 1),
  email text NOT NULL,
  email_lower text GENERATED ALWAYS AS (lower(trim(email))) STORED,
  phone text,
  avatar_path text,
  account_status text NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active', 'suspended', 'deactivated')),
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT uq_profiles_email_lower UNIQUE (email_lower)
);

CREATE INDEX idx_profiles_status ON public.profiles(account_status) WHERE deleted_at IS NULL;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('super_admin', 'admin', 'staff', 'customer')),
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_roles_pair UNIQUE (user_id, role)
);

CREATE INDEX idx_user_roles_user ON public.user_roles(user_id);
CREATE INDEX idx_user_roles_role ON public.user_roles(role);

CREATE TABLE public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  legal_name text,
  industry text NOT NULL DEFAULT 'general',
  website_url text,
  contact_email text,
  contact_email_lower text GENERATED ALWAYS AS (
    CASE WHEN contact_email IS NOT NULL THEN lower(trim(contact_email)) ELSE NULL END
  ) STORED,
  phone text,
  address_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_businesses_industry ON public.businesses(industry);
CREATE INDEX idx_businesses_email_lower ON public.businesses(contact_email_lower) WHERE contact_email_lower IS NOT NULL;

CREATE TABLE public.business_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role text NOT NULL DEFAULT 'owner' CHECK (member_role IN ('owner', 'manager', 'viewer')),
  invited_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_business_member UNIQUE (business_id, user_id)
);

CREATE INDEX idx_business_members_user ON public.business_members(user_id);

-- ----------------------------------------------------------------------------
-- 2. AGENCY CATALOG, PRICING DISPLAY & CONTENT
-- ----------------------------------------------------------------------------
CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN (
    'web_development', 'web_apps', 'dashboards', 'ai_automation',
    'templates', 'maintenance', 'digital_transformation'
  )),
  tagline text NOT NULL,
  description text NOT NULL,
  deliverables_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  ideal_for text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pricing_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  tier_code text NOT NULL CHECK (tier_code IN ('basic', 'standard', 'premium', 'custom')),
  name text NOT NULL,
  tagline text NOT NULL,
  starting_price_inr integer CHECK (starting_price_inr IS NULL OR starting_price_inr >= 0),
  starting_price_usd integer CHECK (starting_price_usd IS NULL OR starting_price_usd >= 0),
  billing_label text NOT NULL DEFAULT 'Starting Estimate',
  features_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_highlighted boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.site_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key text NOT NULL UNIQUE,
  title text NOT NULL,
  content_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_published boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. CRM & CONSENTS
-- ----------------------------------------------------------------------------
CREATE TABLE public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email text NOT NULL,
  email_lower text GENERATED ALWAYS AS (lower(trim(email))) STORED,
  phone text,
  phone_digits text GENERATED ALWAYS AS (regexp_replace(coalesce(phone, ''), '\D', '', 'g')) STORED,
  business_name text,
  industry text NOT NULL DEFAULT 'general',
  required_service text NOT NULL DEFAULT 'website_development',
  package_interest text,
  project_description text NOT NULL,
  budget_range text,
  expected_timeline text,
  enquiry_source text NOT NULL DEFAULT 'website_contact'
    CHECK (enquiry_source IN ('website_contact', 'service_enquiry', 'custom_quote', 'admin_manual', 'ai_assistant')),
  utm_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'converted', 'lost')),
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  converted_business_id uuid REFERENCES public.businesses(id) ON DELETE SET NULL,
  converted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  converted_at timestamptz,
  next_follow_up_at timestamptz,
  last_reminded_at timestamptz,
  consent_given boolean NOT NULL DEFAULT false,
  consent_at timestamptz,
  is_spam boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_leads_status_created ON public.leads(status, created_at DESC) WHERE is_spam = false;
CREATE INDEX idx_leads_email_lower ON public.leads(email_lower);
CREATE INDEX idx_leads_assigned ON public.leads(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_leads_followup ON public.leads(next_follow_up_at) WHERE next_follow_up_at IS NOT NULL AND status NOT IN ('converted', 'lost');

CREATE TABLE public.lead_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(trim(body)) >= 1),
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_notes_lead ON public.lead_notes(lead_id, created_at DESC);

CREATE TABLE public.lead_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  activity_type text NOT NULL CHECK (activity_type IN (
    'created', 'status_change', 'assignment', 'note', 'call', 'email', 'meeting', 'follow_up_scheduled', 'converted'
  )),
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_activities_lead ON public.lead_activities(lead_id, created_at DESC);

CREATE TABLE public.consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  subject_hash text NOT NULL,
  consent_type text NOT NULL CHECK (consent_type IN ('privacy_policy', 'terms', 'marketing', 'lead_processing')),
  policy_version text NOT NULL DEFAULT '2026-12-v1',
  granted boolean NOT NULL,
  ip_hash text,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_consents_user ON public.consents(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_consents_lead ON public.consents(lead_id) WHERE lead_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 4. PROJECTS, MILESTONES, TASKS, FILES & CLIENT APPROVALS
-- ----------------------------------------------------------------------------
CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_code text NOT NULL UNIQUE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  service_id uuid REFERENCES public.services(id) ON DELETE SET NULL,
  manager_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 2),
  description text,
  project_type text NOT NULL DEFAULT 'custom'
    CHECK (project_type IN ('custom', 'template', 'ai_automation', 'maintenance', 'dashboard')),
  status text NOT NULL DEFAULT 'scoping'
    CHECK (status IN ('scoping', 'in_progress', 'review', 'revision', 'on_hold', 'completed', 'cancelled')),
  progress_pct integer NOT NULL DEFAULT 0 CHECK (progress_pct >= 0 AND progress_pct <= 100),
  start_date date,
  target_end_date date,
  completed_at timestamptz,
  requirements_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_projects_business ON public.projects(business_id, status);
CREATE INDEX idx_projects_manager ON public.projects(manager_id);

CREATE TABLE public.project_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_role text NOT NULL DEFAULT 'developer'
    CHECK (project_role IN ('lead', 'developer', 'designer', 'automation_engineer', 'client_contact')),
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_project_member UNIQUE (project_id, user_id)
);

CREATE INDEX idx_project_members_user ON public.project_members(user_id);

CREATE TABLE public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'in_progress', 'ready_for_review', 'revision_requested', 'approved')),
  due_date date,
  client_feedback text,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_milestones_project ON public.project_milestones(project_id, sort_order);

CREATE TABLE public.project_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id uuid REFERENCES public.project_milestones(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'in_review', 'blocked', 'done')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_project_status ON public.project_tasks(project_id, status);
CREATE INDEX idx_tasks_assignee ON public.project_tasks(assigned_to, status);

CREATE TABLE public.project_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  title text NOT NULL,
  body text NOT NULL,
  visibility text NOT NULL DEFAULT 'client_visible' CHECK (visibility IN ('client_visible', 'internal_only')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_project_updates_project ON public.project_updates(project_id, created_at DESC);

CREATE TABLE public.project_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  milestone_id uuid REFERENCES public.project_milestones(id) ON DELETE SET NULL,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 52428800),
  visibility text NOT NULL DEFAULT 'shared_with_client' CHECK (visibility IN ('shared_with_client', 'internal_only')),
  upload_status text NOT NULL DEFAULT 'pending_upload' CHECK (upload_status IN ('pending_upload', 'verified', 'rejected')),
  checksum_sha256 text,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX idx_project_files_project ON public.project_files(project_id) WHERE deleted_at IS NULL;

CREATE TABLE public.client_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES public.projects(id) ON DELETE RESTRICT,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  approved_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  allow_name_logo boolean NOT NULL DEFAULT false,
  allow_case_study boolean NOT NULL DEFAULT false,
  approval_note text,
  signed_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

CREATE TABLE public.portfolio_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  approval_id uuid REFERENCES public.client_approvals(id) ON DELETE SET NULL,
  title text NOT NULL,
  industry text NOT NULL,
  is_demonstration boolean NOT NULL DEFAULT true,
  summary text NOT NULL,
  problem_md text NOT NULL,
  architecture_md text NOT NULL,
  outcome_md text NOT NULL,
  tech_stack text[] NOT NULL DEFAULT '{}',
  is_published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_portfolio_client_approval CHECK (
    is_published = false OR is_demonstration = true OR approval_id IS NOT NULL
  )
);

-- ----------------------------------------------------------------------------
-- 5. WEBSITE FACTORY & REUSABLE TEMPLATES
-- ----------------------------------------------------------------------------
CREATE TABLE public.website_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  industry text NOT NULL CHECK (industry IN (
    'fashion', 'restaurants', 'salons', 'real_estate', 'healthcare',
    'education', 'fitness', 'hotels', 'retail', 'professional_services', 'pharmacies',
    'ai_saas', 'creative_agency', 'portfolio', 'ecommerce', 'construction'
  )),
  version text NOT NULL DEFAULT '1.0.0',
  description text NOT NULL,
  default_theme_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  default_sections_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'ready' CHECK (status IN ('draft', 'ready', 'archived')),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.template_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.website_templates(id) ON DELETE RESTRICT,
  business_id uuid REFERENCES public.businesses(id) ON DELETE SET NULL,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  config_name text NOT NULL,
  template_version text NOT NULL DEFAULT '1.0.0',
  theme_overrides_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  content_overrides_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_template_configs_template ON public.template_configs(template_id);
CREATE INDEX idx_template_configs_business ON public.template_configs(business_id) WHERE business_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 6. SUPPORT TICKETS
-- ----------------------------------------------------------------------------
CREATE TABLE public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL UNIQUE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE RESTRICT,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject text NOT NULL CHECK (char_length(trim(subject)) >= 3),
  category text NOT NULL DEFAULT 'general'
    CHECK (category IN ('general', 'bug', 'change_request', 'maintenance', 'account')),
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'waiting_customer', 'resolved', 'closed')),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tickets_business_status ON public.support_tickets(business_id, status);
CREATE INDEX idx_tickets_assigned ON public.support_tickets(assigned_to, status);

CREATE TABLE public.ticket_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (char_length(trim(body)) >= 1),
  is_internal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ticket_messages_ticket ON public.ticket_messages(ticket_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 7. NOTIFICATIONS, PLATFORM SETTINGS, AUDIT & WEBHOOK OUTBOX
-- ----------------------------------------------------------------------------
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  channel text NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email')),
  title text NOT NULL,
  body text NOT NULL,
  link_url text,
  read_at timestamptz,
  metadata_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, created_at DESC) WHERE read_at IS NULL;

CREATE TABLE public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email_lead_alerts boolean NOT NULL DEFAULT true,
  email_project_updates boolean NOT NULL DEFAULT true,
  email_ticket_replies boolean NOT NULL DEFAULT true,
  in_app_enabled boolean NOT NULL DEFAULT true,
  marketing_opt_in boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.platform_settings (
  key text PRIMARY KEY,
  value_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  tenant_business_id uuid REFERENCES public.businesses(id) ON DELETE SET NULL,
  ip_hash text,
  user_agent text,
  details_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_created ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_actor ON public.audit_logs(actor_id, created_at DESC);
CREATE INDEX idx_audit_logs_resource ON public.audit_logs(resource_type, resource_id);

CREATE TABLE public.webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  direction text NOT NULL DEFAULT 'outbound' CHECK (direction IN ('outbound', 'inbound')),
  provider text NOT NULL DEFAULT 'n8n',
  event_type text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  payload_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed', 'dead_letter')),
  attempts integer NOT NULL DEFAULT 0,
  last_error text,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_webhook_events_status ON public.webhook_events(status, created_at);

-- ----------------------------------------------------------------------------
-- Updated-at Triggers
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'businesses', 'services', 'pricing_packages', 'leads',
    'lead_notes', 'projects', 'project_milestones', 'project_tasks',
    'portfolio_projects', 'website_templates', 'template_configs',
    'support_tickets', 'notification_preferences'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;
