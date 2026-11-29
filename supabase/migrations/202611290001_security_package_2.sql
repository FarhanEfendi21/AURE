-- ============================================================================
-- Migration 0004: Security Package 2
-- 1. Column-level privilege lock on store_settings.whatsapp_number (hide from anon)
-- 2. Drop unneeded UPDATE policy on storage.objects (uploads are immutable UUID paths)
-- 3. Append-only forensic audit trail in private.audit_logs + triggers
-- ============================================================================

-- 1. Restrict whatsapp_number from unauthenticated (anon) REST callers.
-- Public visitors and social OG crawlers retain SELECT on non-sensitive store branding columns,
-- while authenticated users (Members & Admins) retain full SELECT including whatsapp_number.
REVOKE SELECT ON public.store_settings FROM anon;

GRANT SELECT (
  id,
  store_name,
  short_description,
  instagram_url,
  tiktok_url,
  contact_email,
  location_label,
  show_sold_products,
  updated_at
) ON public.store_settings TO anon;

-- 2. Remove redundant UPDATE policy on storage.objects (all uploads use upsert = false
-- under products/<productId>/<uuid>.webp and superseded files are deleted, never overwritten).
DROP POLICY IF EXISTS "product_images_storage_update_admin" ON storage.objects;

-- 3. Forensic append-only audit log inside non-exposed private schema.
CREATE TABLE IF NOT EXISTS private.audit_logs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  table_name text NOT NULL,
  record_id uuid,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  actor_id uuid,
  old_data jsonb,
  new_data jsonb,
  changed_fields text[],
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_table_created
  ON private.audit_logs (table_name, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_record_id
  ON private.audit_logs (record_id, created_at DESC);

REVOKE ALL ON TABLE private.audit_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE private.audit_logs TO postgres, service_role;

CREATE OR REPLACE FUNCTION private.record_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  old_json jsonb;
  new_json jsonb;
  rec_id uuid;
  changed text[];
BEGIN
  IF TG_OP = 'INSERT' THEN
    new_json := to_jsonb(NEW);
    rec_id := NULLIF(new_json ->> 'id', '')::uuid;

    INSERT INTO private.audit_logs (table_name, record_id, action, actor_id, new_data)
    VALUES (TG_TABLE_NAME, rec_id, 'INSERT', (SELECT auth.uid()), new_json);

    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    old_json := to_jsonb(OLD);
    new_json := to_jsonb(NEW);

    SELECT COALESCE(array_agg(n.key ORDER BY n.key), ARRAY[]::text[])
    INTO changed
    FROM jsonb_each(new_json) AS n(key, value)
    WHERE n.key <> 'updated_at'
      AND (old_json -> n.key) IS DISTINCT FROM n.value;

    -- Skip logging noise when no substantive column changed
    IF cardinality(changed) = 0 THEN
      RETURN NEW;
    END IF;

    rec_id := COALESCE(NULLIF(new_json ->> 'id', ''), NULLIF(old_json ->> 'id', ''))::uuid;

    INSERT INTO private.audit_logs (
      table_name,
      record_id,
      action,
      actor_id,
      old_data,
      new_data,
      changed_fields
    )
    VALUES (
      TG_TABLE_NAME,
      rec_id,
      'UPDATE',
      (SELECT auth.uid()),
      old_json,
      new_json,
      changed
    );

    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    old_json := to_jsonb(OLD);
    rec_id := NULLIF(old_json ->> 'id', '')::uuid;

    INSERT INTO private.audit_logs (table_name, record_id, action, actor_id, old_data)
    VALUES (TG_TABLE_NAME, rec_id, 'DELETE', (SELECT auth.uid()), old_json);

    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION private.record_audit_log() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS audit_store_settings_changes ON public.store_settings;
CREATE TRIGGER audit_store_settings_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.store_settings
  FOR EACH ROW
  EXECUTE FUNCTION private.record_audit_log();

DROP TRIGGER IF EXISTS audit_products_changes ON public.products;
CREATE TRIGGER audit_products_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION private.record_audit_log();

DROP TRIGGER IF EXISTS audit_categories_changes ON public.categories;
CREATE TRIGGER audit_categories_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION private.record_audit_log();
