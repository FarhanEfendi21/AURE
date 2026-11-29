# Database, Storage, Keamanan RLS & Validasi Error

Backend AURE dijalankan penuh di **Supabase** (PostgreSQL 15 + Supabase Auth + Supabase Storage) dengan kontrol akses berbasis Row Level Security (RLS) dan prinsip *least privilege*.

## Urutan Migrasi (`supabase/migrations/`)

1. `202611250001_initial_schema.sql` — Schema `private`, tabel inti (`categories`, `products`, `product_images`, `store_settings`), trigger, index performa, fungsi `is_admin()`, RPC `get_admin_dashboard_stats()`, RLS, dan grants.
2. `202611250002_storage_policies.sql` — Bucket publik `product-images` (limit 5 MB, MIME `image/jpeg`, `image/png`, `image/webp`) dan policy Storage.
3. `202611260001_customer_profiles.sql` — Tabel `public.profiles`, trigger auto-provisioning `on_auth_user_created`, dan RLS profil pelanggan.
4. `202611290001_security_package_2.sql` — Penguncian hak baca kolom `whatsapp_number` dari `anon`, penghapusan policy `UPDATE` pada `storage.objects`, serta tabel forensik append-only `private.audit_logs` beserta trigger pada `store_settings`, `products`, dan `categories`.
5. `202611290002_security_package_3_admin_mfa.sql` — Penegakan klaim JWT `aal2` (TOTP MFA) otomatis di dalam `public.is_admin()` dan helper `public.admin_requires_mfa()` begitu admin memiliki faktor `verified` di `auth.mfa_factors`.
6. `supabase/seed.sql` *(opsional dev)* — Mengisi singleton `store_settings` awal dan 6 kategori baseline (`Atasan`, `Luaran`, `Bawahan`, `Tas`, `Sepatu`, `Aksesori`).

## Skema Tabel & Constraint

| Tabel | Kolom & Aturan Kunci | Trigger / Index Penting |
| :--- | :--- | :--- |
| `private.admin_users` | `user_id` PK → `auth.users(id)` `ON DELETE CASCADE`, `created_by` | Tidak terekspos PostgREST; hanya `postgres` & `service_role` |
| `public.categories` | `name` (1–80), `slug` unik (regex), `sort_order`, `is_active` | Trigger `updated_at`; index `(is_active, sort_order, name)` |
| `public.products` | `category_id` FK `ON DELETE RESTRICT`, `price` bigint `>= 0`, `condition` (`like_new\|good\|fair`), `publication_status` (`draft\|published\|archived`), `availability_status` (`available\|reserved\|sold`), `is_featured` | Trigger `updated_at` & `handle_product_published_at`; index publikasi, kategori, ketersediaan, dan partial index `is_featured WHERE published` |
| `public.product_images` | `product_id` FK `ON DELETE CASCADE`, `storage_path` unik, `sort_order`, `is_cover` | Partial unique index `idx_product_images_single_cover` (maks 1 cover per produk); index `(product_id, sort_order, created_at)` |
| `public.store_settings` | `singleton_key` unik `CHECK (singleton_key = true)`, `whatsapp_number` (`^[1-9][0-9]{7,14}$`), URL sosial, `show_sold_products` | Trigger `updated_at`; tidak ada policy `DELETE` |
| `public.profiles` | `id` PK → `auth.users(id)` `ON DELETE CASCADE`, `full_name` (2–100), `whatsapp_number` opsional | Trigger `updated_at`; trigger `on_auth_user_created` (`handle_new_auth_user`) normalisasi nama & WA |

## Matriks Kebijakan RLS

### Tabel PostgreSQL

| Resource | `anon` | `authenticated` (Member) | `authenticated` (`is_admin() = true`) |
| :--- | :--- | :--- | :--- |
| `private.admin_users` | Ditolak | Ditolak | Ditolak (cek hanya lewat `is_admin()`) |
| `public.categories` | `SELECT` jika `is_active` | `SELECT` jika `is_active` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` semua |
| `public.products` | `SELECT` jika `published` | `SELECT` jika `published` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` semua |
| `public.product_images` | `SELECT` jika produk `published` | `SELECT` jika produk `published` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` semua |
| `public.store_settings` | `SELECT` kolom publik (tanpa `whatsapp_number`) | `SELECT` semua (termasuk `whatsapp_number`) | `SELECT`, `INSERT`, `UPDATE` (tanpa `DELETE`) |
| `public.profiles` | Ditolak | `SELECT` & `UPDATE` milik sendiri (`auth.uid() = id`) | `SELECT` semua, `UPDATE` milik sendiri |
| `private.audit_logs` | Ditolak | Ditolak | Ditolak via API (append-only oleh trigger `SECURITY DEFINER`, dibaca `postgres`/`service_role`) |
| `get_admin_dashboard_stats()` | Ditolak | Ditolak (`42501`) | `EXECUTE` diizinkan |

### Storage Bucket (`product-images`)

- **SELECT (`anon`, `authenticated`):** Publik untuk seluruh objek dalam bucket `product-images`.
- **INSERT (`authenticated`):** Hanya `is_admin()` dan wajib berada di prefix folder pertama `products` (`(storage.foldername(name))[1] = 'products'`).
- **DELETE (`authenticated`):** Hanya `is_admin()` (policy `UPDATE` dihapus karena seluruh unggahan bersifat immutable `upsert: false`).

## Hardening Aplikasi & Header HTTP (Paket 1)

- **Content-Security-Policy (CSP) & HSTS (`vercel.json`, `index.html`, `public/theme-init.js`):**
  - Skrip inisialisasi tema anti-FOUC dipisahkan ke `/theme-init.js` (ikut diprecache Service Worker di `vite.config.ts`) sehingga `script-src` tidak memerlukan `'unsafe-inline'` maupun `'unsafe-eval'`.
  - `connect-src` dibatasi ke `'self'`, `*.supabase.co`, Google Fonts, dan Vercel Toolbar preview untuk memitigasi eksfiltrasi token `localStorage`, dilengkapi `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, serta `Strict-Transport-Security` (`max-age=63072000; includeSubDomains; preload`).
- **Sanitasi Pencarian PostgREST (`src/services/products.service.ts`):** `sanitizeSearchTerm()` menyaring operator pemisah `.or()` dan wildcard/escape `ILIKE` (`[,%()._*\\]`) serta membatasi panjang kueri maksimum `80` karakter.
- **Pembersihan EXIF/GPS Foto Produk (`src/lib/image-optimizer.ts`):** Seluruh foto unggahan admin wajib melewati re-encode `<canvas>` (`image/webp`, termasuk file WebP kecil `<= 350 KB` atau kompresi cadangan kualitas `0.72`) sehingga metadata kamera/koordinat GPS terhapus sebelum masuk ke bucket publik `product-images`.

## Pemetaan Error (`src/services/error-mapper.ts`)

`mapSupabaseError()` menerjemahkan kode Postgres/PostgREST/Auth/Storage agar pesan SQL mentah tidak bocor ke pengguna:

- `23505` (unique) → pesan slug/data duplikat.
- `23503` (foreign key) → peringatan kategori masih dipakai produk.
- `42501` / RLS / forbidden → pesan hak akses tidak memadai.
- `PGRST116` → data tidak ditemukan.
- Error Auth (`invalid login credentials`, `email not confirmed`, `already registered`, `signups not allowed`, `weak_password`, `same_password`, `jwt expired`, HTTP `401`/`429`) dan Storage (`file size`, `mime`) → pesan tindakan spesifik berbahasa Indonesia.

## Pengujian & Verifikasi

- **Database RLS (pgTAP):**
  - `supabase/tests/rls.test.sql` (12 assertions: isolasi `anon`, non-admin `authenticated`, admin, dan `private.admin_users`).
  - `supabase/tests/profiles_rls.test.sql` (6 assertions: auto-provisioning trigger, normalisasi WA, isolasi baca/ubah profil antar pelanggan).
  - Perintah: `supabase test db` (membutuhkan Supabase CLI + Docker lokal).
- **Frontend Unit & Component (Vitest + Testing Library):**
  - Konfigurasi: `vitest.config.ts` (`jsdom`, `src/test/setup.ts`).
  - Perintah: `npm run test`, `npm run typecheck`, `npm run lint`, `npm run build`.
