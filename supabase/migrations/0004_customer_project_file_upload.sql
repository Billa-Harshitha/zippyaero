-- Allow customer business owners/managers to upload documents to their own projects.
-- Existing agency-admin/staff upload policy remains in place.
-- This policy checks both path segments so an authenticated customer cannot upload
-- into another business or project by choosing a crafted storage object name.

CREATE POLICY project_files_customer_storage_upload
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'project-files'
  AND split_part(name, '/', 1) <> ''
  AND split_part(name, '/', 2) <> ''
  AND EXISTS (
    SELECT 1
    FROM public.projects p
    WHERE p.id::text = split_part(name, '/', 2)
      AND p.business_id::text = split_part(name, '/', 1)
      AND public.is_business_member(p.business_id, ARRAY['owner', 'manager']::text[])
  )
);

-- Inbound acknowledgements may reuse the outbound event key. Keep deduplication
-- within each direction/provider instead of blocking a legitimate callback.
ALTER TABLE public.webhook_events
  DROP CONSTRAINT IF EXISTS webhook_events_idempotency_key_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_webhook_events_direction_provider_key
  ON public.webhook_events (direction, provider, idempotency_key);

-- Pin SECURITY DEFINER function resolution so pg_catalog built-ins cannot be
-- shadowed by objects created in the public schema.
ALTER FUNCTION public.handle_new_user() SET search_path = pg_catalog, public;
ALTER FUNCTION public.has_role(text) SET search_path = pg_catalog, public;
ALTER FUNCTION public.is_super_admin() SET search_path = pg_catalog, public;
ALTER FUNCTION public.is_agency_admin() SET search_path = pg_catalog, public;
ALTER FUNCTION public.is_agency_staff() SET search_path = pg_catalog, public;
ALTER FUNCTION public.is_business_member(uuid, text[]) SET search_path = pg_catalog, public;
ALTER FUNCTION public.is_project_staff(uuid) SET search_path = pg_catalog, public;
ALTER FUNCTION public.is_staff_for_business(uuid) SET search_path = pg_catalog, public;
ALTER FUNCTION public.convert_lead_to_customer(uuid, uuid, uuid, text, boolean, text)
  SET search_path = pg_catalog, public;
ALTER FUNCTION public.is_organization_member(uuid, text[])
  SET search_path = pg_catalog, public;

-- Automation definitions/execution logs can contain operational metadata and
-- customer data; do not expose them to ordinary customer memberships.
DROP POLICY IF EXISTS custom_fields_org_read ON public.custom_field_definitions;
CREATE POLICY custom_fields_org_read ON public.custom_field_definitions
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      custom_field_definitions.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );

DROP POLICY IF EXISTS workflows_org_read ON public.workflow_definitions;
CREATE POLICY workflows_org_read ON public.workflow_definitions
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      workflow_definitions.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );

DROP POLICY IF EXISTS workflow_executions_org_read ON public.workflow_executions;
CREATE POLICY workflow_executions_org_read ON public.workflow_executions
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      workflow_executions.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );

DROP POLICY IF EXISTS integrations_org_read ON public.integration_configs;
CREATE POLICY integrations_org_read ON public.integration_configs
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      integration_configs.organization_id, ARRAY['organization_admin']::text[]
    )
  );

DROP POLICY IF EXISTS business_events_org_read ON public.business_event_logs;
CREATE POLICY business_events_org_read ON public.business_event_logs
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR public.is_organization_member(
      business_event_logs.organization_id,
      ARRAY['organization_admin', 'organization_staff']::text[]
    )
  );


-- Reinstall the hardened lead-conversion body as well as its grants. This makes
-- 0004 a corrective migration even when an earlier 0002 version was already applied.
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
