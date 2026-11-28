# Tahap 1 — Optimasi Performa Bundle & Perbaikan UX Beranda

Dokumen ini mencatat perubahan teknis, metrik sebelum/sesudah, dan verifikasi pengujian pada **Tahap 1 Audit Performa & UI/UX AURE**.

## Ringkasan Masalah yang Diselesaikan

1. **Bundle Utama Bengkak (`index.js` > 500 kB):** Konfigurasi objek `manualChunks` sebelumnya tidak menangkap subpath `react-dom/client`, `scheduler`, dan paket inti `react-router` v7, serta seluruh 12 halaman publik/auth, `zod`, `react-hook-form`, dan engine WebGL2 `CircularGallery` digabung ke entry utama.
2. **Wheel Hijacking di Beranda:** Handler `onWheel` pada `CircularGallery` mencegat event scroll vertikal (`deltaY`) dengan `event.preventDefault()`, membuat halaman Beranda tersangkut saat pengguna desktop menggulir ke bawah menuju footer.
3. **Risiko Layar Kosong WebGL2 & Konteks Dihancurkan Berulang:**
   - Gagal inisialisasi `webgl2` atau `webglcontextlost` pada browser hemat daya / in-app webview sebelumnya menghasilkan kotak kosong `440–560px`.
   - Atribut `key={selectedCategoryId || 'all'}` di `HomePage` menghancurkan dan mengompilasi ulang shader/tekstur WebGL setiap kali pengguna berpindah tab kategori.
4. **Auto-Scroll 60fps Tanpa Kontrol Jeda:** Carousel berjalan tanpa tombol jeda aksesibel (WCAG 2.2.2) dan tetap aktif walaupun jendela browser kehilangan fokus.
5. **Layout Shift (CLS) & Skeleton Mati di Beranda:** Saat memuat koleksi terbaru, `HomePage` merender `ProductGridSkeleton` 8 kartu (tinggi ~1.450px di mobile) tanpa animasi pulse, lalu melompat menyusut menjadi `CircularGallery` (`440px` mobile / `560px` desktop).

---

## Perubahan Implementasi

### 1. Code-Splitting & Smart `manualChunks`
- **`vite.config.ts`:** Mengubah `manualChunks` menjadi fungsi berbasis path `node_modules` yang memisahkan:
  - `vendor` (`react`, `react-dom`, `scheduler`, `react-router`, `react-router-dom`) — stabil untuk long-term browser caching.
  - `query` (`@tanstack/react-query`)
  - `supabase` (`@supabase/*`)
  - `forms` (`zod`, `react-hook-form`, `@hookform/*`) — hanya diunduh saat pengguna membuka halaman Auth atau Admin.
- **`src/app/PageSuspense.tsx` & `src/app/router.tsx`:** Menjaga `PublicLayout` dan `HomePage` tetap eager untuk first-paint instan di `/`, sementara halaman sekunder (`CatalogPage`, `ProductDetailPage`, `CategoryPage`, `AboutPage`, `ContactPage`, `AccountPage`, `OfflinePage`, `NotFoundPage`, `LoginPage`, `RegisterPage`, `ResetPasswordPage`) di-lazy-load dengan `PageSuspense` bilingual.
- **`src/pages/public/HomePage.tsx`:** Memuat `CircularGallery` secara `React.lazy` di dalam `<Suspense fallback={<CircularGallerySkeleton />}>` agar hero, pencarian, dan tab kategori tampil instan serta pengunjung halaman `/products/:slug` tidak pernah mengunduh engine WebGL2.

### 2. Perbaikan UX, Aksesibilitas & Efisiensi GPU `CircularGallery`
- **`src/components/ui/CircularGallery.tsx` & `CircularGallery.css`:**
  - **Perbaikan Scroll:** `onWheel` kini hanya memanggil `event.preventDefault()` saat gestur horizontal dominan (`|deltaX| > |deltaY|`), `Shift + wheel`, atau saat kartu sedang dibuka penuh (`state.openTarget > 0`). Scroll vertikal halaman berjalan alami.
  - **Fallback WebGL2 & Context Lost:** Menangkap kegagalan `canvas.getContext('webgl2')`, kegagalan kompilasi shader (`link(gl)`), serta event `webglcontextlost`, lalu merender prop `fallback` (grid `ProductCard` responsif di `HomePage`).
  - **Reuse Konteks antar Kategori:** Menghapus `key={selectedCategoryId || 'all'}` di `HomePage.tsx`. Ketika daftar gambar `items` berubah, `CircularGallery` menutup kartu aktif dan mereset posisi scroll ke awal tanpa menghancurkan konteks WebGL2 maupun tekstur yang masih terpakai. Pergantian tema/bahasa dengan gambar yang sama tidak mereset posisi scroll.
  - **Kontrol Pause/Play & Hemat Baterai:** Menambahkan tombol bulat aksesibel (`aria-pressed`, label bilingual `home.pauseGallery` / `home.playGallery`) saat `autoScroll` aktif, menghentikan loop `requestAnimationFrame` ke `0 fps` saat dijeda atau saat jendela browser tidak fokus (`!document.hasFocus()`).
  - **Target Sentuh CTA:** Memperbesar tombol aksi kartu terbuka (`.circular-gallery-action`) menjadi tinggi `40px` dengan kontras border/latar lebih jelas.

### 3. Penyelarasan Skeleton & Animasi Pulse
- **`src/components/ui/Skeleton.tsx`:**
  - Menambahkan `CircularGallerySkeleton` dengan tinggi identik `h-[440px] sm:h-[520px] lg:h-[560px] w-full` untuk mencegah layout jump pada Beranda.
  - Menambahkan `animate-pulse`, palet permukaan hangat editorial (`#EFECE6` / `dark:#1C1C22`), serta `aria-label` bilingual melalui `useLanguage()`.

---

## Perbandingan Ukuran Bundle Produksi (`vite build`)

| Metrik / Chunk | Sebelum Tahap 1 | Sesudah Tahap 1 | Selisih |
| :--- | ---: | ---: | ---: |
| **`index.js` (Entry aplikasi)** | `549.65 kB` (`157.65 kB` gzip) | **`145.74 kB`** (`40.62 kB` gzip) | **-73.5%** (`-403.91 kB`) |
| **`vendor.js` (React + Router cacheable)** | `107.27 kB` (`36.08 kB` gzip) | `319.20 kB` (`101.62 kB` gzip) | Dipisah rapi dari `index.js` |
| **`forms.js` (`zod` + `react-hook-form`)** | Tergabung di `index.js` | `93.24 kB` (`26.25 kB` gzip, on-demand) | **0 kB** saat jelajah katalog |
| **`CircularGallery.js` + `.css`** | Tergabung di `index.js` | `26.79 kB` + `2.99 kB` (lazy di `/`) | **0 kB** di luar Beranda |
| **Total Initial Critical JS Storefront** | `929.34 kB` (`266.38 kB` gzip) | **`736.64 kB`** (`214.51 kB` gzip) | **-192.70 kB** (`-51.87 kB` gzip) |
| **Rollup Warning `> 500 kB`** | 1 warning | **0 warning** | Bersih |

---

## File yang Diubah / Ditambahkan

- `vite.config.ts`
- `src/app/PageSuspense.tsx` *(baru)*
- `src/app/router.tsx`
- `src/pages/public/HomePage.tsx`
- `src/components/ui/CircularGallery.tsx`
- `src/components/ui/CircularGallery.css`
- `src/components/ui/Skeleton.tsx`
- `src/lib/i18n/translations.ts`
- `src/components/ui/__tests__/CircularGallery.test.tsx`

## Verifikasi

- `npm run typecheck` — lulus tanpa error.
- `npm run lint` — lulus tanpa warning/error.
- `npm run test` — **13 file tes / 40 assertion lulus** (termasuk pengujian baru fallback WebGL2, toggle pause/resume `autoScroll`, dan `CircularGallerySkeleton`).
