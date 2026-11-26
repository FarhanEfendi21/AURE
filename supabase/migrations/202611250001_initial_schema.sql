-- ============================================================================
-- Migration 0001: Initial Schema, Indexes, Triggers, Admin Auth Helper & RLS
-- PWA Toko Preloved (AURE — CURATED PRELOVED GOODS) — Baseline MVP
-- ============================================================================

-- 1. Private schema for sensitive admin membership (NOT exposed by PostgREST)
CREATE SCHEMA IF NOT EXISTS private;

REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon;
REVOKE ALL ON SCHEMA private FROM authenticated;
GRANT USAGE ON SCHEMA private TO postgres, service_role;

CREATE TABLE IF NOT EXISTS private.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

REVOKE ALL ON TABLE private.admin_users FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE private.admin_users TO postgres, service_role;

-- 2. Admin authorization helper (SECURITY DEFINER with locked search_path)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM private.admin_users
    WHERE user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- 3. Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- 4. Products published_at trigger function
CREATE OR REPLACE FUNCTION public.handle_product_published_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.publication_status = 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 5. Core Tables
-- ============================================================================

-- 5.1 Categories
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) <= 100),
  description text CHECK (description IS NULL OR char_length(description) <= 500),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 5.2 Products
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 150),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) <= 180),
  description text NOT NULL CHECK (char_length(trim(description)) BETWEEN 1 AND 5000),
  price bigint NOT NULL CHECK (price >= 0),
  condition text NOT NULL CHECK (condition IN ('like_new', 'good', 'fair')),
  brand text CHECK (brand IS NULL OR char_length(brand) <= 100),
  size text CHECK (size IS NULL OR char_length(size) <= 60),
  color text CHECK (color IS NULL OR char_length(color) <= 60),
  material text CHECK (material IS NULL OR char_length(material) <= 120),
  measurements text CHECK (measurements IS NULL OR char_length(measurements) <= 1000),
  publication_status text NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),
  availability_status text NOT NULL DEFAULT 'available'
    CHECK (availability_status IN ('available', 'reserved', 'sold')),
  is_featured boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER set_products_published_at
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_product_published_at();

-- 5.3 Product Images
CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE CHECK (char_length(trim(storage_path)) > 0),
  alt_text text CHECK (alt_text IS NULL OR char_length(alt_text) <= 200),
  sort_order integer NOT NULL DEFAULT 0,
  is_cover boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enforce at most one cover image per product
CREATE UNIQUE INDEX idx_product_images_single_cover
  ON public.product_images (product_id)
  WHERE is_cover = true;

-- 5.4 Store Settings (Singleton public configuration)
CREATE TABLE public.store_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key boolean NOT NULL DEFAULT true UNIQUE CHECK (singleton_key = true),
  store_name text NOT NULL CHECK (char_length(trim(store_name)) BETWEEN 1 AND 80),
  short_description text NOT NULL DEFAULT '' CHECK (char_length(short_description) <= 400),
  whatsapp_number text NOT NULL CHECK (whatsapp_number ~ '^[1-9][0-9]{7,14}$'),
  instagram_url text CHECK (instagram_url IS NULL OR instagram_url = '' OR instagram_url ~ '^https?://'),
  tiktok_url text CHECK (tiktok_url IS NULL OR tiktok_url = '' OR tiktok_url ~ '^https?://'),
  contact_email text CHECK (contact_email IS NULL OR contact_email = '' OR contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  location_label text CHECK (location_label IS NULL OR char_length(location_label) <= 120),
  show_sold_products boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- 6. Performance Indexes (PRD 14.6)
-- ============================================================================

CREATE INDEX idx_categories_active_sort
  ON public.categories (is_active, sort_order ASC, name ASC);

CREATE INDEX idx_products_pub_published_at
  ON public.products (publication_status, published_at DESC NULLS LAST);

CREATE INDEX idx_products_category_pub
  ON public.products (category_id, publication_status);

CREATE INDEX idx_products_avail_pub
  ON public.products (availability_status, publication_status);

CREATE INDEX idx_products_featured_published
  ON public.products (is_featured, published_at DESC NULLS LAST)
  WHERE publication_status = 'published';

CREATE INDEX idx_product_images_product_sort
  ON public.product_images (product_id, sort_order ASC, created_at ASC);

-- ============================================================================
-- 7. Admin Dashboard Summary RPC (FR-ADM-01)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  result jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin access required' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'total_products', COUNT(*),
    'published_count', COUNT(*) FILTER (WHERE publication_status = 'published'),
    'draft_count', COUNT(*) FILTER (WHERE publication_status = 'draft'),
    'archived_count', COUNT(*) FILTER (WHERE publication_status = 'archived'),
    'available_count', COUNT(*) FILTER (WHERE publication_status = 'published' AND availability_status = 'available'),
    'reserved_count', COUNT(*) FILTER (WHERE publication_status = 'published' AND availability_status = 'reserved'),
    'sold_count', COUNT(*) FILTER (WHERE publication_status = 'published' AND availability_status = 'sold'),
    'active_categories', (SELECT COUNT(*) FROM public.categories WHERE is_active = true)
  )
  INTO result
  FROM public.products;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO authenticated, service_role;

-- ============================================================================
-- 8. Row Level Security (PRD Section 15.2 & 15.3)
-- ============================================================================

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- 8.1 Categories policies
CREATE POLICY "categories_select_anon"
  ON public.categories
  FOR SELECT
  TO anon
  USING (is_active = true);

CREATE POLICY "categories_select_authenticated"
  ON public.categories
  FOR SELECT
  TO authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "categories_insert_admin"
  ON public.categories
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "categories_update_admin"
  ON public.categories
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "categories_delete_admin"
  ON public.categories
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8.2 Products policies
CREATE POLICY "products_select_anon"
  ON public.products
  FOR SELECT
  TO anon
  USING (publication_status = 'published');

CREATE POLICY "products_select_authenticated"
  ON public.products
  FOR SELECT
  TO authenticated
  USING (publication_status = 'published' OR public.is_admin());

CREATE POLICY "products_insert_admin"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "products_update_admin"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "products_delete_admin"
  ON public.products
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8.3 Product Images policies
CREATE POLICY "product_images_select_anon"
  ON public.product_images
  FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = product_images.product_id
        AND p.publication_status = 'published'
    )
  );

CREATE POLICY "product_images_select_authenticated"
  ON public.product_images
  FOR SELECT
  TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.products p
      WHERE p.id = product_images.product_id
        AND p.publication_status = 'published'
    )
  );

CREATE POLICY "product_images_insert_admin"
  ON public.product_images
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "product_images_update_admin"
  ON public.product_images
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "product_images_delete_admin"
  ON public.product_images
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8.4 Store Settings policies (public read, admin-only write, no delete)
CREATE POLICY "store_settings_select_public"
  ON public.store_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "store_settings_insert_admin"
  ON public.store_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "store_settings_update_admin"
  ON public.store_settings
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8.5 Table-level grants (principle of least privilege)
REVOKE ALL ON public.categories FROM anon, authenticated;
REVOKE ALL ON public.products FROM anon, authenticated;
REVOKE ALL ON public.product_images FROM anon, authenticated;
REVOKE ALL ON public.store_settings FROM anon, authenticated;

GRANT SELECT ON public.categories, public.products, public.product_images, public.store_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.products, public.product_images TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.store_settings TO authenticated;
