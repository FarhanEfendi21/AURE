# Manajemen Kategori, Pengaturan Toko & Branding

Fitur administratif untuk mengelola struktur taksonomi katalog, identitas toko publik, kanal kontak, dan visibilitas barang terjual.

## 1. Manajemen Kategori (`/admin/categories` — `AdminCategoriesPage.tsx`)

### Fungsionalitas
- **Daftar Kategori:** Menampilkan semua kategori (aktif maupun nonaktif) berurutan berdasarkan `sort_order ASC, name ASC`, lengkap dengan lencana urutan `#n`, `/slug`, status `Aktif`/`Nonaktif`, dan deskripsi singkat.
- **Tambah & Edit Modal (`ModalDialog`):**
  - Validasi Zod `categoryFormSchema`: `name` (2–80), `slug` (regex slug, maks 100, unik), `description` (opsional, maks 500), `sort_order` (integer `0–9999`, default `categories.length + 1` saat tambah), `is_active` (boolean).
  - Auto-generate `slug` dari `name` pada mode tambah selama field slug belum diedit manual (`manualSlugRef`).
- **Toggle Aktif/Nonaktif (`useToggleCategoryActive`):** Menyembunyikan kategori dari filter dan navigasi storefront tanpa memutus relasi produk lama.
- **Hapus Permanen (`useDeleteCategory` + `ConfirmDialog`):**
  - Relasi `products.category_id → categories.id` menggunakan `ON DELETE RESTRICT`.
  - Jika kategori masih dipakai produk, Postgres mengembalikan error `23503` yang dipetakan `error-mapper.ts` menjadi pesan saran untuk menonaktifkan kategori saja.
- **Sinkronisasi Cache:** Setiap mutasi kategori menginvalidasi `['categories']` dan `queryKeys.adminDashboardStats` (serta `['products']` saat update).

## 2. Pengaturan Toko (`/admin/settings` — `AdminSettingsPage.tsx`)

### Model Singleton
- Tabel `public.store_settings` dibatasi tepat satu baris melalui kolom `singleton_key boolean DEFAULT true UNIQUE CHECK (singleton_key = true)` dan tidak memiliki policy `DELETE`.
- `saveStoreSettings()` melakukan `UPDATE` jika `existingId` tersedia (selain `'default'`), atau `UPSERT` pada `onConflict: 'singleton_key'` saat inisialisasi pertama.
- Jika belum ada baris di database atau Supabase belum dikonfigurasi, `fetchStoreSettings()` mengembalikan `DEFAULT_STORE_SETTINGS` (`store_name: 'AURE'`, `short_description: 'CURATED PRELOVED GOODS'`, `show_sold_products: true`).

### Field Konfigurasi (`storeSettingsSchema`)
| Field | Aturan Validasi | Dampak di Storefront |
| :--- | :--- | :--- |
| `store_name` | Wajib, 2–80 karakter | Wordmark `BrandLogo`, footer, judul dokumen, pesan WA umum |
| `short_description` | Maks 400 karakter | Meta description & OG tag |
| `whatsapp_number` | Wajib, normalisasi `0→62`, 8–15 digit | Tautan `wa.me` di Detail Produk & Kontak (disertai panel pratinjau + tombol *Uji Tautan wa.me* langsung di form) |
| `instagram_url` | Opsional, `http(s)://` | Tautan di footer & halaman Kontak |
| `tiktok_url` | Opsional, `http(s)://` | Tautan di footer & halaman Kontak |
| `contact_email` | Opsional, format email | Tautan `mailto:` di halaman Kontak |
| `location_label` | Opsional, maks 120 karakter | Informasi wilayah pengiriman di halaman Kontak |
| `show_sold_products` | Boolean | Menampilkan/menyembunyikan produk `sold` pada Beranda, Katalog default, dan Kategori |

- Form memakai `hydratedRef` (hidrasi sekali agar refetch tidak menghapus input) dan `useUnsavedChanges(isDirty)`.

## 3. Sistem Logo Otomatis (`src/components/ui/BrandLogo.tsx`)

- Memindai folder `src/assets/logo/` saat build melalui `import.meta.glob` tanpa memicu 404 saat folder kosong:
  - Mode terang: `logo.{svg,png,webp,jpg,jpeg}`
  - Mode gelap (opsional): `logo-dark.{svg,png,webp,jpg,jpeg}` (fallback ke `logo.*`)
- Jika tidak ada aset gambar, merender wordmark vektor SVG serif `AURE` (`viewBox="0 0 206 48"`) untuk `store_name` bawaan `AURE`, atau fallback wordmark teks serif (`Lora`) bertuliskan `store_name` bila dikustomisasi, dengan atribut `translate="no"`.
- Ukuran: `xs` (sidebar collapsed), `sm` (mobile topbar & footer), `md` (sidebar expanded & auth shell), `lg` (`SplashScreen`).

## File Utama

- Halaman: `src/pages/admin/AdminCategoriesPage.tsx`, `src/pages/admin/AdminSettingsPage.tsx`
- Service: `src/services/categories.service.ts`, `src/services/store-settings.service.ts`
- Komponen & Aset: `src/components/ui/BrandLogo.tsx`, `src/assets/logo/README.md`
- Hook & Validasi: `src/hooks/useStoreData.ts`, `src/lib/validators/schemas.ts`
