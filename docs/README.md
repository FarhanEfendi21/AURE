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
| [Database, Storage & Keamanan RLS](./database-and-security.md) | Migrasi SQL, skema tabel, trigger, index, kebijakan RLS Postgres & Storage, `error-mapper`, dan test suite |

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
