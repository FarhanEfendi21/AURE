# Tahap 3 — Polish Form Admin, Optimasi Re-render, Proteksi Navigasi & Aksesibilitas (a11y)

Dokumen ini mencatat perubahan teknis, peningkatan performa rendering form, aksesibilitas modal, dark mode, serta paritas bilingual penuh (`ID`/`EN`) pada **Tahap 3 Audit Performa & UI/UX AURE**.

## Ringkasan Masalah yang Diselesaikan

1. **Re-render Penuh Halaman di Setiap Ketukan (`AdminProductFormPage` & `AdminSettingsPage`):**
   - Sebelumnya, `AdminProductFormPage` memanggil 8 `watch(...)` di komponen root (565 baris) sehingga setiap ketukan huruf pada nama, harga, merek, atau ukuran me-rerender seluruh form beserta `ProductImageManager`.
   - `AdminCategoriesPage` dan `AdminSettingsPage` juga menggunakan `watch()` di level halaman untuk auto-slug dan pratinjau tautan WhatsApp.
2. **UX Input Harga & Bug Cover Saat Tambah Produk:**
   - Input `<Input type="number">` pada harga belum menampilkan pembacaan pemisah ribuan Rupiah (rawan salah ketik digit nol) dan nilai dapat berubah tak sengaja saat kursor melewati field sembari menggulir mouse wheel.
   - Saat menambah produk baru dengan beberapa foto dalam antrean (`queuedImages`), ekspresi `isCover: item.isCover || i === 0` sebelumnya mengirim dua baris `is_cover = true` apabila admin memilih foto selain indeks `0` sebagai cover.
3. **Proteksi Perubahan Belum Disimpan Belum Menangkap Navigasi SPA:**
   - `useUnsavedChanges` sebelumnya hanya memasang event browser `beforeunload` (refresh/tutup tab), sehingga klik menu sidebar React Router saat form kotor langsung membuang input tanpa konfirmasi.
4. **Celah Aksesibilitas Modal, Dark Mode `ErrorBoundary` & Paritas Bahasa Admin:**
   - `ModalDialog` belum memiliki *focus trap* (`Tab` / `Shift + Tab` masih bisa keluar ke elemen di belakang backdrop) dan memakai ID statis.
   - `ErrorBoundary` belum memiliki dukungan Dark Mode (`dark:*`) dan masih hardcoded Bahasa Indonesia.
   - Seluruh halaman dalam panel Admin (`AdminProductFormPage`, `AdminCategoriesPage`, `AdminSettingsPage`, `AdminDashboardPage`, `AdminProductsPage`, `ProductImageManager`, `AdminSuspense`) masih menyisakan label/tombol hardcoded Bahasa Indonesia saat bahasa diubah ke `EN`.

---

## Perubahan Implementasi

### 1. Eliminasi Root `watch()`, Readout Rupiah Terisolasi & Perbaikan Cover Create
- **`src/pages/admin/AdminProductFormPage.tsx` & `src/features/products/ProductImageManager.tsx`:**
  - Menghapus seluruh 8 panggilan `watch()` di root `AdminProductFormPage`.
  - Auto-slug kini dijalankan langsung di callback event `register('name', { onChange })` tanpa memicu re-render React (serta pola serupa diterapkan di `AdminCategoriesPage.tsx`).
  - Menambahkan prop `getPreviewMeta?: () => ProductCardPreviewMeta` pada `ProductImageManager` yang membaca `getValues()` *on-demand* hanya ketika admin memilih file atau membuka `ProductImageAdjustModal`.
  - Menambahkan sub-komponen kecil terisolasi `PriceFormattedReadout` (`useWatch({ control, name: 'price' })`) yang menampilkan format Rupiah (`= Rp 125.000`, `tabular-nums`) secara real-time tanpa me-rerender sisa halaman, ditambah `onWheel={(e) => e.currentTarget.blur()}` pada field angka (`prod-price` dan `cat-order`).
  - Memperbaiki penentuan cover foto antrean menjadi `const hasExplicitCover = queuedImages.some((q) => q.isCover)` lalu `isCover: hasExplicitCover ? item.isCover : i === 0` agar selalu tepat satu cover yang dikirim ke database.
- **`src/pages/admin/AdminSettingsPage.tsx`:**
  - Memindahkan pembacaan live nomor WhatsApp & nama toko ke sub-komponen terisolasi `WhatsAppLivePreview` berbasis `useWatch`.

### 2. Guard Navigasi SPA (`useBlocker` + `UnsavedChangesDialog`)
- **`src/hooks/useUnsavedChanges.ts` & `src/components/ui/Dialog.tsx`:**
  - Menggabungkan proteksi `beforeunload` browser dengan `useBlocker` dari React Router v7 ketika `isDirty` bernilai `true` dan `pathname` berubah.
  - Menyediakan helper `bypassNavigation()` agar redirect programatik sesudah berhasil menyimpan produk tidak terhadang dialog konfirmasi.
  - Menambahkan komponen `UnsavedChangesDialog` bilingual di `AdminProductFormPage` dan `AdminSettingsPage`.

### 3. Focus Trap WCAG pada `ModalDialog` & Dark Mode `ErrorBoundary`
- **`src/components/ui/Dialog.tsx`:**
  - Menambahkan *focus trap* keyboard penuh untuk `Tab` dan `Shift + Tab` di dalam panel dialog (mengabaikan elemen `disabled`, `[inert]`, dan `[aria-hidden="true"]`), menggunakan `useId()` unik untuk `aria-labelledby` / `aria-describedby`, serta label tombol tutup bilingual (`t('common.close')`).
- **`src/components/ui/ErrorBoundary.tsx`:**
  - Menambahkan dukungan penuh Dark Mode (`dark:bg-[#0B0B0D]`, `dark:bg-[#141418]`, `dark:text-[#F4F4F5]`), tipografi serif editorial, dan pembacaan bahasa aktif (`id`/`en`) menggunakan kunci `error.boundary*` dari `translations.ts`.

### 4. Paritas Bilingual (`ID` / `EN`) Penuh di Panel Admin
- **`src/lib/i18n/translations.ts`:** Menambahkan kunci terjemahan lengkap (`unsaved.*`, `admin.*`, `adminForm.*`, `imgMgr.*`, `adminCat.*`, `adminSet.*`) dengan validasi tipe ketat antara `idMessages` dan `enMessages`.
- Mengintegrasikan `useLanguage().t(...)` secara menyeluruh pada `AdminSuspense.tsx`, `AdminDashboardPage.tsx`, `AdminProductsPage.tsx`, `AdminProductFormPage.tsx`, `AdminCategoriesPage.tsx`, `AdminSettingsPage.tsx`, dan `ProductImageManager.tsx`.

---

## File yang Diubah / Ditambahkan

- `src/components/ui/Dialog.tsx`
- `src/components/ui/ErrorBoundary.tsx`
- `src/hooks/useUnsavedChanges.ts`
- `src/app/AdminSuspense.tsx`
- `src/features/products/ProductImageManager.tsx`
- `src/pages/admin/AdminDashboardPage.tsx`
- `src/pages/admin/AdminProductsPage.tsx`
- `src/pages/admin/AdminProductFormPage.tsx`
- `src/pages/admin/AdminCategoriesPage.tsx`
- `src/pages/admin/AdminSettingsPage.tsx`
- `src/lib/i18n/translations.ts`
- `src/test/setup.ts`
- `src/components/ui/__tests__/DialogAndErrorBoundary.test.tsx` *(baru)*

## Verifikasi

- `npm run typecheck` — lulus tanpa error.
- `npm run lint` — lulus tanpa warning/error.
- `npm run test` — **17 file tes / 48 assertion lulus** (mencakup pengujian focus trap `Tab`/`Shift+Tab` & `Escape` di `ModalDialog`, blokir navigasi SPA & `bypassNavigation` di `useUnsavedChanges`, mode gelap + English di `ErrorBoundary`, serta auto-slug, readout Rupiah, dan tampilan English di `AdminProductFormPage`).
