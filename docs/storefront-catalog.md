# Storefront, Beranda & Katalog Publik

Storefront publik menyediakan pengalaman belanja editorial untuk menelusuri barang preloved yang berstatus `publication_status = 'published'`, tanpa membutuhkan login untuk menjelajah katalog.

## Rute & Layout

Didefinisikan di `src/app/router.tsx`: `/` menampilkan `LandingPage` editorial layar penuh secara eager (tanpa sidebar), sedangkan rute storefront dibungkus `src/components/layout/PublicLayout.tsx` dan di-lazy-load via `src/app/PageSuspense.tsx`:

| Rute | Halaman | Keterangan |
| :--- | :--- | :--- |
| `/` | `LandingPage` | Landing page editorial kinetik 4-babak (*hero morph*, 12 kartu produk kipas→roda, portal studio 3D, dan manifesto horizontal gelap) dengan CTA masuk ke `/home` |
| `/home` | `HomePage` | Beranda storefront: jam lokal realtime, hero editorial, pencarian cepat, tab kategori, pilihan kurasi, dan carousel `CircularGallery` |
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

- **Counter Waktu Lokal Realtime (`src/components/ui/RealtimeClock.tsx`):** Baris tipografi editorial minimalis (`Lora` regular tanpa border/dot dekoratif) di atas eyebrow badge `AURE · CURATED PRELOVED GOODS` yang menampilkan tanggal, jam `HH:mm:ss` (`tabular-nums`), dan zona waktu lokal pengunjung secara realtime per detik (terisolasi sebagai leaf component agar tidak memicu re-render `HomePage`, menyelaraskan detak ke batas detik, otomatis menjeda timer saat tab tersembunyi, dan beradaptasi dengan bahasa `ID`/`EN`).
- **Hero & Pencarian:** Form pencarian submit menuju `/products?q=<encoded>`.
- **Tab Kategori Live:** Memfilter bagian *Koleksi terbaru* secara langsung menggunakan state lokal `selectedCategoryId` (tanpa pindah halaman).
- **Pilihan Kurasi (*Featured Picks*):** Ditampilkan hanya pada tab *Semua* jika ada produk `is_featured = true` (maksimal 4 item via `usePublicProducts`).
- **Koleksi Terbaru (`CircularGallery`):**
  - Mengambil maksimal 8 produk terbaru (`sort: 'newest'`). Selama loading atau pemuatan chunk menampilkan `CircularGallerySkeleton` dengan tinggi identik (`440px` / `520px` / `560px`) agar bebas layout shift.
  - Dirender secara lazy melalui `src/components/ui/CircularGallery.tsx` berbasis **WebGL2** dengan shader rounded-box, bayangan halus, edge-fade, premultiplied alpha, auto-scroll (`0.35` saat produk > 1) lengkap dengan tombol Pause/Resume aksesibel, hanya menangkap wheel horizontal/`Shift+wheel`, mempertahankan konteks WebGL saat ganti tab kategori, dan otomatis jatuh ke fallback grid `ProductCard` jika WebGL2 tidak tersedia.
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

- Memuat metadata kategori via `useCategoryBySlug(slug)` (dengan `placeholderData` instan dari cache `categoriesPublic`) secara paralel dengan `usePublicProducts({ categorySlug: slug })` menggunakan single-query inner join PostgREST (`categories!inner`).
- Mendukung filter `status`, `sort`, dan `page` melalui URL query string tervalidasi menggunakan komponen `FilterDropdown`.

### 4. Detail Produk (`src/pages/public/ProductDetailPage.tsx`)

- **Transisi Instan (`placeholderData`):** `usePublicProductBySlug` menghidrasi data awal secara sinkron dari cache list `['products', 'public']` sehingga perpindahan dari Beranda/Koleksi/Kategori tampil tanpa skeleton flash sambil memvalidasi status terbaru di background.
- **Galeri Foto (`ProductGallery.tsx`):** Mengurutkan foto dengan cover selalu di indeks pertama (`is_cover` → `sort_order` → `created_at`), mendukung swipe sentuh horizontal, navigasi keyboard (`ArrowLeft`/`ArrowRight`), tombol prev/next, indikator `x / n`, thumbnail grid, serta modal Lightbox dengan fitur zoom `2x` + pan untuk memeriksa detail kondisi barang.
- **Informasi Produk:** Breadcrumb, `AvailabilityBadge`, `ConditionBadge`, kotak penjelasan skala kondisi, pemberitahuan khusus untuk status `reserved` (daftar tunggu) dan `sold` (tanya barang serupa), deskripsi, pengukuran (`measurements`), dan tabel spesifikasi.
- **Berbagi Tautan:** Memakai `navigator.share` bila tersedia (mengabaikan `AbortError`), dengan fallback `navigator.clipboard.writeText` + toast konfirmasi.
- **SEO & Metadata:** Setiap halaman memanggil `useDocumentMeta` untuk memperbarui `<title>`, `description`, `og:title`, `og:description`, `og:image`, `og:url`, `twitter:image`, dan `<link rel="canonical">`. Untuk crawler media sosial/chat (`WhatsApp`, `Telegram`, `Facebook`, dll.) yang tidak menjalankan JavaScript, `vercel.json` mengalihkan permintaan `/products/:slug` ke Vercel Function `/api/og-product` (`api/og-product.ts`) guna mengembalikan HTML OpenGraph dinamis lengkap dengan foto cover dan harga produk.

### 5. Kartu Produk (`src/components/products/ProductCard.tsx`)

- Frame foto seragam rasio `4:5` di atas latar `#F3F1EC`.
- Badge ketersediaan di kiri atas, tag *Pilihan* (`is_featured && !isSold`) di kanan atas.
- Produk berstatus `sold` diberi efek visual `opacity-65 grayscale-[20%]`.
- Harga diformat Rupiah (`formatRupiah`) dengan `tabular-nums`.

## File Utama & Pengujian

- Halaman: `src/pages/public/{HomePage,CatalogPage,CategoryPage,ProductDetailPage,AboutPage,ContactPage,OfflinePage,NotFoundPage}.tsx`
- Komponen: `src/components/products/{ProductCard,ProductGallery}.tsx`, `src/components/ui/{CircularGallery,FilterDropdown,Pagination,Badge,Skeleton,EmptyState}.tsx`
- Service & Hook: `src/services/products.service.ts`, `src/services/categories.service.ts`, `src/hooks/useStoreData.ts`
- Tes: `src/components/products/__tests__/{ProductCard,ProductGallery}.test.tsx`, `src/components/ui/__tests__/{CircularGallery,FilterDropdown}.test.tsx`, `src/hooks/__tests__/useStoreData.test.tsx`, `src/pages/public/__tests__/ProductDetailPage.test.tsx`
