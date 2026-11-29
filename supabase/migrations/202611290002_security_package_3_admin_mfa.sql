-- ============================================================================
-- Migration 0005: Security Package 3 — Admin MFA (AAL2) Enforcement
-- Enforces Authenticator Assurance Level 2 (aal2) inside public.is_admin()
-- automatically as soon as an admin enrolls and verifies a TOTP factor,
-- without locking out admins prior to enrollment.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM private.admin_users au
    WHERE au.user_id = (SELECT auth.uid())
      AND (
        NOT EXISTS (
          SELECT 1
          FROM auth.mfa_factors mf
          WHERE mf.user_id = au.user_id
            AND mf.status = 'verified'
        )
        OR COALESCE((SELECT auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- Helper allowing the client router to distinguish an admin who still needs to complete
-- their 2FA step-up challenge (aal1 -> aal2) from a non-admin customer account.
CREATE OR REPLACE FUNCTION public.admin_requires_mfa()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM private.admin_users au
    WHERE au.user_id = (SELECT auth.uid())
      AND EXISTS (
        SELECT 1
        FROM auth.mfa_factors mf
        WHERE mf.user_id = au.user_id
          AND mf.status = 'verified'
      )
      AND COALESCE((SELECT auth.jwt() ->> 'aal'), 'aal1') <> 'aal2'
  );
$$;

REVOKE ALL ON FUNCTION public.admin_requires_mfa() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_requires_mfa() FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_requires_mfa() TO authenticated, service_role;
