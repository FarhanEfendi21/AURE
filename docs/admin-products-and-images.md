# Dashboard Admin, Manajemen Produk & Pipeline Foto

Panel admin di-lazy-load melalui `React.lazy` + `AdminSuspense` (`src/app/router.tsx`) agar bundle storefront publik tetap ringan. Seluruh rute berada di bawah `ProtectedAdminRoute` dan `AdminLayout`.

## 1. Dashboard Ringkasan (`/admin` — `AdminDashboardPage.tsx`)

- **Statistik RPC:** Memanggil `get_admin_dashboard_stats()` (`useAdminDashboardStats`) yang menghitung agregasi langsung di PostgreSQL dan menolak pengguna non-admin (`ERRCODE 42501`):
  - Publikasi: `published_count`, `draft_count`, `archived_count`, `total_products`.
  - Ketersediaan (khusus produk `published`): `available_count`, `reserved_count`, `sold_count`.
  - Kategori aktif: `active_categories`.
- **Pintasan Cepat:** Tambah Produk (`/admin/products/new`), Kategori (`/admin/categories`), dan Pengaturan (`/admin/settings`).
- **Pembaruan Terbaru:** Menampilkan 5 produk terakhir diubah (`sort: 'updated_desc'`, `pageSize: 5`) dengan lencana status dan tombol *Edit*.

## 2. Daftar & Aksi Cepat Produk (`/admin/products` — `AdminProductsPage.tsx`)

- **Filter 2 Lapis Tersinkronisasi URL (`useSearchParams`):**
  - Seluruh state (`q`, `pub`, `status`, `category`, `sort`, `page`) disimpan di URL query string dan diteruskan sebagai `state={{ returnTo }}` ke halaman tambah/edit produk agar posisi filter & halaman terjaga saat kembali.
  - Lapis 1: Pencarian (`name`, `slug`, `brand`) dengan **debounce `300ms`**, `FilterDropdown` Kategori (termasuk kategori nonaktif), Ketersediaan, dan Urutan (`updated_desc`, `newest`, `price_asc`, `price_desc`, `name_asc`).
  - Lapis 2: Tab status publikasi (`Semua`, `Dipublikasikan`, `Draf`, `Diarsipkan`), jumlah hasil, dan tombol reset filter.
- **Tampilan Adaptif:** Tabel penuh di desktop (`md:`) dan kartu ringkas di mobile, dengan pagination `15` item per halaman.
- **Aksi Cepat (`useQuickUpdateProductStatus`):**
  - Ubah `availability_status` (`available` / `reserved` / `sold`) melalui dropdown + konfirmasi `ConfirmDialog`.
  - Arsipkan (`archived`) atau pulihkan (`published`) produk + konfirmasi `ConfirmDialog` (tidak ada hard-delete produk dari UI agar riwayat & tautan aman).
  - Toggle `is_featured` (ikon bintang) secara langsung.
  - Tautan buka halaman publik (`/products/:slug`) untuk produk berstatus `published`.
- Semua kontrol mutasi dinonaktifkan saat `!isOnline`.

## 3. Formulir Produk (`/admin/products/new` & `/admin/products/:id/edit` — `AdminProductFormPage.tsx`)

- **Pemisahan Status:** Status publikasi (`draft`, `published`, `archived`) dipisahkan dari status ketersediaan (`available`, `reserved`, `sold`). Trigger database `handle_product_published_at` mengisi `published_at` otomatis saat pertama kali berstatus `published`.
- **Auto-Slug:** Pada mode buat baru, `slug` dibentuk otomatis via `slugify(name)` sampai admin mengedit field `slug` secara manual (`manualSlugRef`).
- **Validasi (`productFormSchema`):**
  - Wajib: `name` (2–150), `slug` (pola `^[a-z0-9]+(?:-[a-z0-9]+)*$`, maks 180), `category_id` (UUID), `price` (bilangan bulat IDR `0–999.999.999`), `condition` (`like_new|good|fair`), `description` (10–5000).
  - Opsional: `brand`, `size`, `color`, `material`, `measurements`, `is_featured`.
- **Proteksi Edit Belum Disimpan & Performa Input:**
  - `useUnsavedChanges(isDirty || queuedImages.length > 0)` mencegah tutup tab (`beforeunload`) sekaligus memblokir perpindahan rute SPA (`useBlocker` + `UnsavedChangesDialog`) sampai admin mengonfirmasi, dengan `bypassNavigation()` otomatis setelah produk berhasil disimpan.
  - Form bebas dari langganan `watch()` di komponen root: auto-slug berjalan langsung di handler `onChange`, pratinjau harga Rupiah diisolasi pada komponen kecil `PriceFormattedReadout` (`useWatch`) lengkap dengan proteksi scroll-wheel (`onWheel` blur), dan metadata `ProductImageManager` dibaca *on-demand* via `getPreviewMeta()`.
  - `hydratedProductIdRef` memastikan form hanya di-`reset` sekali per ID produk sehingga refetch foto/background tidak menimpa perubahan teks admin yang belum disimpan.
- **Alur Simpan:**
  - *Mode Buat:* Dua tombol — **Publikasikan Produk** (`published`) atau **Simpan sebagai Draf** (`draft`). Record produk dibuat lebih dulu, lalu seluruh foto dalam antrean (`queuedImages`) diunggah berurutan. Jika ada foto gagal unggah, admin diarahkan ke halaman edit produk tersebut untuk mencoba ulang.
  - *Mode Edit:* Admin dapat mengubah `publication_status` secara bebas dan menyimpan perubahan; perubahan foto langsung tersimpan ke Storage & DB.

## 4. Manajemen Multi-Foto & Editor Penyesuaian

### `ProductImageManager.tsx` & `storage.service.ts`
- **Batasan:** Maksimal `8` foto per produk (`MAX_IMAGES_PER_PRODUCT`), ukuran file maks `5 MB`, format `image/jpeg`, `image/png`, `image/webp` (`validateImageFile`).
- **Mode Antrean vs Persisted:**
  - *Create mode:* Foto disimpan lokal sebagai `QueuedImageItem` dengan `URL.createObjectURL` (dibersihkan saat hapus/unmount), bisa atur `alt_text`, urutan, cover, dan *Adjust* sebelum produk dibuat.
  - *Edit mode:* Operasi langsung memanggil `storage.service.ts`:
    - `uploadProductImage`: optimasi gambar → upload ke `product-images/products/<productId>/<uuid>.<ext>` (`cacheControl: 31536000`) → insert baris `product_images`. Jika insert DB gagal, objek Storage langsung dihapus (rollback).
    - `replaceProductImageFile`: upload ke path baru (cache-busting bersih untuk CDN) → update `storage_path` di DB (rollback file baru jika gagal) → best-effort hapus file lama.
    - `deleteProductImage`: hapus baris DB dulu agar storefront tidak merujuk objek hilang → hapus file Storage (mengembalikan `orphanWarning` jika pembersihan gagal). Jika foto yang dihapus adalah cover, foto urutan pertama yang tersisa otomatis dipromosikan menjadi cover.
    - `setProductCoverImage`: menonaktifkan cover lama terlebih dahulu baru menyetel cover baru untuk menghormati partial unique index `idx_product_images_single_cover`.
    - `reorderProductImages`: memperbarui `sort_order` secara paralel.

### Optimasi Otomatis (`src/lib/image-optimizer.ts`)
- Mengubah ukuran sisi terpanjang maksimal `1600px` dan mengompresi ke WebP (`quality: 0.85`) melalui Canvas 2D.
- Melewati file WebP `<= 350 KB`, dan kembali ke file asli bila hasil kompresi lebih besar atau Canvas tidak tersedia.

### Editor Penyesuaian Foto (`ProductImageAdjustModal.tsx` & `image-adjuster.ts`)
- Kanvas interaktif rasio `4:5` (drag untuk pan, wheel/slider untuk zoom `40%–300%`, *Fit Frame*, rotasi `90°`, brightness & contrast `80%–120%`, panduan *rule-of-thirds* saat drag).
- **Live Storefront Preview:** Menampilkan dua preview kanvas real-time sekaligus — kartu *New Arrivals · Homepage* (rasio `0.78` seperti `CircularGallery`) dan *Collections · Storefront* (cermin `ProductCard` lengkap dengan nama, harga, badge kondisi/ketersediaan dari input form saat ini).
- **Ekspor:** Merender file WebP `960 × 1200` (quality `0.88`) di atas latar studio seragam `#F3F1EC` (`PRODUCT_PHOTO_STAGE_BG`) sehingga tidak muncul artefak tepi alpha saat foto diperkecil (*zoomed-out*).

## File Utama & Pengujian

- Halaman: `src/pages/admin/{AdminDashboardPage,AdminProductsPage,AdminProductFormPage}.tsx`
- Fitur Foto: `src/features/products/{ProductImageManager,ProductImageAdjustModal}.tsx`
- Utilitas & Service: `src/services/{products,storage}.service.ts`, `src/lib/{image-optimizer,image-adjuster}.ts`
- Tes: `src/lib/__tests__/{image-adjuster,validators}.test.ts`, `src/pages/admin/__tests__/AdminProductsPage.test.tsx`, `src/components/ui/__tests__/DialogAndErrorBoundary.test.tsx`
