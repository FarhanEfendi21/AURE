-- ============================================================================
-- pgTAP RLS & Authorization Test Suite (PRD 20.1 & 20.2: AT-02, AT-07, AT-13)
-- Run via: supabase test db
-- ============================================================================

BEGIN;

SELECT plan(12);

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
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'products/dddddddd-dddd-dddd-dddd-dddddddddddd/secret.webp', 0, true);

-- ============================================================================
-- 1. ANON ROLE TESTS
-- ============================================================================
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claim.sub', '', true);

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

-- ============================================================================
-- 2. AUTHENTICATED NON-ADMIN ROLE TESTS
-- ============================================================================
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);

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

-- ============================================================================
-- 3. ADMIN ROLE TESTS
-- ============================================================================
RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);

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

SELECT * FROM finish();
ROLLBACK;
