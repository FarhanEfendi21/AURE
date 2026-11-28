# Tahap 2 — Optimasi Data Fetching, Interaksi Galeri & Sinkronisasi State Admin

Dokumen ini mencatat perubahan teknis, peningkatan performa data/UX, serta verifikasi pengujian pada **Tahap 2 Audit Performa & UI/UX AURE**.

## Ringkasan Masalah yang Diselesaikan

1. **Request Waterfall & Double-Fetch Kategori:**
   - Sebelumnya, `fetchPublicProducts({ categorySlug })` melakukan **2 round-trip berurutan** ke Supabase (query 1 mencari `categories.id` dari `slug`, menunggu selesai, lalu query 2 mengambil `products`).
   - Pada `CategoryPage` (`/categories/:slug`), `usePublicProducts` dijalankan dengan `categoryId: category?.id` sebelum `useCategoryBySlug` selesai, sehingga memicu fetch seluruh produk tanpa filter di render pertama lalu fetch ulang setelah kategori dimuat.
   - Filter status dan urutan di `CategoryPage` masih menggunakan `<Select>` standar tanpa validasi query param, belum selaras dengan `FilterDropdown` pada `CatalogPage`.
2. **Skeleton Flash pada Navigasi ke Detail Produk:** Klik kartu produk dari Beranda, Koleksi, atau Halaman Kategori sebelumnya menampilkan skeleton penuh sambil menunggu `fetchPublicProductBySlug`, padahal objek `ProductWithRelations` lengkap sudah tersedia di memori TanStack Query.
3. **Interaksi Galeri Detail Produk Terbatas di Mobile:** `ProductGallery` belum memiliki dukungan swipe horizontal sentuh maupun fitur lightbox/perbesar foto untuk memeriksa serat bahan, label ukuran, atau detail minus barang preloved.
4. **Query Tanpa Debounce & Hilangnya Posisi Filter di Admin:**
   - Input pencarian di `AdminProductsPage` memicu request Supabase baru di setiap ketukan karakter.
   - Seluruh filter dan nomor halaman disimpan di `useState` lokal sehingga ter-reset ke halaman 1 setiap kali admin membuka halaman *Edit Produk* lalu kembali ke daftar produk.

---

## Perubahan Implementasi

### 1. Eliminasi Waterfall PostgREST & `placeholderData` Instan
- **`src/services/products.service.ts`:**
  - Menambahkan proyeksi `PRODUCT_SELECT_INNER_CATEGORY` (`category:categories!inner (...)`) ketika `categorySlug` diberikan tanpa `categoryId`.
  - Filter `.eq('category.slug', filters.categorySlug).eq('category.is_active', true)` dieksekusi dalam **1 query tunggal** beserta `{ count: 'exact' }`, menghapus round-trip pembuka ke tabel `categories`.
- **`src/hooks/useStoreData.ts`:**
  - `usePublicProductBySlug(slug)`: Menambahkan `placeholderData` yang memindai cache aktif ber-prefix `['products', 'public']`. Transisi dari kartu katalog ke `ProductDetailPage` kini tampil **instan (0ms tanpa skeleton)** sembari tetap melakukan revalidasi status ketersediaan terbaru di latar belakang.
  - `useCategoryBySlug(slug)`: Menambahkan `placeholderData` dari cache `queryKeys.categoriesPublic` agar judul & deskripsi halaman kategori langsung tampil saat berpindah dari Beranda/Koleksi.
- **`src/pages/public/CategoryPage.tsx`:**
  - Mengirim `categorySlug: slug` secara konsisten sehingga `useCategoryBySlug` dan `usePublicProducts` berjalan **100% paralel** pada cold-load tanpa memicu double-fetch.
  - Menambahkan validasi whitelist query param (`VALID_AVAIL`, `VALID_SORT`) serta mengganti `<Select>` standar menjadi `FilterDropdown` aksesibel yang seragam dengan `CatalogPage`.

### 2. Touch-Swipe, Navigasi Keyboard & Lightbox Zoom 2x (`ProductGallery`)
- **`src/components/products/ProductGallery.tsx` & `src/lib/i18n/translations.ts`:**
  - **Touch/Pointer Swipe:** Mendukung swipe kiri/kanan (`SWIPE_THRESHOLD_PX = 40`, rasio horizontal `> 1.2x` vertikal dengan `touch-pan-y` agar scroll vertikal halaman di HP tidak terganggu).
  - **Lightbox Modal & Zoom 2x:** Tap pada foto utama atau klik tombol ikon `Maximize2` (*Perbesar foto produk*) membuka `ModalDialog` beresolusi penuh dengan toggle **Perbesar 2x / Ukuran normal** (`aria-pressed`), native touch/trackpad panning (`overflow-auto`), serta tombol navigasi foto Sebelumnya/Berikutnya.
  - **Dukungan Keyboard:** Tombol `ArrowLeft` / `ArrowRight` berpindah foto baik saat fokus di panggung galeri maupun saat Lightbox terbuka; `Escape` menutup Lightbox dan mengembalikan fokus.

### 3. Debounce 300ms, Sinkronisasi URL & Kontinuitas Navigasi Admin
- **`src/pages/admin/AdminProductsPage.tsx`:**
  - Menyinkronkan seluruh parameter filter dan halaman ke query string URL (`q`, `pub`, `status`, `category`, `sort`, `page`) melalui `useSearchParams` (`replace: true`) dengan validasi nilai aman.
  - Menambahkan state input lokal `searchInput` + debounce `300ms` sebelum memperbarui parameter `q`, memangkas jumlah query Supabase saat admin mengetik kata kunci.
  - Meneruskan `state={{ returnTo }}` pada seluruh tautan *Tambah Produk* dan *Edit* (baik tabel desktop maupun kartu mobile).
- **`src/pages/admin/AdminProductFormPage.tsx`:**
  - Membaca `location.state.returnTo` yang disanitasi menggunakan `getSafeRedirectPath(..., '/admin/products')` untuk tautan *Kembali ke Daftar Produk*, tombol *Batal*, dan redirect setelah tambah produk baru, sehingga admin selalu kembali ke halaman dan kombinasi filter terakhirnya.

---

## File yang Diubah / Ditambahkan

- `src/services/products.service.ts`
- `src/hooks/useStoreData.ts`
- `src/pages/public/CategoryPage.tsx`
- `src/components/products/ProductGallery.tsx`
- `src/pages/admin/AdminProductsPage.tsx`
- `src/pages/admin/AdminProductFormPage.tsx`
- `src/lib/i18n/translations.ts`
- `src/components/products/__tests__/ProductGallery.test.tsx` *(baru)*
- `src/hooks/__tests__/useStoreData.test.tsx` *(baru)*
- `src/pages/admin/__tests__/AdminProductsPage.test.tsx` *(baru)*

## Verifikasi

- `npm run typecheck` — lulus tanpa error.
- `npm run lint` — lulus tanpa warning/error.
- `npm run test` — **16 file tes / 44 assertion lulus** (mencakup pengujian swipe & lightbox zoom `ProductGallery`, hidrasi sinkron `placeholderData` di `useStoreData`, serta hidrasi URL & debounce 300ms di `AdminProductsPage`).
