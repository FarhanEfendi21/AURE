# Storefront, Beranda & Katalog Publik

Storefront publik menyediakan pengalaman belanja editorial untuk menelusuri barang preloved yang berstatus `publication_status = 'published'`, tanpa membutuhkan login untuk menjelajah katalog.

## Rute & Layout

Didefinisikan di `src/app/router.tsx` dan dibungkus `src/components/layout/PublicLayout.tsx`:

| Rute | Halaman | Keterangan |
| :--- | :--- | :--- |
| `/` | `HomePage` | Hero editorial, pencarian cepat, tab kategori, pilihan kurasi, dan carousel `CircularGallery` |
| `/products` | `CatalogPage` | Katalog penuh dengan pencarian, filter kategori & ketersediaan, urutkan, dan pagination |
| `/products/:slug` | `ProductDetailPage` | Galeri foto, detail kondisi & pengukuran, tombol bagikan, dan CTA WhatsApp |
| `/categories/:slug` | `CategoryPage` | Daftar produk terfilter untuk satu kategori aktif |
| `/about` | `AboutPage` | Skala kondisi barang (`like_new`, `good`, `fair`) dan panduan cara pesan |
| `/contact` | `ContactPage` | Kanal resmi toko (WhatsApp, Instagram, TikTok, email, lokasi) |
| `/offline` | `OfflinePage` | Halaman informasi saat koneksi terputus |
| `*` | `NotFoundPage` | Halaman fallback 404 |

### Navigasi Shell (`PublicLayout.tsx`)

- **Desktop (`lg:`):** Sidebar collapsible (`w-64` ↔ `w-[84px]`) dengan `BrandLogo`, kartu profil menuju `/account`, navigasi utama, blok *Explore*, serta bar ikon (Login/Daftar jika tamu, `LanguageSwitch`, toggle Dark/Light).
- **Mobile (`< lg`):** Sticky top bar (`BrandLogo`, bahasa, tema) + docked bottom navbar. Bottom navbar otomatis disembunyikan di `/products/:slug` (`useMatch('/products/:slug')`) agar tidak bertabrakan dengan sticky WhatsApp bar.
- **Fallback Konfigurasi:** Jika `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` belum diisi (`!isSupabaseConfigured`), tampil banner pratinjau lokal dan query mengembalikan data kosong / `DEFAULT_STORE_SETTINGS` tanpa crash.

## Fitur per Halaman

### 1. Beranda (`src/pages/public/HomePage.tsx`)

- **Hero & Pencarian:** Form pencarian submit menuju `/products?q=<encoded>`.
- **Tab Kategori Live:** Memfilter bagian *Koleksi terbaru* secara langsung menggunakan state lokal `selectedCategoryId` (tanpa pindah halaman).
- **Pilihan Kurasi (*Featured Picks*):** Ditampilkan hanya pada tab *Semua* jika ada produk `is_featured = true` (maksimal 4 item via `usePublicProducts`).
- **Koleksi Terbaru (`CircularGallery`):**
  - Mengambil maksimal 8 produk terbaru (`sort: 'newest'`).
  - Dirender menggunakan `src/components/ui/CircularGallery.tsx` berbasis **WebGL2** dengan shader rounded-box, bayangan halus, edge-fade, premultiplied alpha, auto-scroll (`0.35` saat produk > 1), dan zoom-open modal interaktif dengan tombol *Lihat detail*.
  - Jika jumlah produk 1–6 (kurang dari `MIN_GALLERY_SLOTS = 7`), sisa slot otomatis diisi kartu placeholder SVG `COMING SOON` bertanda `disabled: true` agar kurva carousel tetap seimbang.

### 2. Katalog Produk (`src/pages/public/CatalogPage.tsx`)

- **State Tersinkronisasi URL (`useSearchParams`):**
  - `q` — kata kunci pencarian (debounce `300ms`, mencari kolom `name` dan `brand` via `.or(name.ilike..., brand.ilike...)`, input disanitasi oleh `sanitizeSearchTerm` di `products.service.ts`).
  - `category` — slug kategori aktif.
  - `status` — `all | available | reserved | sold`.
  - `sort` — `newest` (default), `price_asc`, `price_desc`.
  - `page` — nomor halaman (`pageSize = 12`).
- **Kontrol UI:** Menggunakan `FilterDropdown` kustom aksesibel (`role="listbox"`, navigasi keyboard) untuk status & urutan, pill tab untuk kategori, tombol refresh manual (nonaktif saat offline), dan lencana *Data cache* saat offline dengan data tersimpan.
- **Visibilitas Produk Terjual:** Mengikuti pengaturan toko `store_settings.show_sold_products`. Jika `false`, produk `sold` disembunyikan pada tampilan default, tetapi tetap tampil jika pengguna eksplisit memilih filter `status=sold`.

### 3. Halaman Kategori (`src/pages/public/CategoryPage.tsx`)

- Memuat metadata kategori via `useCategoryBySlug(slug)` (hanya `is_active = true`). Jika nonaktif atau tidak ditemukan, menampilkan `EmptyState`.
- Mendukung filter `status`, `sort`, dan `page` melalui URL query string.

### 4. Detail Produk (`src/pages/public/ProductDetailPage.tsx`)

- **Galeri Foto (`ProductGallery.tsx`):** Mengurutkan foto dengan cover selalu di indeks pertama (`is_cover` → `sort_order` → `created_at`), navigasi prev/next, indikator `x / n`, thumbnail grid, dan fallback ikon `ImageOff` bila gambar gagal dimuat.
- **Informasi Produk:** Breadcrumb, `AvailabilityBadge`, `ConditionBadge`, kotak penjelasan skala kondisi, pemberitahuan khusus untuk status `reserved` (daftar tunggu) dan `sold` (tanya barang serupa), deskripsi, pengukuran (`measurements`), dan tabel spesifikasi.
- **Berbagi Tautan:** Memakai `navigator.share` bila tersedia (mengabaikan `AbortError`), dengan fallback `navigator.clipboard.writeText` + toast konfirmasi.
- **SEO & Metadata:** Setiap halaman memanggil `useDocumentMeta` untuk memperbarui `<title>`, `description`, `og:title`, `og:description`, dan `<link rel="canonical">`.

### 5. Kartu Produk (`src/components/products/ProductCard.tsx`)

- Frame foto seragam rasio `4:5` di atas latar `#F3F1EC`.
- Badge ketersediaan di kiri atas, tag *Pilihan* (`is_featured && !isSold`) di kanan atas.
- Produk berstatus `sold` diberi efek visual `opacity-65 grayscale-[20%]`.
- Harga diformat Rupiah (`formatRupiah`) dengan `tabular-nums`.

## File Utama & Pengujian

- Halaman: `src/pages/public/{HomePage,CatalogPage,CategoryPage,ProductDetailPage,AboutPage,ContactPage,OfflinePage,NotFoundPage}.tsx`
- Komponen: `src/components/products/{ProductCard,ProductGallery}.tsx`, `src/components/ui/{CircularGallery,FilterDropdown,Pagination,Badge,Skeleton,EmptyState}.tsx`
- Service & Hook: `src/services/products.service.ts`, `src/services/categories.service.ts`, `src/hooks/useStoreData.ts`
- Tes: `src/components/products/__tests__/ProductCard.test.tsx`, `src/components/ui/__tests__/CircularGallery.test.tsx`, `src/components/ui/__tests__/FilterDropdown.test.tsx`, `src/pages/public/__tests__/ProductDetailPage.test.tsx`

## Catatan Teknis & Batasan

- Di `CategoryPage.tsx`, `usePublicProducts({ categoryId: category?.id, ... })` belum memakai opsi `enabled: Boolean(category?.id)` sehingga sempat memicu fetch tanpa filter kategori saat `category` masih loading.
- `CategoryPage.tsx` masih memakai elemen `<Select>` standar untuk filter status & urutan, sedangkan `CatalogPage.tsx` dan `AdminProductsPage.tsx` sudah memakai `FilterDropdown`.
