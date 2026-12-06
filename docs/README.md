# Dokumentasi Fitur — AURE

Dokumentasi teknis per fitur untuk **AURE — CURATED PRELOVED GOODS** (PWA katalog preloved single-vendor berbasis React 19, Vite 6, TypeScript, Tailwind CSS v4, TanStack Query v5, dan Supabase).

## Daftar Dokumen

| Dokumen | Cakupan Fitur |
| :--- | :--- |
| [Storefront, Beranda & Katalog](./storefront-catalog.md) | Beranda editorial + `CircularGallery` WebGL2, pencarian & filter katalog, halaman kategori, detail produk, Tentang, dan Kontak |
| [Pemesanan via WhatsApp](./whatsapp-inquiry.md) | Normalisasi nomor WA, generator pesan otomatis bilingual per status barang, dan gate autentikasi |
| [Autentikasi, Profil & Otorisasi](./authentication-and-profiles.md) | Registrasi/login pelanggan, profil akun, reset sandi, dan isolasi admin via `private.admin_users` |
| [Admin Produk & Pipeline Foto](./admin-products-and-images.md) | Dashboard statistik RPC, manajemen daftar & form produk, multi-upload foto, optimasi WebP, dan editor crop/adjust 4:5 |
| [Admin Kategori & Pengaturan Toko](./admin-categories-and-settings.md) | CRUD kategori (`ON DELETE RESTRICT`), konfigurasi singleton `store_settings`, dan auto-discovery `BrandLogo` |
| [PWA, Offline, Tema & Bilingual](./pwa-offline-and-ux.md) | Service Worker Workbox, deteksi offline, prompt update, Light/Dark mode zero-FOUC, dan i18n `ID`/`EN` |
| [Splash Screen & Identitas Brand](./splash-screen-and-branding.md) | Layar pembuka aplikasi `SplashScreen`, filosofi logo tipografi serif `BrandLogo`, `favicon.svg`, serta generator ikon PWA mobile |
| [Database, Storage & Keamanan RLS](./database-and-security.md) | Migrasi SQL, skema tabel, trigger, index, kebijakan RLS Postgres & Storage, `error-mapper`, dan test suite |
| [Tahap 1 — Performa & UX Beranda](./stage-1-homepage-performance-and-ux.md) | Optimasi code-splitting (`index.js` -73.5%), lazy route, perbaikan scroll & fallback WebGL2 `CircularGallery`, serta penyelarasan skeleton |
| [Tahap 2 — Data & Interaksi Inti](./stage-2-data-and-core-interactions.md) | Eliminasi waterfall PostgREST `categorySlug`, `placeholderData` instan detail/kategori, swipe + lightbox zoom 2x `ProductGallery`, serta debounce & URL sync `AdminProductsPage` |
| [Tahap 3 — Polish Form & Aksesibilitas](./stage-3-form-polish-and-a11y.md) | Eliminasi re-render `watch()` form admin, live readout Rupiah & wheel guard, SPA `useBlocker` unsaved changes, focus trap `ModalDialog`, dark mode `ErrorBoundary`, serta i18n `ID`/`EN` penuh di Admin |
| [Rekap Keamanan — Paket 1, 2 & 3](./security-packages-1-to-3.md) | Hardening CSP/HSTS tanpa `'unsafe-inline'`, pembersihan EXIF, proteksi kolom WA & `private.audit_logs`, Cloudflare Turnstile CAPTCHA, anti-enumerasi, serta Admin TOTP 2FA (`aal2`) |

## Dokumen Referensi & Spesifikasi

- [Design System](./DESIGN_SYSTEM.md) — token warna Light/Dark, tipografi (`Lora` + `Plus Jakarta Sans`), radius, komponen UI, dan standar a11y.
- [PRD PWA Toko Preloved](./PRD_PWA_Toko_Preloved_React_Vite_Supabase.md) — spesifikasi kebutuhan awal produk.
- [README Root](../README.md) — panduan setup lokal, migrasi awal, dan deployment Vercel.

## Arsitektur Singkat

```text
src/pages/{public,admin}     → Halaman storefront, auth, dan panel admin (lazy-loaded)
src/components/{layout,ui,products} → Shell navigasi, komponen UI reusable, kartu & galeri produk
src/features/{auth,products} → Konteks auth, route guard admin, manajer & modal penyesuaian foto
src/hooks/                   → TanStack Query hooks (useStoreData), tema, bahasa, status online, meta dokumen
src/services/                → Akses Supabase (auth, products, categories, storage, store_settings) + error-mapper
src/lib/                     → Klien Supabase, queryClient, validator Zod, formatter, i18n, optimizer & adjuster gambar
supabase/                    → Migrasi SQL, seed dev, konfigurasi lokal, dan tes RLS pgTAP
```

## Alur Data Utama

1. UI memanggil hook di `src/hooks/useStoreData.ts` atau aksi dari `AuthContext`.
2. Hook memanggil fungsi di `src/services/*.service.ts` dengan proteksi `navigator.onLine` untuk setiap mutasi.
3. Error Postgres/Supabase/jaringan diterjemahkan oleh `src/services/error-mapper.ts` ke pesan ramah pengguna.
4. Mutasi yang berhasil menginvalidasi `queryKeys` terkait di `src/lib/query-client.ts` agar storefront dan admin sinkron.
