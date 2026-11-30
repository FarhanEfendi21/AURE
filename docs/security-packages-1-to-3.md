# Rekap Audit & Hardening Keamanan — Paket 1, Paket 2 & Paket 3

Dokumen ini merangkum seluruh perubahan arsitektur, kode, migrasi SQL, kebijakan keamanan Edge/PWA, pengujian otomatis, serta panduan operasional dari pengerjaan **Paket Keamanan 1, 2, dan 3** pada **AURE — CURATED PRELOVED GOODS** (commit `26836a5`).

---

## Ringkasan Eksekutif

| Paket | Fokus Pertahanan | Ancaman yang Ditutup | Tambahan Dependency |
| :--- | :--- | :--- | :--- |
| **Paket 1** | Browser CSP/HSTS, Sanitasi Query & Privasi Media | XSS via inline script, downgrade HTTP, *clickjacking*, injeksi filter `.or()` PostgREST, kebocoran lokasi GPS/EXIF foto kamera admin | `0` paket baru |
| **Paket 2** | Isolasi Kolom DB, Imutabilitas Storage, Privasi Cache PWA & Audit Trail | *Scraping* nomor WhatsApp toko oleh bot anonim (`anon`), *silent overwrite* file gambar di Storage, sisa cache WA pasca-logout, ketiadaan jejak forensik perubahan admin | `0` paket baru |
| **Paket 3** | Bot Protection (Turnstile), Anti-Enumeration & Admin TOTP 2FA (`aal2`) | *Credential stuffing* & spam registrasi otomatis, panen daftar email terdaftar (*user enumeration*), pengambilalihan akun admin lewat kebocoran password (`aal1`) | `0` paket baru |

---

## Detail Perubahan Per Paket

### Paket 1 — Hardening Browser, Sanitasi Input & Pembersihan EXIF

1. **Penghapusan Inline Script & Penguncian CSP + HSTS:**
   - Memindahkan skrip inisialisasi tema gelap dari blok inline di `index.html` ke skrip eksternal `public/theme-init.js` serta mendaftarkannya ke `includeAssets` Workbox di `vite.config.ts` agar tetap *zero-FOUC* saat offline.
   - Menambahkan header `Content-Security-Policy` ketat tanpa `'unsafe-inline'` maupun `'unsafe-eval'` pada `script-src`, mengunci `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`, `upgrade-insecure-requests`, serta menambahkan `Strict-Transport-Security` (`max-age=63072000; includeSubDomains; preload`) di `vercel.json`.
2. **Perketat Sanitasi Pencarian PostgREST:**
   - Memperbarui `sanitizeSearchTerm()` di `src/services/products.service.ts` untuk membersihkan karakter operator/wildcard/pemisah `[,%()._*\\]` dan membatasi panjang kueri maksimal `80` karakter sebelum dimasukkan ke ekspresi `.or(...)`.
3. **Penghapusan Paksa Metadata Kamera (EXIF / GPS):**
   - Memperbarui `optimizeProductImage()` di `src/lib/image-optimizer.ts` agar selalu mengembalikan blob WebP hasil *re-encode* `<canvas>` (menggunakan percobaan kedua kompak berkualitas `0.72` bila hasil pertama lebih besar dari file asli, alih-alih mengembalikan `File` mentah yang masih menyimpan koordinat GPS/EXIF kamera).

---

### Paket 2 — Isolasi Kolom `store_settings`, Storage & Audit Log (`202611290001_security_package_2.sql`)

1. **Proteksi Kolom `whatsapp_number` di Level PostgreSQL:**
   - Mencabut izin `SELECT` level tabel untuk role `anon` pada `public.store_settings`, lalu memberikan *column-level grant* eksplisit hanya pada kolom non-sensitif (`id`, `store_name`, `brand_tagline`, `short_description`, `instagram_url`, `tiktok_url`, `contact_email`, `location_label`, `show_sold_products`, `created_at`, `updated_at`).
   - Pengunjung anonim dan fungsi `/api/og-product` tetap dapat membaca profil toko, namun upaya query `SELECT whatsapp_number` oleh `anon` langsung ditolak PostgreSQL dengan kode `42501`.
2. **Pemisahan Query TanStack & Proteksi Cache Service Worker:**
   - `fetchStoreSettings(includeWhatsApp = false)` di `src/services/store-settings.service.ts` memisahkan daftar kolom publik vs terautentikasi.
   - `useStoreSettings()` di `src/hooks/useStoreData.ts` memisahkan *query key* menjadi `['store-settings', 'anon' | 'auth']` berdasarkan status sesi aktif, dan `AuthContext.tsx` menghapus cache `['store-settings', 'auth']` seketika saat pengguna keluar (*sign out*).
   - Menambahkan aturan `NetworkOnly` pertama di `vite.config.ts` khusus request `/rest/v1/store_settings` yang mengandung `whatsapp_number` agar nomor telepon toko tidak tersimpan permanen di Cache Storage bersama perangkat publik.
3. **Imutabilitas Objek Storage:**
   - Menghapus policy redundan `product_images_storage_update_admin` pada `storage.objects` (alur foto AURE menggunakan *upload path UUID baru + hapus objek lama*, sehingga pembaruan biner di tempat ditutup).
4. **Tabel Forensik `private.audit_logs` (*Append-Only*):**
   - Membuat tabel `private.audit_logs` di schema `private` (tidak terekspos PostgREST) beserta fungsi trigger `private.record_audit_log()` (`SECURITY DEFINER`, `SET search_path = ''`) pada `public.store_settings`, `public.products`, dan `public.categories`.
   - Mencatat `actor_id` (`auth.uid()`), nama tabel, aksi (`INSERT`/`UPDATE`/`DELETE`), `record_id`, snapshot JSONB `old_data` & `new_data`, serta waktu kejadian; hak `UPDATE` & `DELETE` pada tabel log dicabut dari `anon` dan `authenticated`.

---

### Paket 3 — Turnstile CAPTCHA, Anti-Enumeration & Admin TOTP 2FA (`202611290002_security_package_3_admin_mfa.sql`)

1. **Enforcement Admin 2FA (`aal2`) di Level Database (*Zero Lockout*):**
   - Memperbarui fungsi otorisasi pusat `public.is_admin()` agar memeriksa `auth.mfa_factors`: apabila akun admin sudah memiliki faktor MFA berstatus `'verified'`, maka JWT wajib membawa klaim `(auth.jwt() ->> 'aal') = 'aal2'`.
   - Sebelum admin mendaftarkan TOTP, sesi `aal1` tetap diizinkan masuk agar tidak terjadi penguncian (*zero lockout*); begitu QR TOTP diverifikasi, seluruh kebijakan RLS tabel, RPC statistik, dan Storage otomatis menolak token password-saja (`aal1`).
   - Menambahkan fungsi RPC `public.admin_requires_mfa()` untuk mendeteksi kebutuhan *step-up* `aal1 → aal2` di sisi klien tanpa mengekspos `private.admin_users`.
2. **Alur UI *Step-Up* & Manajemen QR 2FA Admin:**
   - `src/pages/admin/AdminLoginPage.tsx`: menampilkan form verifikasi kode TOTP 6 digit apabila login password berhasil tetapi `mfaRequired` bernilai `true`.
   - `src/features/auth/ProtectedAdminRoute.tsx` & `src/features/auth/AuthContext.tsx`: mengarahkan admin berstatus `aal1` kembali ke `/admin/login` serta menyegarkan hak akses saat menerima event `MFA_CHALLENGE_VERIFIED`.
   - `src/features/auth/AdminMfaCard.tsx` pada `src/pages/admin/AdminSettingsPage.tsx`: menyediakan pendaftaran QR Code SVG + *secret* manual, verifikasi 6 digit aktivasi, serta pencabutan faktor 2FA (yang dilindungi syarat sesi `aal2` oleh Supabase Auth).
3. **Cloudflare Turnstile CAPTCHA (*Progressive Opt-In*):**
   - Membuat helper `src/lib/turnstile-config.ts` dan komponen `src/components/ui/TurnstileWidget.tsx` (`1.65 kB` chunk terpisah) yang memuat skrip Turnstile secara dinamis hanya bila `VITE_TURNSTILE_SITE_KEY` dikonfigurasi, mengikuti tema Light/Dark & bahasa `ID`/`EN`, serta me-reset token *single-use* otomatis setiap kali submit gagal.
   - Dipasang pada `src/pages/public/LoginPage.tsx` (mode masuk & lupa sandi), `src/pages/public/RegisterPage.tsx`, dan `src/pages/admin/AdminLoginPage.tsx`, serta diizinkan di `script-src`, `frame-src`, dan `connect-src` pada `vercel.json`.
4. **Anti-User-Enumeration pada Pendaftaran Pelanggan:**
   - `signUpCustomer()` di `src/services/auth.service.ts` dan `mapSupabaseError()` di `src/services/error-mapper.ts` mengganti pesan konfirmasi duplikasi email (`user_already_exists` / `already registered` / respons samaran `identities: []`) dengan pesan netral standar OWASP agar pihak luar tidak dapat memetakan email pelanggan terdaftar.

---

## Daftar Lengkap File yang Diubah / Ditambahkan (31 File)

### Database SQL & Pengujian RLS (`supabase/`)
- `supabase/migrations/202611290001_security_package_2.sql` *(baru)*
- `supabase/migrations/202611290002_security_package_3_admin_mfa.sql` *(baru)*
- `supabase/tests/rls.test.sql` *(diperluas menjadi 24 asersi pgTAP)*

### Edge Headers, Boot Script & PWA (`root` & `public/`)
- `index.html`
- `public/theme-init.js` *(baru)*
- `vercel.json`
- `vite.config.ts`

### Services, Konfigurasi & Utilitas (`src/lib/` & `src/services/`)
- `src/lib/image-optimizer.ts`
- `src/lib/turnstile-config.ts` *(baru)*
- `src/lib/i18n/translations.ts`
- `src/services/auth.service.ts`
- `src/services/error-mapper.ts`
- `src/services/products.service.ts`
- `src/services/store-settings.service.ts`

### Konteks Auth, Hooks & Komponen UI (`src/features/`, `src/hooks/`, `src/components/`, `src/pages/`)
- `src/components/ui/TurnstileWidget.tsx` *(baru)*
- `src/features/auth/AdminMfaCard.tsx` *(baru)*
- `src/features/auth/auth-context.ts`
- `src/features/auth/AuthContext.tsx`
- `src/features/auth/ProtectedAdminRoute.tsx`
- `src/hooks/useStoreData.ts`
- `src/pages/public/LoginPage.tsx`
- `src/pages/public/RegisterPage.tsx`
- `src/pages/admin/AdminLoginPage.tsx`
- `src/pages/admin/AdminSettingsPage.tsx`

### Unit Tests & Dokumentasi (`src/**/__tests__/` & `docs/`)
- `src/lib/__tests__/security-package-1.test.ts` *(baru)*
- `src/lib/__tests__/security-package-2.test.tsx` *(baru)*
- `src/lib/__tests__/security-package-3.test.tsx` *(baru)*
- `src/features/auth/__tests__/AuthContext.test.tsx`
- `docs/authentication-and-profiles.md`
- `docs/database-and-security.md`
- `docs/whatsapp-inquiry.md`

---

## Urutan Aktivasi Produksi & Verifikasi

1. **Deploy Frontend Terlebih Dahulu:** pastikan commit `26836a5` sudah berstatus *Ready* di Vercel sebelum menjalankan migrasi pencabutan kolom `anon`.
2. **Eksekusi Migrasi SQL di Supabase Dashboard → SQL Editor:**
   - Jalankan `supabase/migrations/202611290001_security_package_2.sql`
   - Jalankan `supabase/migrations/202611290002_security_package_3_admin_mfa.sql`
3. **Aktivasi 2FA Admin:** masuk ke `/admin/settings` → kartu **Keamanan Admin — Autentikasi Dua Faktor (2FA)** → pindai QR dengan aplikasi Authenticator → masukkan 6 digit kode verifikasi.
4. **Aktivasi Cloudflare Turnstile CAPTCHA:**
   - Buat widget *Managed* di Cloudflare Turnstile untuk hostname produksi `.vercel.app` dan `localhost`.
   - Pasang **Site Key** ke `VITE_TURNSTILE_SITE_KEY` di Vercel Environment Variables (serta `.env.local` untuk dev lokal) → lakukan *Redeploy* Vercel hingga *Ready*.
   - Masuk **Supabase Dashboard → Authentication → Attack Protection** → nyalakan **Enable Captcha protection** → pilih **Cloudflare Turnstile** → masukkan **Secret Key** → klik **Save**.
5. **Status Verifikasi Otomatis:**
   - `npm run typecheck` (`tsc -b --noEmit`) — `0` error.
   - `npm run lint` (`eslint .`) — `0` error, `0` warning.
   - `npm run test` (`vitest run`) — **`23/23` file tes (`71/71` assertion) lulus**.
   - `supabase/tests/rls.test.sql` — **`24` assertion pgTAP** mencakup isolasi kolom `whatsapp_number`, audit log `private.audit_logs`, dan transisi `aal1`/`aal2` pada `is_admin()`.
