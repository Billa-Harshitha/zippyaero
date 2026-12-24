-- Run once, only after the intended owner has registered and confirmed their email.
-- Replace the placeholder with the exact email address used for the first owner account.
DO $$
DECLARE
  target_user_id uuid;
BEGIN
  SELECT id INTO target_user_id
  FROM auth.users
  WHERE lower(email) = lower('REPLACE_WITH_OWNER_EMAIL')
    AND email_confirmed_at IS NOT NULL;

  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'No confirmed Supabase Auth user found for the specified owner email';
  END IF;

  INSERT INTO public.user_roles (user_id, role, granted_by)
  VALUES (target_user_id, 'super_admin', target_user_id)
  ON CONFLICT (user_id, role) DO NOTHING;
END;
$$;
