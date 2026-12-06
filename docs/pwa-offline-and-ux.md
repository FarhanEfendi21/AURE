# PWA, Mode Offline, Tema (Light/Dark) & Bilingual (ID/EN)

Fitur lintas-halaman yang membentuk pengalaman aplikasi installable, tahan koneksi tidak stabil, konsisten di mode terang/gelap, dan mendukung dua bahasa.

## 1. Progressive Web App (PWA) & Caching

Dikonfigurasi di `vite.config.ts` menggunakan `vite-plugin-pwa`:

- **Manifest:** `name: 'AURE — CURATED PRELOVED GOODS'`, `short_name: 'AURE'`, `display: 'standalone'`, `orientation: 'portrait-primary'`, `lang: 'id'`, ikon `192`, `512`, `maskable 512`, dan `apple-touch-icon` (`180`).
- **Generator Ikon:** `scripts/generate-pwa-icons.mjs` merasterisasi PNG monogram `A` serif dengan supersampling 4x4 langsung via Node `zlib` tanpa dependensi eksternal.
- **Layar Pembuka Aplikasi:** `SplashScreen` (`src/components/ui/SplashScreen.tsx`) menampilkan wordmark serif `AURE`, garis *hairline* progres, dan deskriptor `CURATED PRELOVED GOODS` saat pembukaan aplikasi awal (detail lengkap di [Splash Screen & Identitas Brand](./splash-screen-and-branding.md)).
- **Mode Pengembangan:** `devOptions.enabled = false` agar HMR dan sesi auth tidak basi selama development.
- **Header Deploy:** `vercel.json` menyetel `Cache-Control: no-cache, no-store, must-revalidate` untuk `/sw.js` agar pembaruan Service Worker segera terdeteksi.

### Strategi Workbox Runtime Caching

| Resource | Pola URL | Handler | Batas Cache |
| :--- | :--- | :--- | :--- |
| App Shell | `**/*.{js,css,html,ico,png,svg,webp,woff2}` | Precache + `navigateFallback: '/index.html'` | Per versi build |
| Supabase Auth | `*.supabase.co/auth/v1/*` | `NetworkOnly` | Tidak pernah di-cache |
| REST Katalog (GET) | `*.supabase.co/rest/v1/(products\|categories\|product_images\|store_settings)*` | `NetworkFirst` (timeout 5 detik) | Maks 80 entri, 24 jam |
| Foto Produk Storage | `*.supabase.co/storage/v1/object/public/product-images/*` | `CacheFirst` | Maks 150 entri, 14 hari |
| Google Fonts CSS | `fonts.googleapis.com/*` | `StaleWhileRevalidate` | — |
| Google Fonts Files | `fonts.gstatic.com/*` | `CacheFirst` | Maks 20 entri, 1 tahun |

### Pembaruan Aplikasi (`src/components/ui/PwaUpdatePrompt.tsx`)
- Menggunakan `registerType: 'prompt'` (`immediate: true`, hanya aktif saat `import.meta.env.PROD`).
- Menampilkan banner melayang non-intrusif di atas bottom navbar mobile ketika versi baru tersedia, dengan pilihan *Nanti* atau *Muat Ulang* (`updateSW(true)`) agar pengguna sempat menyimpan formulir yang terbuka.

### Instalasi Mobile PWA (`src/hooks/usePwaInstall.ts` & `src/components/ui/PwaInstallPrompt.tsx`)
- **Tangkap Prompt Native:** Listener tingkat modul menangkap `beforeinstallprompt` & `appinstalled` sejak awal agar tidak terlewat di Android Chrome/Edge/Samsung Internet.
- **Tombol Header & Banner Non-Intrusif (`PublicLayout.tsx`):**
  - Tombol ringkas **Install** tersedia di top bar mobile (dan sidebar desktop saat browser mendukung native install).
  - Banner melayang muncul di atas bottom navbar saat `beforeinstallprompt` tersedia atau pada iOS Safari (otomatis disembunyikan di `/products/:slug` agar tidak menghalangi sticky WhatsApp CTA, dan menyimpan cooldown 7 hari di `localStorage['aure-pwa-install-dismissed']` bila ditutup).
- **Panduan iOS Safari & Fallback Browser:** Jika browser tidak mendukung `beforeinstallprompt` (seperti iOS Safari atau Firefox Android), menekan tombol **Install** membuka `ModalDialog` langkah singkat (*Share → Tambah ke Layar Utama* / menu browser).
- **Otomatis Sembunyi Saat Terpasang:** Seluruh tombol dan banner hilang otomatis ketika berjalan dalam mode `display-mode: standalone` atau `navigator.standalone`.

## 2. Mode Offline & Proteksi Mutasi

- **Deteksi Status:** `src/hooks/useOnlineStatus.ts` memantau event `online` & `offline` pada `window`.
- **Indikator UI:**
  - `OfflineBanner` (`src/components/ui/OfflineBanner.tsx`) tampil di atas konten dengan pesan berbeda untuk storefront (*data mungkin belum terbaru*) dan panel admin (`adminMode`, *perubahan data dinonaktifkan*).
  - `CatalogPage` menampilkan lencana *Data cache* saat offline dengan data tersimpan; `ProductDetailPage` menampilkan catatan offline; `/offline` (`OfflinePage.tsx`) menyediakan tombol muat ulang.
- **Proteksi Data & Query:**
  - Seluruh fungsi tulis/auth di `src/services/*.service.ts` memeriksa `navigator.onLine` sebelum memanggil Supabase.
  - `src/lib/query-client.ts` mematikan retry otomatis ketika offline atau saat error berupa `forbidden`/`permission`/`jwt`.

## 3. Tema Light & Dark Mode

- **Zero-FOUC Boot Script (`index.html`):** Skrip inline berjalan sebelum React mount untuk membaca `localStorage['aure-theme']` (fallback `prefers-color-scheme: dark`), menerapkan kelas `.dark` pada `<html>`, menyetel `color-scheme`, dan memperbarui `<meta name="theme-color">` (`#FFFFFF` / `#0B0B0D`).
- **Provider (`src/hooks/ThemeProvider.tsx`):** Menyediakan `theme`, `isDark`, `setTheme`, `toggleTheme`, serta menyinkronkan perubahan tema antar-tab lewat event `storage`.
- **Tailwind CSS v4 (`src/styles/index.css`):** Menggunakan `@custom-variant dark (&:where(.dark, .dark *));` dan media query global `prefers-reduced-motion: reduce`.
- **Toast Mengikuti Tema:** `ThemedToaster` di `src/app/providers.tsx` meneruskan `theme` aktif ke Sonner `<Toaster />`.

## 4. Internasionalisasi Bilingual (`ID` / `EN`)

- **Provider (`src/hooks/LanguageProvider.tsx`):** Menyimpan preferensi pada `localStorage['aure-lang']` (fallback mendeteksi `navigator.languages`, default `'id'`), memperbarui `document.documentElement.lang`, dan sinkron antar-tab.
- **Kamus Type-Safe (`src/lib/i18n/translations.ts`):** Mengekspor `idMessages`, `enMessages: Record<TranslationKey, string>`, dan helper `translate(locale, key, vars)` dengan interpolasi `{var}` sehingga TypeScript menjamin kedua bahasa selalu memiliki kunci yang sama.
- **Formatter Lokal (`src/lib/formatters.ts`):** Tanggal zona `Asia/Jakarta` (`WIB`), label kondisi/ketersediaan/publikasi, dan pesan WhatsApp otomatis mengikuti `locale` aktif.
- **Kontrol UI:** `LanguageSwitch` (`ID` / `EN`) tersedia konsisten di `PublicLayout`, `AdminLayout`, dan `AuthShell`.

## File Utama & Pengujian

- PWA & Offline: `vite.config.ts`, `vercel.json`, `scripts/generate-pwa-icons.mjs`, `src/components/ui/{PwaUpdatePrompt,OfflineBanner}.tsx`, `src/hooks/useOnlineStatus.ts`, `src/pages/public/OfflinePage.tsx`
- Tema & Bahasa: `index.html`, `src/styles/index.css`, `src/hooks/{ThemeProvider,theme-context,LanguageProvider,language-context}.ts(x)`, `src/lib/i18n/translations.ts`, `src/components/ui/LanguageSwitch.tsx`
- Tes: `src/hooks/__tests__/ThemeProvider.test.tsx`, `src/hooks/__tests__/LanguageProvider.test.tsx`

## Catatan Teknis

- Cakupan i18n (`ID` / `EN`) sudah diterapkan menyeluruh pada antarmuka storefront, auth, badge, `ErrorBoundary`, seluruh halaman & modal panel Admin, serta `ProductImageManager`. Pesan pemetaan error layanan/validasi Zod (`error-mapper.ts` & `schemas.ts`) tetap memakai bahasa Indonesia sebagai bahasa utama operasional toko.
