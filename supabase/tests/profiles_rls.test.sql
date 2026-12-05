-- ============================================================================
-- pgTAP RLS Tests for Storefront Customer Profiles & Role Isolation
-- Run via: supabase test db
-- ============================================================================

BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path TO public, extensions;

SELECT plan(6);

INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
VALUES
  ('33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated', 'buyer1@test.local', 'hash', now(), '{}', '{"full_name":"Nadia Putri","whatsapp_number":"081234567890"}', now(), now()),
  ('44444444-4444-4444-4444-444444444444', 'authenticated', 'authenticated', 'buyer2@test.local', 'hash', now(), '{}', '{"full_name":"Bima Pratama"}', now(), now());

SELECT is(
  (SELECT whatsapp_number FROM public.profiles WHERE id = '33333333-3333-3333-3333-333333333333'),
  '6281234567890',
  'Trigger auto-provisions profile and normalizes WhatsApp number'
);

SET LOCAL ROLE anon;
SELECT throws_ok(
  $$SELECT * FROM public.profiles$$,
  '42501',
  NULL,
  'Anon cannot read customer profiles'
);

RESET ROLE;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '33333333-3333-3333-3333-333333333333', true);
SELECT set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated","aal":"aal1"}',
  true
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.profiles),
  1,
  'Customer only sees their own profile'
);

SELECT is(public.is_admin(), false, 'Storefront customer is not admin');

SELECT lives_ok(
  $$UPDATE public.profiles SET full_name = 'Nadia Updated' WHERE id = '33333333-3333-3333-3333-333333333333'$$,
  'Customer can update own profile'
);

UPDATE public.profiles SET full_name = 'Hijacked' WHERE id = '44444444-4444-4444-4444-444444444444';
RESET ROLE;
SELECT is(
  (SELECT full_name FROM public.profiles WHERE id = '44444444-4444-4444-4444-444444444444'),
  'Bima Pratama',
  'Customer cannot update another customer profile'
);

SELECT * FROM finish();
ROLLBACK;
