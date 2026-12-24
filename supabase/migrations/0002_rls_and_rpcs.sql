-- Keep the public enquiry payload schema in sync with the typed intake API.
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS business_size text,
  ADD COLUMN IF NOT EXISTS desired_outcome text,
  ADD COLUMN IF NOT EXISTS automation_requirements text,
  ADD COLUMN IF NOT EXISTS industry_requirements text;

-- ============================================================================
-- ZIPPYAERO 2.0 — ROW LEVEL SECURITY, AUTH TRIGGERS, RPCS & STORAGE POLICIES
-- UNAPPLIED LOCAL MIGRATION
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Auth Signup Trigger: Create profile + default 'customer' role safely
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_full_name text;
BEGIN
  v_full_name := coalesce(
    nullif(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(NEW.email, 'user@zippyaero.local'), '@', 1)
  );

  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, v_full_name, coalesce(NEW.email, ''))
  ON CONFLICT (id) DO NOTHING;

  -- Strictly assign 'customer' only; privileged roles require Super Admin RPC.
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Security Helper Functions (SECURITY DEFINER, search_path pinned)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(p_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = p_role
      AND p.account_status = 'active'
      AND p.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT public.has_role('super_admin');
$$;

CREATE OR REPLACE FUNCTION public.is_agency_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT public.has_role('super_admin') OR public.has_role('admin');
$$;

CREATE OR REPLACE FUNCTION public.is_agency_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT public.has_role('staff');
$$;

CREATE OR REPLACE FUNCTION public.is_business_member(p_business_id uuid, p_roles text[] DEFAULT ARRAY['owner','manager','viewer'])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_members bm
    JOIN public.profiles p ON p.id = bm.user_id
    WHERE bm.business_id = p_business_id
      AND bm.user_id = auth.uid()
      AND bm.member_role = ANY(p_roles)
      AND p.account_status = 'active'
      AND p.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_project_staff(p_project_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects pr
    WHERE pr.id = p_project_id AND pr.manager_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.project_members pm
    WHERE pm.project_id = p_project_id
      AND pm.user_id = auth.uid()
      AND pm.project_role <> 'client_contact'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff_for_business(p_business_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.projects pr
    WHERE pr.business_id = p_business_id
      AND (
        pr.manager_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM public.project_members pm
          WHERE pm.project_id = pr.id
            AND pm.user_id = auth.uid()
            AND pm.project_role <> 'client_contact'
        )
      )
  ) OR EXISTS (
    SELECT 1
    FROM public.support_tickets st
    WHERE st.business_id = p_business_id
      AND st.assigned_to = auth.uid()
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. Enable RLS on ALL Public Tables
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'user_roles', 'businesses', 'business_members',
    'services', 'pricing_packages', 'site_content',
    'leads', 'lead_notes', 'lead_activities', 'consents',
    'projects', 'project_members', 'project_milestones', 'project_tasks',
    'project_updates', 'project_files', 'client_approvals', 'portfolio_projects',
    'website_templates', 'template_configs',
    'support_tickets', 'ticket_messages',
    'notifications', 'notification_preferences', 'platform_settings',
    'audit_logs', 'webhook_events'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 4. RLS Policies
-- ----------------------------------------------------------------------------

-- PROFILES
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_agency_admin() OR public.is_agency_staff());

-- Self-service profile changes are limited to non-privileged columns.
-- Account status, deletion state, and identity fields can only be changed by
-- trusted server-side administrative code using the service-role client.
REVOKE UPDATE ON TABLE public.profiles FROM anon, authenticated;
GRANT UPDATE (full_name, phone, avatar_path) ON TABLE public.profiles TO authenticated;

CREATE POLICY profiles_update_self ON public.profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- USER_ROLES (Strictly read-only via RLS; only Super Admin RPC or service_role modifies)
CREATE POLICY user_roles_select ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_agency_admin());

-- BUSINESSES
CREATE POLICY businesses_select ON public.businesses FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR public.is_business_member(id)
    OR (public.is_agency_staff() AND public.is_staff_for_business(id))
  );

CREATE POLICY businesses_admin_write ON public.businesses FOR ALL TO authenticated
  USING (public.is_agency_admin())
  WITH CHECK (public.is_agency_admin());

CREATE POLICY businesses_owner_update ON public.businesses FOR UPDATE TO authenticated
  USING (public.is_business_member(id, ARRAY['owner']))
  WITH CHECK (public.is_business_member(id, ARRAY['owner']));

-- BUSINESS_MEMBERS
CREATE POLICY business_members_select ON public.business_members FOR SELECT TO authenticated
  USING (public.is_agency_admin() OR public.is_business_member(business_id));

CREATE POLICY business_members_manage ON public.business_members FOR ALL TO authenticated
  USING (public.is_agency_admin() OR public.is_business_member(business_id, ARRAY['owner']))
  WITH CHECK (public.is_agency_admin() OR public.is_business_member(business_id, ARRAY['owner']));

-- SERVICES, PRICING_PACKAGES, SITE_CONTENT, PORTFOLIO_PROJECTS
CREATE POLICY services_public_read ON public.services FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_agency_admin());
CREATE POLICY services_admin_write ON public.services FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());

CREATE POLICY pricing_public_read ON public.pricing_packages FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_agency_admin());
CREATE POLICY pricing_super_admin_write ON public.pricing_packages FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());

CREATE POLICY site_content_public_read ON public.site_content FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_super_admin());
CREATE POLICY site_content_super_admin_write ON public.site_content FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY portfolio_public_read ON public.portfolio_projects FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_agency_admin());
CREATE POLICY portfolio_admin_write ON public.portfolio_projects FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());

-- LEADS, LEAD_NOTES, LEAD_ACTIVITIES (Zero anon access; public intake uses server API)
CREATE POLICY leads_select ON public.leads FOR SELECT TO authenticated
  USING (public.is_agency_admin() OR (public.is_agency_staff() AND assigned_to = auth.uid()));
CREATE POLICY leads_admin_write ON public.leads FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());
CREATE POLICY leads_staff_update ON public.leads FOR UPDATE TO authenticated
  USING (public.is_agency_staff() AND assigned_to = auth.uid())
  WITH CHECK (public.is_agency_staff() AND assigned_to = auth.uid());

CREATE POLICY lead_notes_select ON public.lead_notes FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR (public.is_agency_staff() AND EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = lead_id AND l.assigned_to = auth.uid()
    ))
  );
CREATE POLICY lead_notes_insert ON public.lead_notes FOR INSERT TO authenticated
  WITH CHECK (
    public.is_agency_admin()
    OR (public.is_agency_staff() AND EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = lead_id AND l.assigned_to = auth.uid()
    ))
  );
CREATE POLICY lead_notes_admin_modify ON public.lead_notes FOR UPDATE TO authenticated
  USING (public.is_agency_admin() OR author_id = auth.uid());
CREATE POLICY lead_notes_admin_delete ON public.lead_notes FOR DELETE TO authenticated
  USING (public.is_agency_admin() OR author_id = auth.uid());

CREATE POLICY lead_activities_select ON public.lead_activities FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR (public.is_agency_staff() AND EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = lead_id AND l.assigned_to = auth.uid()
    ))
  );
CREATE POLICY lead_activities_insert ON public.lead_activities FOR INSERT TO authenticated
  WITH CHECK (
    public.is_agency_admin()
    OR (public.is_agency_staff() AND EXISTS (
      SELECT 1 FROM public.leads l WHERE l.id = lead_id AND l.assigned_to = auth.uid()
    ))
  );

-- CONSENTS
CREATE POLICY consents_select ON public.consents FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_agency_admin());
CREATE POLICY consents_insert_self ON public.consents FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- PROJECTS & SUB-TABLES
CREATE POLICY projects_select ON public.projects FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR public.is_business_member(business_id)
    OR (public.is_agency_staff() AND public.is_project_staff(id))
  );
CREATE POLICY projects_admin_write ON public.projects FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());

CREATE POLICY project_members_select ON public.project_members FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR public.is_project_staff(project_id)
    OR EXISTS (
      SELECT 1 FROM public.projects p WHERE p.id = project_id AND public.is_business_member(p.business_id)
    )
  );
CREATE POLICY project_members_admin_write ON public.project_members FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());

CREATE POLICY milestones_select ON public.project_milestones FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR public.is_project_staff(project_id)
    OR EXISTS (
      SELECT 1 FROM public.projects p WHERE p.id = project_id AND public.is_business_member(p.business_id)
    )
  );
CREATE POLICY milestones_admin_write ON public.project_milestones FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());
CREATE POLICY milestones_client_decision ON public.project_milestones FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND public.is_business_member(p.business_id, ARRAY['owner','manager'])
    )
  )
  WITH CHECK (
    status IN ('approved', 'revision_requested')
  );

CREATE POLICY tasks_select ON public.project_tasks FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR public.is_project_staff(project_id)
    OR EXISTS (
      SELECT 1 FROM public.projects p WHERE p.id = project_id AND public.is_business_member(p.business_id)
    )
  );
CREATE POLICY tasks_admin_write ON public.project_tasks FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());
CREATE POLICY tasks_staff_update ON public.project_tasks FOR UPDATE TO authenticated
  USING (public.is_agency_staff() AND (assigned_to = auth.uid() OR public.is_project_staff(project_id)))
  WITH CHECK (public.is_agency_staff() AND (assigned_to = auth.uid() OR public.is_project_staff(project_id)));

CREATE POLICY updates_select ON public.project_updates FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR public.is_project_staff(project_id)
    OR (
      visibility = 'client_visible'
      AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND public.is_business_member(p.business_id))
    )
  );
CREATE POLICY updates_write ON public.project_updates FOR INSERT TO authenticated
  WITH CHECK (public.is_agency_admin() OR public.is_project_staff(project_id));

CREATE POLICY project_files_select ON public.project_files FOR SELECT TO authenticated
  USING (
    deleted_at IS NULL
    AND (
      public.is_agency_admin()
      OR public.is_project_staff(project_id)
      OR (
        visibility = 'shared_with_client'
        AND upload_status = 'verified'
        AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND public.is_business_member(p.business_id))
      )
    )
  );
CREATE POLICY project_files_admin_write ON public.project_files FOR ALL TO authenticated
  USING (public.is_agency_admin() OR public.is_project_staff(project_id))
  WITH CHECK (public.is_agency_admin() OR public.is_project_staff(project_id));

CREATE POLICY client_approvals_select ON public.client_approvals FOR SELECT TO authenticated
  USING (public.is_agency_admin() OR public.is_business_member(business_id));
CREATE POLICY client_approvals_owner_write ON public.client_approvals FOR INSERT TO authenticated
  WITH CHECK (public.is_business_member(business_id, ARRAY['owner']));
CREATE POLICY client_approvals_owner_update ON public.client_approvals FOR UPDATE TO authenticated
  USING (public.is_business_member(business_id, ARRAY['owner']))
  WITH CHECK (public.is_business_member(business_id, ARRAY['owner']));

-- WEBSITE TEMPLATES & CONFIGS
CREATE POLICY templates_public_read ON public.website_templates FOR SELECT TO anon, authenticated
  USING (status = 'ready' OR public.is_agency_admin() OR public.is_agency_staff());
CREATE POLICY templates_admin_write ON public.website_templates FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());

CREATE POLICY template_configs_select ON public.template_configs FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR (business_id IS NOT NULL AND public.is_business_member(business_id))
    OR (project_id IS NOT NULL AND public.is_project_staff(project_id))
  );
CREATE POLICY template_configs_admin_write ON public.template_configs FOR ALL TO authenticated
  USING (public.is_agency_admin()) WITH CHECK (public.is_agency_admin());

-- SUPPORT TICKETS & MESSAGES
CREATE POLICY tickets_select ON public.support_tickets FOR SELECT TO authenticated
  USING (
    public.is_agency_admin()
    OR (public.is_agency_staff() AND (assigned_to = auth.uid() OR (project_id IS NOT NULL AND public.is_project_staff(project_id))))
    OR public.is_business_member(business_id)
  );
CREATE POLICY tickets_create ON public.support_tickets FOR INSERT TO authenticated
  WITH CHECK (
    public.is_agency_admin()
    OR public.is_business_member(business_id, ARRAY['owner','manager'])
  );
CREATE POLICY tickets_update ON public.support_tickets FOR UPDATE TO authenticated
  USING (
    public.is_agency_admin()
    OR (public.is_agency_staff() AND assigned_to = auth.uid())
  )
  WITH CHECK (
    public.is_agency_admin()
    OR (public.is_agency_staff() AND assigned_to = auth.uid())
  );

CREATE POLICY ticket_messages_select ON public.ticket_messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = ticket_id
        AND (
          public.is_agency_admin()
          OR (public.is_agency_staff() AND st.assigned_to = auth.uid())
          OR (public.is_business_member(st.business_id) AND is_internal = false)
        )
    )
  );
CREATE POLICY ticket_messages_insert ON public.ticket_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.support_tickets st
      WHERE st.id = ticket_id
        AND (
          public.is_agency_admin()
          OR (public.is_agency_staff() AND st.assigned_to = auth.uid())
          OR (public.is_business_member(st.business_id, ARRAY['owner','manager']) AND is_internal = false)
        )
    )
  );

-- NOTIFICATIONS & PREFERENCES
CREATE POLICY notifications_select ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_super_admin());
CREATE POLICY notifications_update_self ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY notif_prefs_self ON public.notification_preferences FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- PLATFORM SETTINGS, AUDIT LOGS & WEBHOOK EVENTS
CREATE POLICY platform_settings_read ON public.platform_settings FOR SELECT TO authenticated
  USING (public.is_agency_admin());
CREATE POLICY platform_settings_write ON public.platform_settings FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY audit_logs_read ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_agency_admin());

CREATE POLICY webhook_events_read ON public.webhook_events FOR SELECT TO authenticated
  USING (public.is_super_admin());

-- ----------------------------------------------------------------------------
-- 5. Atomic RPCs: Lead Conversion & Super Admin Role Management
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.convert_lead_to_customer(
  p_lead_id uuid,
  p_actor_id uuid,
  p_existing_business_id uuid DEFAULT NULL,
  p_business_name text DEFAULT NULL,
  p_create_project boolean DEFAULT false,
  p_project_title text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_lead public.leads%ROWTYPE;
  v_business_id uuid;
  v_project_id uuid;
  v_profile_id uuid;
  v_code text;
BEGIN
  -- The API calls this RPC with a server-only service-role client after checking
  -- the caller's session. Re-check the actor against the database so an arbitrary
  -- actor UUID cannot be supplied to the privileged function.
  IF p_actor_id IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.profiles profile
    JOIN public.user_roles ur ON ur.user_id = profile.id
    WHERE profile.id = p_actor_id
      AND profile.account_status = 'active'
      AND profile.deleted_at IS NULL
      AND ur.role IN ('admin', 'super_admin')
  ) THEN
    RAISE EXCEPTION 'Only active agency administrators can convert leads';
  END IF;

  SELECT * INTO v_lead
  FROM public.leads
  WHERE id = p_lead_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lead not found';
  END IF;

  IF v_lead.status = 'converted' AND v_lead.converted_business_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'already_converted', true,
      'business_id', v_lead.converted_business_id
    );
  END IF;

  IF p_existing_business_id IS NOT NULL THEN
    SELECT id INTO v_business_id
    FROM public.businesses
    WHERE id = p_existing_business_id;
    IF v_business_id IS NULL THEN
      RAISE EXCEPTION 'Selected business does not exist';
    END IF;
  ELSE
    SELECT id INTO v_business_id
    FROM public.businesses
    WHERE contact_email_lower = v_lead.email_lower
    LIMIT 1;

    IF v_business_id IS NULL THEN
      INSERT INTO public.businesses (name, industry, contact_email, phone, created_by)
      VALUES (
        coalesce(nullif(trim(p_business_name), ''), nullif(trim(v_lead.business_name), ''), v_lead.full_name || ' Workspace'),
        v_lead.industry,
        v_lead.email,
        v_lead.phone,
        p_actor_id
      )
      RETURNING id INTO v_business_id;
    END IF;
  END IF;

  SELECT id INTO v_profile_id
  FROM public.profiles
  WHERE email_lower = v_lead.email_lower
    AND account_status = 'active'
    AND deleted_at IS NULL
  LIMIT 1;

  IF v_profile_id IS NOT NULL THEN
    INSERT INTO public.business_members (business_id, user_id, member_role, invited_by)
    VALUES (v_business_id, v_profile_id, 'owner', p_actor_id)
    ON CONFLICT (business_id, user_id) DO NOTHING;
  END IF;

  IF p_create_project THEN
    v_code := 'ZA-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    INSERT INTO public.projects (project_code, business_id, lead_id, manager_id, title, description, status)
    VALUES (
      v_code,
      v_business_id,
      v_lead.id,
      coalesce(v_lead.assigned_to, p_actor_id),
      coalesce(nullif(trim(p_project_title), ''), v_lead.required_service || ' — ' || coalesce(v_lead.business_name, v_lead.full_name)),
      v_lead.project_description,
      'scoping'
    )
    RETURNING id INTO v_project_id;
  END IF;

  UPDATE public.leads
  SET status = 'converted',
      converted_business_id = v_business_id,
      converted_by = p_actor_id,
      converted_at = now()
  WHERE id = v_lead.id;

  INSERT INTO public.lead_activities (lead_id, actor_id, activity_type, summary, metadata)
  VALUES (
    v_lead.id,
    p_actor_id,
    'converted',
    'Lead converted to customer business',
    jsonb_build_object('business_id', v_business_id, 'project_id', v_project_id)
  );

  INSERT INTO public.audit_logs (actor_id, action, resource_type, resource_id, tenant_business_id, details_json)
  VALUES (
    p_actor_id,
    'lead.converted',
    'lead',
    v_lead.id::text,
    v_business_id,
    jsonb_build_object('project_id', v_project_id)
  );

  RETURN jsonb_build_object(
    'already_converted', false,
    'business_id', v_business_id,
    'project_id', v_project_id
  );
END;
$$;

-- This SECURITY DEFINER RPC must only be callable by the server-side service role.
REVOKE ALL ON FUNCTION public.convert_lead_to_customer(uuid, uuid, uuid, text, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.convert_lead_to_customer(uuid, uuid, uuid, text, boolean, text) TO service_role;

-- SECURITY DEFINER helpers are internal authorization primitives. They must not
-- inherit PostgreSQL's default EXECUTE privilege for PUBLIC/anon.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.has_role(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_agency_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_agency_staff() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_business_member(uuid, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_project_staff(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_staff_for_business(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_agency_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_agency_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_business_member(uuid, text[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_project_staff(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_for_business(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. Private Storage Bucket Configuration (Reference for Supabase apply)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-files',
  'project-files',
  false,
  52428800,
  ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'application/zip', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY project_files_storage_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'project-files'
    AND EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id::text = split_part(name, '/', 2)
        AND p.business_id::text = split_part(name, '/', 1)
        AND (public.is_agency_admin() OR public.is_project_staff(p.id))
    )
  );

CREATE POLICY project_files_storage_read ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'project-files'
    AND (
      public.is_agency_admin()
      OR EXISTS (
        SELECT 1 FROM public.project_files pf
        JOIN public.projects p ON p.id = pf.project_id
        WHERE pf.storage_path = name
          AND pf.deleted_at IS NULL
          AND (
            public.is_project_staff(p.id)
            OR (pf.visibility = 'shared_with_client' AND pf.upload_status = 'verified' AND public.is_business_member(p.business_id))
          )
      )
    )
  );
