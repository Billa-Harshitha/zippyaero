-- PROPOSED / NOT APPLIED TO ANY SUPABASE PROJECT.
-- Requires review of actual deployed migration history. Run on disposable staging first.
-- Replaces hazardous multi-request write sequences with single transactional RPCs.
BEGIN;

CREATE OR REPLACE FUNCTION public.replace_user_roles_atomic(
  p_actor_id uuid,
  p_target_id uuid,
  p_roles text[],
  p_account_status text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  -- Serialize this rare administrative action. Re-check the initiating actor
  -- after acquiring the lock; concurrent demotions cannot remove every admin.
  PERFORM pg_catalog.pg_advisory_xact_lock(734825641234::bigint);
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.user_id = p.id
    WHERE p.id = p_actor_id AND p.account_status = 'active'
      AND p.deleted_at IS NULL AND r.role = 'super_admin'
  ) THEN RAISE EXCEPTION 'Role operation not authorized' USING ERRCODE = '42501'; END IF;
  IF p_roles IS NULL OR pg_catalog.cardinality(p_roles) < 1 OR pg_catalog.cardinality(p_roles) > 4
    OR EXISTS (SELECT 1 FROM pg_catalog.unnest(p_roles) r WHERE r IS NULL OR r NOT IN ('super_admin', 'admin', 'staff', 'customer'))
    OR (SELECT count(DISTINCT r) FROM pg_catalog.unnest(p_roles) r) <> pg_catalog.cardinality(p_roles)
    OR (p_account_status IS NOT NULL AND p_account_status NOT IN ('active','suspended','deactivated'))
  THEN RAISE EXCEPTION 'Invalid role operation' USING ERRCODE = '22023'; END IF;
  IF p_actor_id = p_target_id AND (NOT ('super_admin' = ANY(p_roles)) OR
    (p_account_status IS NOT NULL AND p_account_status <> 'active'))
  THEN RAISE EXCEPTION 'Self-demotion or self-suspension is not allowed' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_target_id AND deleted_at IS NULL)
  THEN RAISE EXCEPTION 'Target unavailable' USING ERRCODE = '22023'; END IF;

  -- Preserve role grant identity/history for roles that remain assigned.
  DELETE FROM public.user_roles WHERE user_id = p_target_id AND NOT (role = ANY(p_roles));
  INSERT INTO public.user_roles (user_id, role, granted_by)
    SELECT p_target_id, r, p_actor_id FROM pg_catalog.unnest(p_roles) r
    ON CONFLICT (user_id, role) DO NOTHING;
  IF p_account_status IS NOT NULL THEN
    UPDATE public.profiles SET account_status = p_account_status WHERE id = p_target_id;
  END IF;
  INSERT INTO public.audit_logs (actor_id, actor_role, action, resource_type, resource_id, details_json)
    VALUES (p_actor_id, 'super_admin', 'user_roles.updated', 'profile', p_target_id::text,
      pg_catalog.jsonb_build_object('roles', p_roles, 'accountStatus', p_account_status));
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.replace_user_roles_atomic(uuid,uuid,text[],text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_user_roles_atomic(uuid,uuid,text[],text) TO service_role;

-- In addition to existing permissive role/membership rules, enforce identity
-- and tenant consistency even if a browser bypasses the Next API into PostgREST.
DROP POLICY IF EXISTS tickets_insert_identity_tenant ON public.support_tickets;
CREATE POLICY tickets_insert_identity_tenant ON public.support_tickets
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND (project_id IS NULL OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_id AND p.business_id = support_tickets.business_id
    ))
  );

CREATE OR REPLACE FUNCTION public.create_support_ticket_atomic(
  p_ticket_number text, p_business_id uuid, p_project_id uuid, p_subject text,
  p_category text, p_priority text, p_message text
)
RETURNS public.support_tickets
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_ticket public.support_tickets;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = v_actor AND account_status = 'active' AND deleted_at IS NULL
  ) THEN RAISE EXCEPTION 'Ticket operation unauthorized' USING ERRCODE = '42501'; END IF;
  IF p_ticket_number IS NULL OR p_ticket_number !~ '^ZAT-[A-Z0-9-]{4,64}$' OR
    p_subject IS NULL OR pg_catalog.char_length(pg_catalog.btrim(p_subject)) NOT BETWEEN 4 AND 180 OR
    p_message IS NULL OR pg_catalog.char_length(pg_catalog.btrim(p_message)) NOT BETWEEN 10 AND 4000
  THEN RAISE EXCEPTION 'Invalid ticket input' USING ERRCODE = '22023'; END IF;
  IF p_project_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.projects WHERE id = p_project_id AND business_id = p_business_id
  ) THEN RAISE EXCEPTION 'Project not found or unavailable' USING ERRCODE = '42501'; END IF;

  -- Existing RLS applies to both inserts; a failure in the second rolls back the first.
  INSERT INTO public.support_tickets
    (ticket_number,business_id,project_id,created_by,subject,category,priority)
    VALUES (p_ticket_number,p_business_id,p_project_id,v_actor,p_subject,p_category,p_priority)
    RETURNING * INTO v_ticket;
  INSERT INTO public.ticket_messages (ticket_id,sender_id,body,is_internal)
    VALUES (v_ticket.id,v_actor,p_message,false);
  RETURN v_ticket;
END;
$$;
REVOKE ALL ON FUNCTION public.create_support_ticket_atomic(text,uuid,uuid,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_support_ticket_atomic(text,uuid,uuid,text,text,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.publish_template_config_atomic(
  p_template_id uuid,
  p_config_name text, p_theme jsonb, p_content jsonb
)
RETURNS public.template_configs
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_version text;
  v_config public.template_configs;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.user_roles r ON p.id = r.user_id
    WHERE p.id = v_actor AND p.account_status = 'active' AND p.deleted_at IS NULL
      AND r.role IN ('super_admin','admin')
  ) THEN RAISE EXCEPTION 'Template operation unauthorized' USING ERRCODE = '42501'; END IF;
  IF p_config_name IS NULL OR pg_catalog.char_length(pg_catalog.btrim(p_config_name)) NOT BETWEEN 2 AND 120 OR
    p_theme IS NULL OR pg_catalog.jsonb_typeof(p_theme) <> 'object' OR
    p_content IS NULL OR pg_catalog.jsonb_typeof(p_content) <> 'object' OR
    pg_catalog.octet_length(p_theme::text) > 4096 OR pg_catalog.octet_length(p_content::text) > 16384
  THEN RAISE EXCEPTION 'Invalid template configuration' USING ERRCODE = '22023'; END IF;

  -- Row lock serializes published configurations per template.
  SELECT version INTO v_version FROM public.website_templates WHERE id = p_template_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Template unavailable' USING ERRCODE = '22023'; END IF;
  UPDATE public.template_configs SET is_active = false
    WHERE template_id = p_template_id AND is_active;
  INSERT INTO public.template_configs
    (template_id,config_name,template_version,theme_overrides_json,content_overrides_json,is_active,created_by)
    VALUES (p_template_id,p_config_name,v_version,p_theme,p_content,true,v_actor)
    RETURNING * INTO v_config;
  RETURN v_config;
END;
$$;
REVOKE ALL ON FUNCTION public.publish_template_config_atomic(uuid,text,jsonb,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_template_config_atomic(uuid,text,jsonb,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.record_public_lead_atomic(
  p_payload jsonb, p_subject_hash text, p_ip_hash text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_id uuid;
  v_existing uuid;
BEGIN
  IF p_payload IS NULL OR pg_catalog.jsonb_typeof(p_payload) <> 'object'
    OR pg_catalog.octet_length(p_payload::text) > 65536
    OR (p_payload->'consentGiven') IS DISTINCT FROM 'true'::jsonb
    OR p_subject_hash IS NULL OR p_subject_hash !~ '^[a-f0-9]{24}$'
    OR p_ip_hash IS NULL OR p_ip_hash !~ '^[a-f0-9]{24}$'
  THEN RAISE EXCEPTION 'Invalid enquiry input' USING ERRCODE = '22023'; END IF;
  SELECT id INTO v_existing FROM public.leads
    WHERE email_lower = pg_catalog.lower(pg_catalog.btrim(p_payload->>'email'))
      AND status <> 'lost'
    ORDER BY created_at DESC LIMIT 1;
  INSERT INTO public.leads (
    full_name,email,phone,business_name,industry,required_service,package_interest,
    project_description,budget_range,expected_timeline,business_size,desired_outcome,
    automation_requirements,industry_requirements,enquiry_source,consent_given,consent_at
  ) VALUES (
    p_payload->>'fullName',p_payload->>'email',NULLIF(p_payload->>'phone',''),
    NULLIF(p_payload->>'businessName',''),p_payload->>'industry',p_payload->>'requiredService',
    NULLIF(p_payload->>'packageInterest',''),p_payload->>'projectDescription',
    NULLIF(p_payload->>'budgetRange',''),NULLIF(p_payload->>'expectedTimeline',''),
    NULLIF(p_payload->>'businessSize',''),NULLIF(p_payload->>'desiredOutcome',''),
    NULLIF(p_payload->>'automationRequirements',''),NULLIF(p_payload->>'industryRequirements',''),
    p_payload->>'enquirySource',true,pg_catalog.now()
  ) RETURNING id INTO v_id;
  INSERT INTO public.consents (lead_id,subject_hash,consent_type,granted,ip_hash)
    VALUES (v_id,p_subject_hash,'lead_processing',true,p_ip_hash);
  INSERT INTO public.lead_activities (lead_id,activity_type,summary)
    VALUES (v_id,'created',CASE WHEN v_existing IS NULL THEN 'New enquiry captured from website'
      ELSE 'New enquiry captured (existing enquiry flagged internally)' END);
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.record_public_lead_atomic(jsonb,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_public_lead_atomic(jsonb,text,text) TO service_role;

-- Row-level access alone does not restrict which columns a browser can
-- update through PostgREST. Mirror the narrow existing app mutations for
-- non-admin users while leaving agency Admin/Super Admin policy unchanged.
CREATE OR REPLACE FUNCTION public.guard_scoped_update_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid;
  v_allowed text[];
BEGIN
  -- Trusted database/service operations are not browser updates.
  IF current_user <> 'authenticated' THEN RETURN NEW; END IF;
  v_actor := auth.uid();
  IF v_actor IS NULL THEN RAISE EXCEPTION 'Update unauthorized' USING ERRCODE = '42501'; END IF;
  IF EXISTS (
    SELECT 1 FROM public.profiles p JOIN public.user_roles r ON r.user_id = p.id
    WHERE p.id = v_actor AND p.account_status = 'active' AND p.deleted_at IS NULL
      AND r.role IN ('super_admin','admin')
  ) THEN RETURN NEW; END IF;

  CASE TG_TABLE_NAME
    WHEN 'leads' THEN v_allowed := ARRAY['status','next_follow_up_at','updated_at','email_lower','phone_digits'];
    WHEN 'project_tasks' THEN v_allowed := ARRAY['status','updated_at'];
    WHEN 'support_tickets' THEN v_allowed := ARRAY['status','resolved_at','updated_at'];
    WHEN 'project_milestones' THEN
      v_allowed := ARRAY['status','client_feedback','approved_by','approved_at','updated_at'];
      IF NEW.status NOT IN ('approved','revision_requested')
        OR (NEW.status = 'approved' AND (NEW.approved_by IS DISTINCT FROM v_actor OR NEW.approved_at IS NULL))
        OR (NEW.status = 'revision_requested' AND (NEW.approved_by IS NOT NULL OR NEW.approved_at IS NOT NULL))
      THEN RAISE EXCEPTION 'Invalid client decision' USING ERRCODE = '42501'; END IF;
    ELSE RAISE EXCEPTION 'Unsupported scoped update' USING ERRCODE = '42501';
  END CASE;
  IF (pg_catalog.to_jsonb(NEW) - v_allowed) IS DISTINCT FROM (pg_catalog.to_jsonb(OLD) - v_allowed)
  THEN RAISE EXCEPTION 'Restricted columns cannot be modified' USING ERRCODE = '42501'; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_scoped_update_columns() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_scoped_update_columns() TO authenticated;

DROP TRIGGER IF EXISTS guard_scoped_lead_columns ON public.leads;
CREATE TRIGGER guard_scoped_lead_columns BEFORE UPDATE ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.guard_scoped_update_columns();
DROP TRIGGER IF EXISTS guard_scoped_task_columns ON public.project_tasks;
CREATE TRIGGER guard_scoped_task_columns BEFORE UPDATE ON public.project_tasks
  FOR EACH ROW EXECUTE FUNCTION public.guard_scoped_update_columns();
DROP TRIGGER IF EXISTS guard_scoped_ticket_columns ON public.support_tickets;
CREATE TRIGGER guard_scoped_ticket_columns BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.guard_scoped_update_columns();
DROP TRIGGER IF EXISTS guard_scoped_milestone_columns ON public.project_milestones;
CREATE TRIGGER guard_scoped_milestone_columns BEFORE UPDATE ON public.project_milestones
  FOR EACH ROW EXECUTE FUNCTION public.guard_scoped_update_columns();

-- Authenticated users can mark notifications read, but cannot forge their contents.
REVOKE UPDATE ON TABLE public.notifications FROM anon, authenticated;
GRANT UPDATE (read_at) ON TABLE public.notifications TO authenticated;

DROP POLICY IF EXISTS lead_notes_insert_actor_identity ON public.lead_notes;
CREATE POLICY lead_notes_insert_actor_identity ON public.lead_notes
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (author_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS lead_activities_insert_actor_identity ON public.lead_activities;
CREATE POLICY lead_activities_insert_actor_identity ON public.lead_activities
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (actor_id = (SELECT auth.uid()));

COMMIT;
