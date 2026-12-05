-- ============================================================================
-- pgTAP RLS & Authorization Test Suite (PRD 20.1 & 20.2: AT-02, AT-07, AT-13)
-- Run via: supabase test db
-- ============================================================================

BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(24);

-- Setup test users inside auth.users
INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated', 'admin@test.local', 'hash', now(), '{}', '{}', now(), now()),
  ('22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated', 'regular@test.local', 'hash', now(), '{}', '{}', now(), now());

INSERT INTO private.admin_users (user_id)
VALUES ('11111111-1111-1111-1111-111111111111');

-- Seed fixture category & products as postgres
INSERT INTO public.categories (id, name, slug, is_active)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Aktif', 'aktif-test', true),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Nonaktif', 'nonaktif-test', false);

INSERT INTO public.products (id, category_id, name, slug, description, price, condition, publication_status, availability_status)
VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Produk Published', 'produk-published-test', 'Deskripsi valid', 150000, 'like_new', 'published', 'available'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Produk Draft', 'produk-draft-test', 'Deskripsi rahasia draft', 200000, 'good', 'draft', 'available'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Produk Archived', 'produk-archived-test', 'Deskripsi arsip', 100000, 'fair', 'archived', 'sold');

INSERT INTO public.product_images (product_id, storage_path, sort_order, is_cover)
VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'products/cccccccc-cccc-cccc-cccc-cccccccccccc/cover.webp', 0, true),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'products/dddddddd-dddd-dddd-dddddddddddd/secret.webp', 0, true);

INSERT INTO public.store_settings (store_name, short_description, whatsapp_number)
VALUES ('AURE Test', 'Curated Goods', '6281122334455')
ON CONFLICT (singleton_key) DO UPDATE
SET
  store_name = EXCLUDED.store_name,
  short_description = EXCLUDED.short_description,
  whatsapp_number = EXCLUDED.whatsapp_number;

-- ============================================================================
-- 1. ANON ROLE TESTS
-- ============================================================================
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT is(
  (SELECT COUNT(*)::int FROM public.products WHERE slug IN ('produk-published-test', 'produk-draft-test', 'produk-archived-test')),
  1,
  'Anon only sees published products, never draft or archived'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.categories WHERE slug IN ('aktif-test', 'nonaktif-test')),
  1,
  'Anon only sees active categories'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.product_images WHERE product_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd'),
  0,
  'Anon cannot see product_images metadata belonging to draft products'
);

SELECT throws_ok(
  $$INSERT INTO public.products (category_id, name, slug, description, price, condition)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Hack', 'hack-anon', 'Desc', 1000, 'good')$$,
  '42501',
  NULL,
  'Anon cannot INSERT products'
);

SELECT throws_ok(
  $$SELECT * FROM private.admin_users$$,
  '42501',
  NULL,
  'Anon cannot read private.admin_users'
);

SELECT is(
  (SELECT store_name FROM public.store_settings LIMIT 1),
  'AURE Test',
  'Anon can read non-sensitive public store_settings columns'
);

SELECT throws_ok(
  $$SELECT whatsapp_number FROM public.store_settings$$,
  '42501',
  NULL,
  'Anon cannot read whatsapp_number column from store_settings'
);

SELECT throws_ok(
  $$SELECT * FROM private.audit_logs$$,
  '42501',
  NULL,
  'Anon cannot read private.audit_logs'
);

-- ============================================================================
-- 2. AUTHENTICATED NON-ADMIN ROLE TESTS
-- ============================================================================
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated","aal":"aal1"}',
  true
);

SELECT is(public.is_admin(), false, 'Non-admin authenticated user has is_admin() = false');

SELECT is(
  (SELECT COUNT(*)::int FROM public.products WHERE slug IN ('produk-published-test', 'produk-draft-test', 'produk-archived-test')),
  1,
  'Non-admin authenticated user cannot see draft or archived products'
);

SELECT throws_ok(
  $$INSERT INTO public.products (category_id, name, slug, description, price, condition)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Hack Auth', 'hack-auth', 'Desc', 1000, 'good')$$,
  '42501',
  NULL,
  'Non-admin authenticated user cannot INSERT products'
);

SELECT throws_ok(
  $$SELECT public.get_admin_dashboard_stats()$$,
  '42501',
  NULL,
  'Non-admin authenticated user cannot call get_admin_dashboard_stats()'
);

SELECT is(
  (SELECT whatsapp_number FROM public.store_settings LIMIT 1),
  '6281122334455',
  'Authenticated member can read whatsapp_number from store_settings'
);

SELECT throws_ok(
  $$SELECT * FROM private.audit_logs$$,
  '42501',
  NULL,
  'Non-admin authenticated user cannot read private.audit_logs'
);

-- ============================================================================
-- 3. ADMIN ROLE TESTS
-- ============================================================================
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}',
  true
);

SELECT is(public.is_admin(), true, 'Provisioned admin has is_admin() = true');

SELECT is(
  (SELECT COUNT(*)::int FROM public.products WHERE slug IN ('produk-published-test', 'produk-draft-test', 'produk-archived-test')),
  3,
  'Admin sees published, draft, and archived products'
);

SELECT lives_ok(
  $$INSERT INTO public.products (category_id, name, slug, description, price, condition, publication_status)
    VALUES ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Admin Created', 'admin-created-test', 'Valid', 175000, 'like_new', 'draft')$$,
  'Admin can INSERT products'
);

SELECT lives_ok(
  $$UPDATE public.store_settings SET whatsapp_number = '6289988776655' WHERE singleton_key = true$$,
  'Admin can UPDATE store_settings whatsapp_number'
);

RESET ROLE;

SELECT is(
  (
    SELECT COUNT(*)::int
    FROM private.audit_logs
    WHERE table_name = 'store_settings'
      AND action = 'UPDATE'
      AND actor_id = '11111111-1111-1111-1111-111111111111'
      AND 'whatsapp_number' = ANY(changed_fields)
  ),
  1,
  'Audit trigger records actor_id and whatsapp_number change in private.audit_logs'
);

-- ============================================================================
-- 4. ADMIN MFA (AAL2) ENFORCEMENT TESTS (Security Package 3)
-- ============================================================================
INSERT INTO auth.mfa_factors (
  id,
  user_id,
  friendly_name,
  factor_type,
  status,
  created_at,
  updated_at,
  secret
)
VALUES (
  'ffffffff-ffff-ffff-ffff-ffffffffffff',
  '11111111-1111-1111-1111-111111111111',
  'AURE Admin TOTP',
  'totp',
  'verified',
  now(),
  now(),
  'JBSWY3DPEHPK3PXP'
);

SET LOCAL ROLE authenticated;
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal1"}',
  true
);

SELECT is(
  public.is_admin(),
  false,
  'Admin with verified MFA factor is denied is_admin() when session is only aal1'
);

SELECT is(
  public.admin_requires_mfa(),
  true,
  'admin_requires_mfa() flags enrolled admin session at aal1'
);

SELECT throws_ok(
  $$INSERT INTO public.categories (name, slug, is_active) VALUES ('Bypass MFA', 'bypass-mfa', true)$$,
  '42501',
  NULL,
  'Admin with verified MFA factor cannot write data using stolen password-only (aal1) session'
);

SELECT set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated","aal":"aal2"}',
  true
);

SELECT is(
  public.is_admin(),
  true,
  'Admin with verified MFA factor regains is_admin() = true once upgraded to aal2'
);

SELECT is(
  public.admin_requires_mfa(),
  false,
  'admin_requires_mfa() returns false once session is upgraded to aal2'
);

SELECT * FROM finish();
ROLLBACK;
