# AURE · Curated Preloved Goods

[![CI](https://github.com/FarhanEfendi21/AURE/actions/workflows/ci.yml/badge.svg)](https://github.com/FarhanEfendi21/AURE/actions/workflows/ci.yml)

Aplikasi web progresif (PWA) katalog barang preloved satuan (*one-of-one*) dengan storefront editorial publik, akun pelanggan, alur pemesanan terarah via WhatsApp, dan panel administrasi terlindungi 2FA.

*Single-vendor curated preloved storefront and admin PWA built with React 19, Vite 6, TypeScript, Tailwind CSS v4, TanStack Query v5, Supabase (PostgreSQL RLS + TOTP MFA), and Vercel Functions.*

---

## Sorotan Teknis & Keputusan Arsitektur

Project ini dirancang bukan sekadar antarmuka katalog, melainkan studi implementasi keamanan tingkat database, optimasi aset media di browser, dan efisiensi pengiriman bundle pada arsitektur SPA modern:

1. **Pertahanan Berlapis dari Browser hingga PostgreSQL (0 Paket Keamanan Tambahan)**
   - **Isolasi Hak Akses & MFA `aal2`:** Daftar admin disimpan di skema `private.admin_users` yang tidak terekspos ke PostgREST Data API. Fungsi `public.is_admin()` memverifikasi `auth.mfa_factors` sehingga begitu TOTP 2FA diaktifkan, seluruh kebijakan RLS tabel, RPC statistik, dan Storage menolak token login berbasis kata sandi saja (`aal1`).
   - **Proteksi Anti-Scraping Nomor WhatsApp:** Izin `SELECT` level tabel pada `public.store_settings` dicabut dari role `anon` dan diganti *column-level grant* pada kolom publik saja. Nomor WhatsApp hanya dapat diakses sesi terautentikasi, dipisahkan pada kunci cache TanStack Query (`anon` vs `auth`), dibersihkan saat *sign out*, dan dikecualikan dari cache Service Worker (`NetworkOnly`).
   - **Jejak Audit Forensik:** Trigger `SECURITY DEFINER` mencatat setiap mutasi admin (`INSERT`/`UPDATE`/`DELETE`) beserta snapshot JSONB sebelum/sesudah ke tabel *append-only* `private.audit_logs`.
   - **Hardening HTTP & Auth:** Kebijakan `Content-Security-Policy` ketat tanpa `'unsafe-inline'` maupun `'unsafe-eval'` pada `script-src`, header HSTS preload, respons anti-enumerasi email pada registrasi, sanitasi operator pencarian PostgREST, serta widget Cloudflare Turnstile yang dimuat secara *opt-in* (`1.68 kB` chunk terpisah).

2. **Pipeline Foto Sisi Klien & Penghapusan Paksa EXIF/GPS**
   - Sebelum foto diunggah ke bucket `product-images`, browser menjalankan penyesuaian framing rasio `4:5` (zoom, geser, rotasi) dan melakukan *re-encode* melalui `<canvas>` ke format WebP (dengan fallback kualitas dua tahap). Proses ini menurunkan ukuran unggahan sekaligus menghapus koordinat GPS dan metadata EXIF kamera pemilik toko.

3. **Preview Tautan WhatsApp Dinamis Tanpa Biaya SSR Penuh**
   - Storefront tetap disajikan sebagai SPA statis yang ringan, sementara aturan rewrite berbasis `User-Agent` di [vercel.json](./vercel.json) mengarahkan bot pratinjau (`WhatsApp`, `Telegram`, `Twitterbot`, `Discord`, `Facebook`) pada rute `/products/:slug` ke fungsi serverless [`/api/og-product`](./api/og-product.ts) yang menghasilkan tag OpenGraph produk nyata (foto utama, harga Rupiah, ketersediaan, dan ukuran).

4. **Optimasi Bundle, Ketahanan Offline & Aksesibilitas**
   - Pemisahan `manualChunks` (`vendor`, `query`, `supabase`, `forms`) dan *lazy-loading* rute memangkas entry utama `index.js` sebesar **73.5%** (`549.65 kB` menjadi `145.74 kB`).
   - Komponen galeri WebGL2 (`CircularGallery`) dimuat secara *on-demand* dengan fallback otomatis ke grid standar apabila konteks WebGL2 gagal atau hilang, dilengkapi kontrol jeda animasi (WCAG 2.2.2), dukungan `prefers-reduced-motion`, target sentuh minimal `44x44 px`, kontras warna terukur WCAG AA pada mode Terang/Gelap (*zero-FOUC* via `/theme-init.js`), serta kamus bilingual tipe-aman (`ID`/`EN`).

---

## Cakupan Fitur

### Storefront Publik & Pelanggan
- **Landing & Beranda Editorial:** Pengantar koleksi interaktif dengan opsi jeda animasi, pencarian instan, filter kategori, galeri pilihan kurasi, dan pembaruan terbaru.
- **Katalog & Detail Produk:** Pencarian ter-debounce yang disinkronkan ke URL query, filter status ketersediaan (`Tersedia`, `Dipesan`, `Terjual`), pengurutan harga/terbaru, galeri multi-foto dengan gestur geser (*swipe*) dan lightbox zoom 2x, serta panduan skala kondisi transparan (`Seperti Baru`, `Bagus`, `Layak Pakai`).
- **Pemesanan via WhatsApp:** Generator pesan bilingual otomatis yang menyertakan nama item, harga Rupiah, status ketersediaan (pesan langsung, daftar tunggu bila *Dipesan*, atau tanya produk serupa bila *Terjual*), dan tautan kanonis produk setelah pelanggan masuk akun.
- **Akun Pelanggan & PWA:** Registrasi, login, pemulihan kata sandi, pembaruan profil dengan verifikasi ganda, generator avatar, deteksi kondisi offline beserta indikator data cache, dan prompt instalasi PWA di perangkat mobile/desktop.

### Panel Administrasi (`/admin`)
- **Keamanan Sesi:** Login khusus admin dengan dukungan step-up TOTP 2FA 6 digit, pendaftaran QR Authenticator mandiri di menu Pengaturan, dan penolakan akses eksplisit bagi akun non-admin.
- **Manajemen Produk & Foto:** Statistik inventori via RPC tunggal, pemisahan status publikasi (`draft`, `published`, `archived`) dari status stok (`available`, `reserved`, `sold`), pengubahan status cepat dari tabel, proteksi perubahan form yang belum disimpan (`useBlocker`), serta pengelola multi-foto (unggah WebP, atur urutan, pilih cover, alt text).
- **Kategori & Pengaturan Toko:** CRUD kategori dengan proteksi relasi (`ON DELETE RESTRICT` dan opsi nonaktifkan kategori lama) serta pengaturan profil toko, kanal sosial, lokasi pengiriman umum, dan nomor WhatsApp bisnis.

---

## Tech Stack & Struktur Proyek

- **Frontend:** React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, React Router v7, TanStack Query v5, React Hook Form + Zod
- **Backend & Database:** Supabase (PostgreSQL 15, Row Level Security, GoTrue Auth + TOTP MFA, Supabase Storage)
- **Edge & Deployment:** Vercel (SPA Routing, Security Headers, Serverless OpenGraph Function), Vite PWA (Workbox)
- **Testing & CI:** Vitest, Testing Library, pgTAP (`supabase test db`), ESLint 9, GitHub Actions

```text
api/                        -> Fungsi Vercel (/api/og-product) + unit test OpenGraph
docs/                       -> Dokumentasi arsitektur, design system, dan catatan audit per tahap
public/                     -> Aset statis, ikon PWA, dan skrip zero-FOUC (theme-init.js)
src/
  app/                      -> Konfigurasi router (lazy routes), provider global, dan Suspense
  components/{layout,ui,products}/ -> Shell responsif, komponen UI aksesibel, kartu & galeri produk
  features/{auth,products}/ -> Konteks auth, guard admin AAL2, manajer foto & modal crop 4:5
  hooks/                    -> TanStack Query hooks, tema, bahasa (ID/EN), online status, metadata
  lib/                      -> Klien Supabase, validator Zod, formatter IDR/WIB, i18n, image optimizer
  pages/{public,admin}/     -> Halaman storefront, autentikasi pelanggan, dan panel admin
  services/                 -> Lapisan akses data Supabase & pemetaan error ramah pengguna
supabase/
  migrations/               -> 5 file migrasi skema, storage, profil pelanggan, audit log & MFA
  tests/                    -> 30 assertion pgTAP untuk pengujian RLS & isolasi hak akses
```

---

## Menjalankan Secara Lokal

1. **Instal dependensi** (disarankan Node.js 20 atau 22):
   ```bash
   npm install
   ```

2. **Konfigurasi environment variable**:
   Salin template [`.env.example`](./.env.example) menjadi `.env.local`, lalu isi URL dan Publishable/Anon Key dari project Supabase Anda:
   ```bash
   cp .env.example .env.local
   ```
   > **Catatan Keamanan:** Jangan pernah menaruh `SUPABASE_SECRET_KEY` atau `service_role` key pada variabel `VITE_*` atau kode frontend.

3. **Terapkan migrasi database & kebijakan RLS Supabase**:
   Melalui Supabase CLI (`supabase db reset` untuk lokal atau `supabase db push` untuk remote), atau jalankan berurutan di SQL Editor:
   - `supabase/migrations/202611250001_initial_schema.sql`
   - `supabase/migrations/202611250002_storage_policies.sql`
   - `supabase/migrations/202611260001_customer_profiles.sql`
   - `supabase/migrations/202611290001_security_package_2.sql`
   - `supabase/migrations/202611290002_security_package_3_admin_mfa.sql`
   - *(Opsional pengembangan)* `supabase/seed.sql` untuk kategori dan pengaturan awal.

4. **Daftarkan akun admin pertama**:
   - Buat akun melalui Supabase Dashboard (`Authentication -> Users`) atau halaman registrasi aplikasi.
   - Masukkan UUID pengguna tersebut ke tabel `private.admin_users` melalui SQL Editor (role `postgres`):
     ```sql
     INSERT INTO private.admin_users (user_id)
     VALUES ('<UUID-USER-ADMIN>');
     ```
   - Masuk ke `/admin/login`, lalu buka `/admin/settings` untuk mengaktifkan autentikasi dua faktor (TOTP 2FA).

5. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```

---

## Pengujian & Verifikasi Kualitas

Seluruh pemeriksaan di bawah dijalankan otomatis pada setiap *push* dan *pull request* ke `main` melalui [`.github/workflows/ci.yml`](./.github/workflows/ci.yml):

```bash
# Pemeriksaan tipe TypeScript
npm run typecheck

# Pemeriksaan statis ESLint
npm run lint

# Unit, komponen, keamanan & API tests (24 file tes / 80 assertion)
npm run test

# Build produksi termasuk manifest & Service Worker Workbox
npm run build

# Pengujian RLS & otorisasi database dengan pgTAP (30 assertion; memerlukan Docker)
supabase test db
```

---

## Deployment ke Vercel

1. Hubungkan repositori ke Vercel dengan preset framework **Vite**.
2. Atur variabel `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, dan `VITE_SITE_URL` (serta `VITE_TURNSTILE_SITE_KEY` bila mengaktifkan proteksi CAPTCHA) pada **Project Settings -> Environment Variables**.
3. Pastikan daftar **Redirect URLs** di Supabase Auth mencakup domain produksi Vercel untuk alur pemulihan kata sandi.
4. Konfigurasi header keamanan, caching Service Worker (`/sw.js`), rewrite crawler OpenGraph (`/products/:slug`), dan fallback rute SPA sudah tersedia di [`vercel.json`](./vercel.json).

---

## Dokumentasi Mendalam

Rincian spesifikasi per modul tersedia di indeks [`docs/README.md`](./docs/README.md), termasuk:
- [Sistem Desain & Standar Aksesibilitas](./docs/DESIGN_SYSTEM.md)
- [Database, Storage & Kebijakan RLS](./docs/database-and-security.md)
- [Rekap Hardening Keamanan Paket 1, 2 & 3](./docs/security-packages-1-to-3.md)
- [Tahap 1: Optimasi Bundle & UX Beranda](./docs/stage-1-homepage-performance-and-ux.md)
- [Tahap 2: Eliminasi Waterfall Data & Interaksi Galeri](./docs/stage-2-data-and-core-interactions.md)
- [Tahap 3: Optimasi Form Admin & Focus Trap](./docs/stage-3-form-polish-and-a11y.md)
