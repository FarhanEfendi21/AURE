# AURE — Design System

Dokumen ini menjadi panduan resmi sistem desain untuk **AURE — CURATED PRELOVED GOODS**, mencakup token visual, tipografi, warna Light/Dark mode, komponen UI, pola layout storefront & admin, motion, i18n, serta standar aksesibilitas yang diterapkan langsung di codebase.

---

## 1. Identitas Brand & Prinsip Desain

- **Nama Brand:** `AURE` (selalu menggunakan `translate="no"` agar tidak diterjemahkan otomatis oleh browser)
- **Slogan:** `CURATED PRELOVED GOODS`
- **Karakter Estetika:** *Minimalist Editorial Gallery* — bersih, hangat, tenang, berfokus pada foto produk dan kejelasan informasi kondisi barang preloved.

### Prinsip Utama
1. **Editorial Clarity:** Hierarki tegas antara judul serif (`Lora`) dan elemen antarmuka sans (`Plus Jakarta Sans`).
2. **Generous Whitespace:** Ruang bernapas lega (`max-w-xl`, `max-w-2xl`, `max-w-6xl`) tanpa elemen dekoratif berlebihan.
3. **Subtle Hairlines over Heavy Shadows:** Pemisahan blok mengutamakan garis border tipis (`1px`) dan perbedaan tonal halus dibanding shadow tebal.
4. **Neutral Canvas, Semantic Accents:** Warna latar netral hangat di mode terang (`#FAF9F7`) dan obsidian di mode gelap (`#0B0B0D`); warna aksen hanya dipakai untuk makna fungsional (status ketersediaan, WhatsApp CTA, peringatan, aksi destruktif).
5. **Dual-Mode & Bilingual Parity:** Setiap komponen dan halaman (Storefront, Auth, Admin) wajib mendukung **Light/Dark mode** serta **Bahasa Indonesia (`ID`) / English (`EN`)** secara konsisten.

### Sistem Logo (`src/components/ui/BrandLogo.tsx`) & Splash (`src/components/ui/SplashScreen.tsx`)
- Mendukung auto-discovery logo kustom di `src/assets/logo/`:
  - Mode terang: `logo.{svg,png,webp,jpg,jpeg}`
  - Mode gelap: `logo-dark.{svg,png,webp,jpg,jpeg}` (fallback ke `logo.*` jika tidak ada)
- Jika folder kosong dan `store_name` bernilai `AURE`, merender wordmark vektor SVG serif kustom (`viewBox="0 0 206 48"`, `currentColor` + `sr-only`). Jika `store_name` diubah ke nama lain, otomatis jatuh ke wordmark teks serif `Lora` (`font-display-serif font-medium`).
- Skala ukuran:
  - `xs`: SVG `h-[15px]` / teks `15px` (`tracking-[0.08em]`) / gambar `h-6 max-w-[60px]` — dipakai saat sidebar desktop diminimize (`w-[84px]`).
  - `sm`: SVG `h-5` / teks `20px` (`text-xl`) / gambar `h-7 max-w-[140px]` — dipakai di mobile header, navbar landing, & footer.
  - `md` (default): SVG `h-6` / teks `24px` (`text-2xl`) / gambar `h-8 max-w-[160px]` — dipakai di sidebar expanded & halaman auth.
  - `lg`: SVG `h-8 sm:h-9` / teks `text-3xl sm:text-4xl` / gambar `h-10 max-w-[200px]` — dipakai di `SplashScreen` pembuka aplikasi.
- Ikon PWA & favicon (`public/favicon.svg`, `public/icons/*.png`): monogram `A` serif minimalis dengan bingkai *hairline* (detail di [Splash Screen & Identitas Brand](./splash-screen-and-branding.md)).

---

## 2. Sistem Warna (Light & Dark Mode)

### Mekanisme Tema
- **Storage key:** `localStorage['aure-theme']` (`'light' | 'dark'`), fallback ke `prefers-color-scheme`.
- **Zero-FOUC Script:** Skrip inline di `index.html` memasang kelas `.dark` pada `<html>` dan menyelaraskan `color-scheme` + `<meta name="theme-color">` (`#FFFFFF` / `#0B0B0D`) sebelum React mount.
- **Tailwind CSS v4:** Menggunakan `@custom-variant dark (&:where(.dark, .dark *));` di `src/styles/index.css`.
- **Sinkronisasi lintas tab:** `ThemeProvider` (`src/hooks/ThemeProvider.tsx`) mendengarkan event `storage`.

### 2.1 Token Permukaan & Teks

| Peran Token | Light Mode | Dark Mode | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Canvas Utama** | `#FAF9F7` | `#0B0B0D` | Latar halaman storefront, admin, & profil |
| **Canvas Auth** | `#FFFFFF` | `#0B0B0D` | Latar halaman login, daftar, & reset sandi |
| **Surface Sidebar** | `#F7F7F8` | `#0F0F12` | Sidebar desktop & slide-over drawer (Storefront & Admin) |
| **Surface Card / Panel** | `#FFFFFF` | `#141418` | Card produk, tabel admin, card hairline, modal, input |
| **Surface Elevated / Popover** | `#FFFFFF` | `#16161B` | Dropdown menu, tombol ikon, nav item aktif (`#1A1A21` dark) |
| **Surface Subtle / Muted** | `#EFECE6` / `#FAF9F7` | `#16161B` / `#18181D` | Pill tab nonaktif, thead tabel, dropzone, kotak info |
| **Product Photo Stage** | `#F3F1EC` | `#F3F1EC` | Latar studio seragam untuk frame foto `4:5` di `ProductCard`, `ProductGallery`, `CircularGallery`, Adjust Preview, & thumbnail Admin agar foto transparan dan foto studio selalu konsisten |
| **Border Hairline Editorial** | `#EAE8E3` | `white/[0.08]` | Card editorial, pembatas baris (`divide-y`), header section |
| **Border Kontrol / Form** | `#E5E7EB` | `white/[0.10]` | Input, tombol sekunder, border sidebar (`#EAECEF`) |
| **Border Hover** | `#D4D1C9` / `#D1D5DB` | `white/20` | Hover state pada card, input, dan dropdown |
| **Border Focus / Active** | `#18181B` / `#111827` | `#F4F4F5` / `white/30` | Focus state input & filter aktif |
| **Teks Primer** | `#18181B` / `#111827` | `#F4F4F5` | Heading, nama produk, nilai harga, label utama |
| **Teks Sekunder** | `#6B6B73` / `#667085` | `#A1A1AA` | Deskripsi, metadata, nav nonaktif, helper text |
| **Teks Tersier / Placeholder** | `#9C9A94` / `#98A2B3` | `#71717A` | Placeholder input, nomor urutan, copyright footer |

### 2.2 Warna Aksi & Semantik

| Semantik | Light Mode | Dark Mode | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Primary CTA** | BG `#18181B` / `#111827`, Teks `#FFFFFF` | BG `#F4F4F5`, Teks `#0B0B0D` | Tombol aksi utama, toggle collapse sidebar |
| **WhatsApp CTA** | BG `#15803D`, Hover `#166534`, Teks `#FFFFFF` | Sama (`#15803D` / `#166534`) | CTA pesan via WhatsApp di detail produk & halaman kontak |
| **Tersedia / Sukses** | BG `emerald-50`, Border `emerald-200`, Teks `emerald-800`, Dot `emerald-500/600` | BG `emerald-950/70`, Border `emerald-800/60`, Teks `emerald-300`, Dot `emerald-400` | Badge *Tersedia*, *Dipublikasikan*, banner sukses, indikator online |
| **Dipesan / Peringatan / Offline** | BG `amber-50`, Border `amber-200`, Teks `amber-900`, Dot `amber-500` | BG `amber-950/50`, Border `amber-800/60`, Teks `amber-200/300`, Dot `amber-400` | Badge *Dipesan*, *OfflineBanner*, produk unggulan (`Star`) |
| **Terjual / Netral** | BG `#F3F4F6`, Border `#D1D5DB`, Teks `#374151`, Dot `#6B7280` | BG `#1E1E24`, Border `white/10`, Teks `#A1A1AA`, Dot `#71717A` | Badge *Terjual*, *Draf*, *Diarsipkan* |
| **Layak Pakai (Fair)** | BG `orange-50/70`, Border `orange-200`, Teks `orange-900` | BG `orange-950/60`, Border `orange-800/60`, Teks `orange-300` | Badge kondisi `fair` |
| **Destruktif / Error** | BG `red-50`, Border `red-200`, Teks `red-600/700` (solid `red-600`) | BG `red-950/40`, Border `red-900/60`, Teks `red-400` | Error validasi, hapus foto/kategori, keluar akun, arsip |

---

## 3. Tipografi

### Font Family (`index.html` & `src/styles/index.css`)
- **UI Sans (`--font-sans`):** `Plus Jakarta Sans` (`400, 500, 600, 700`) — navigasi, tombol, label, input, tabel, harga, metadata.
- **Editorial Serif (`--font-display`):** `Lora` (`ital,wght@0,400..700;1,400..700`) — wordmark brand, judul hero, judul halaman, dan heading bagian.

### Utility Classes Kustom
```css
.font-display-serif  { font-family: var(--font-display); }
.font-display-italic { font-family: var(--font-display); font-style: italic; font-synthesis-style: auto; }
.tabular-nums        { font-variant-numeric: tabular-nums; }
```
- **Aksen Italic Editorial:** Gunakan tag semantik `<em className="font-display-italic italic font-normal tracking-normal pr-[0.04em] ...">` pada kata penekanan di heading (`pieces` / `pilihan`, `picks` / `kurasi`) agar true italic Lora terbaca jelas tanpa terhimpit tracking negatif.
- **Angka Tabular:** Wajib memakai `.tabular-nums` pada harga (`Rp`), penghitung jumlah produk, nomor urutan (`01`–`03`), dan tanggal.
- **Heading Balance:** `h1, h2, h3 { text-wrap: balance; }` aktif secara global.

### Skala Tipografi

| Level | Font | Ukuran (Mobile → Desktop) | Weight | Leading / Tracking | Contoh Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero H1** | `Lora` | `36px` (`text-4xl`) → `54px` (`lg:text-[54px]`) | `400` | `1.14` / `-0.02em` | Judul utama beranda |
| **Page H1** | `Lora` | `30px` (`text-3xl`) → `36px` (`sm:text-4xl`) | `400` | `1.2` / `tight` | Collections, About, Contact, Account |
| **Admin H1 / Auth H1** | `Lora` | `24px` (`text-2xl`) → `30px` (`sm:text-3xl`) | `400` | `1.2` / `-0.01em` | Judul halaman Admin & AuthShell |
| **Section H2** | `Lora` | `24px` (`text-2xl`) → `28px` | `400` | `1.25` / `-0.01em` | *Pilihan kurasi*, *Koleksi terbaru* |
| **Card / Form H2** | `Plus Jakarta Sans` | `16px` (`text-base`) | `500` | `1.4` | Judul card, dialog, section form |
| **Body / Input** | `Plus Jakarta Sans` | `14px` (`text-sm`) | `400`–`500` | `1.5`–`1.625` | Deskripsi, link nav, field input |
| **Caption / Meta / Filter** | `Plus Jakarta Sans` | `12px`–`13px` (`text-xs` / `text-[13px]`) | `400`–`500` | `1.33` | Brand/size di card, dropdown, pagination |
| **Micro Eyebrow / Label** | `Plus Jakarta Sans` | `11px` (`text-[11px]`) | `500`–`600` | `uppercase` + `0.12em`–`0.22em` | Eyebrow brand, slogan `CURATED PRELOVED GOODS`, label `EXPLORE` |

---

## 4. Spasi, Container & Grid

### Lebar Container
- **Auth Card:** `max-w-[420px]` terpusat vertikal (`AuthShell`)
- **Konten Minimalis (Contact, Account):** `max-w-xl` (`576px`), padding `px-4 py-12 sm:px-6 sm:py-16`
- **Konten Editorial (About):** `max-w-2xl` (`672px`), padding `px-4 py-12 sm:px-6 sm:py-16`
- **Form Pengaturan Admin:** `max-w-3xl` (`768px`)
- **Hero Beranda:** `max-w-5xl` (teks hero `max-w-2xl`, search bar `max-w-md`)
- **Katalog & Panel Admin:** `max-w-6xl` (`1152px`), padding `px-4 sm:px-6 lg:px-8`

### Grid Produk & Admin
- **Grid Katalog Produk:** `grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4`
- **Detail Produk:** `grid gap-8 lg:grid-cols-12` (galeri 7 kolom, info & CTA 5 kolom)
- **Form Produk Admin:** `grid gap-6 lg:grid-cols-12` (konten utama 8 kolom, sidebar kategori & aksi 4 kolom)
- **Metrik Dashboard Admin:** `grid-cols-2 gap-3.5 sm:grid-cols-3`

### Breakpoints (Tailwind Default)
- Mobile `< 640px` | `sm` `≥ 640px` | `md` `≥ 768px` | `lg` `≥ 1024px` (transisi mobile topbar/drawer → desktop collapsible sidebar)

---

## 5. Border Radius, Garis & Elevasi

| Elemen | Radius | Border & Shadow |
| :--- | :--- | :--- |
| **Badge / Pill Eyebrow / Tag** | `6px` (`rounded-[6px]`) | Border `1px` semantik, tanpa shadow |
| **Tab Kategori / Tombol `sm` / Aksi Tabel** | `8px` (`rounded-[8px]`) | Tab aktif: border `#E7E5E0` + `shadow-[0_1px_3px_rgba(24,24,27,0.05)]` (light) / `shadow-none` (dark) |
| **Input / Button `md` / Icon Button / FilterDropdown** | `10px` (`rounded-[10px]`) | Border `1px` `#EAE8E3` atau `#E5E7EB` (`dark:border-white/[0.1]`) |
| **Nav Item Aktif / ProductCard / Popover Dropdown** | `12px` (`rounded-[12px]`) | Popover: `shadow-[0_12px_32px_rgba(24,24,27,0.09)]` (light) / `shadow-[0_16px_40px_rgba(0,0,0,0.5)]` (dark) |
| **Card Utama / Hairline List / EmptyState** | `14px` (`rounded-[14px]`) | Border `1px`, `divide-y` untuk baris internal |
| **Auth Card / Modal Dialog** | `16px` (`rounded-[16px]`) | Modal backdrop `bg-black/55 backdrop-blur-[2px]` |
| **Avatar / Dot Status / Collapse Toggle** | `9999px` (`rounded-full`) | Toggle collapse: `ring-2 ring-white dark:ring-[#0B0B0D]` |

> **Aturan Elevasi:** Hindari gradient dekoratif, neon glow, dan drop shadow berat. Di dark mode, kedalaman dibentuk lewat kontras permukaan (`#0B0B0D` → `#0F0F12` → `#141418` → `#1A1A21`) dan hairline border `white/[0.08]`–`white/[0.12]`.

---

## 6. Ikonografi

- **Library:** `lucide-react` (konsisten tanpa emoji sebagai pengganti ikon UI).
- **Stroke Width:**
  - `1.5`–`1.6`: standar ikon navigasi, form, aksi, dan header.
  - `1.75`–`2`: chevron indikator dropdown, checkmark seleksi, dan tombol collapse sidebar.
- **Ukuran Standar:**
  - `14px` (`h-3.5 w-3.5`): chevron dropdown, indikator checklist, aksi ringkas.
  - `16px` (`h-4 w-4`): tombol ikon, header action, badge/alert icon, link sekunder.
  - `18px` (`h-[18px] w-[18px]`): ikon navigasi sidebar & kartu profil.
  - `20px`–`28px`: ikon EmptyState, modal close, upload dropzone.
- **Aksesibilitas:** Semua ikon dekoratif wajib memakai `aria-hidden="true"`.

---

## 7. Pola Navigasi & Layout Shell

### 7.1 Collapsible Side Navbar (`PublicLayout.tsx` & `AdminLayout.tsx`)
Storefront dan Admin berbagi struktur navigasi identik:
- **Desktop (`lg:`):** Sticky sidebar penuh tinggi layar (`h-dvh`), lebar `w-64` (`256px`) ↔ `w-[84px]` saat diminimize via tombol bulat di tepi kanan (`-right-3.5 top-7`).
  - **Atas:** `BrandLogo` (tetap menampilkan logo/wordmark penuh `AURE` ukuran `xs` saat diminimize).
  - **Kartu Profil:** Link ke `/account`, menampilkan ikon profil + indikator dot hijau saat login, nama tampilan (`Lora`), dan peran (`Tamu`/`Member`/`Admin`).
  - **Navigasi Utama:** Item tinggi `h-11`, pill aktif berwarna putih dengan border halus & shadow mikro (`dark:bg-[#1A1A21]`).
  - **Bagian Bawah (Expanded):**
    - Storefront: blok **Explore** statis berisi *Koleksi terbaru* (`/products?sort=newest`) dan *Koleksi* (`/products`).
    - Admin: link *Lihat Storefront* (`/`) dan email admin aktif.
  - **Bottom Icon Action Bar:** Baris tombol ikon `h-9 w-9` sejajar (vertikal terpusat saat diminimize):
    - Storefront: `LogIn` (jika belum login) + `LanguageSwitch` + `Sun/Moon`.
    - Admin: `LogOut` (plus `ExternalLink` saat compact) + `LanguageSwitch` + `Sun/Moon`.
- **Mobile (`< lg`):**
  - Sticky top bar minimalis `h-14` (`backdrop-blur-md`) tanpa tombol hamburger: `BrandLogo size="sm"` di kiri, dan kontrol ringkas (`LanguageSwitch` + toggle tema; plus `ExternalLink` & `LogOut` di Admin) di kanan.
  - **Docked Minimalist Bottom Navbar:** Bar menempel penuh di tepi bawah (`fixed inset-x-0 bottom-0`, border atas hairline `#EAE8E3` / `dark:border-white/[0.08]`, `backdrop-blur-md`, `safe-area-inset-bottom`, tinggi konten `h-16`) dengan kapsul aktif tonal lembut (`bg-[#EFECE6]/90` / `dark:bg-white/[0.09]`) + ikon & label mikro `10px`:
    - Storefront: *Beranda*, *Koleksi*, *Tentang*, *Kontak*, dan *Akun / Masuk* (otomatis disembunyikan di `/products/:slug` agar tidak bertabrakan dengan sticky bar CTA WhatsApp).
    - Admin: *Dashboard*, *Produk*, *Kategori*, dan *Pengaturan*.

### 7.2 Auth Shell (`src/components/layout/AuthShell.tsx`)
Digunakan seragam oleh **Login Pelanggan**, **Daftar Pelanggan**, **Atur Ulang Sandi**, dan **Login Admin**:
- Header minimalis: link *Kembali* (`/`) di kiri; `LanguageSwitch` + toggle tema di kanan.
- Konten terpusat (`max-w-[420px]`): `BrandLogo`, judul `Lora`, subjudul singkat, card form `rounded-[16px]`, serta footer link navigasi antar halaman auth.

---

## 8. Katalog Komponen UI

| Komponen | Lokasi | Varian / Fitur Utama |
| :--- | :--- | :--- |
| **`Button`** | `src/components/ui/Button.tsx` | `variant`: `primary`, `secondary`, `subtle`, `danger`, `whatsapp`; `size`: `sm` (`h-9`), `md` (`h-11`), `lg` (`h-12`); state `isLoading` + `loadingLabel` + `active:scale-[0.98]` |
| **`Input` / `Textarea` / `Select`** | `src/components/ui/Input.tsx` | Tinggi `h-11`, radius `10px`, state `hasError` (`aria-invalid`), dibungkus `FieldWrapper` (label, tanda wajib `*`, error `role="alert"`, helper text) |
| **`FilterDropdown`** | `src/components/ui/FilterDropdown.tsx` | Dropdown kustom aksesibel (`role="listbox"`, `role="option"`, `aria-expanded`, `aria-selected`), indikator dot warna opsional, `Check` item aktif, `align="left|right"`, navigasi keyboard (`Arrow`/`Home`/`End`/`Enter`/`Escape`) & click-outside |
| **`AvailabilityBadge`** | `src/components/ui/Badge.tsx` | Dot + label bilingual: `available`, `reserved`, `sold` |
| **`ConditionBadge`** | `src/components/ui/Badge.tsx` | Label bilingual: `like_new`, `good`, `fair` |
| **`PublicationBadge`** | `src/components/ui/Badge.tsx` | Label bilingual: `published`, `draft`, `archived` |
| **`ProductCard`** | `src/components/products/ProductCard.tsx` | Rasio foto `4:5`, badge ketersediaan kiri atas, tag *Pilihan* kanan atas, dimming `opacity-65 grayscale-[20%]` untuk item `sold`, brand/size, judul `line-clamp-2`, harga `tabular-nums`, badge kondisi |
| **`ModalDialog` / `ConfirmDialog`** | `src/components/ui/Dialog.tsx` | `role="dialog"`, `aria-modal`, focus restore on close, tutup via `Escape` / klik backdrop, dark-mode surface `#141418` |
| **`EmptyState`** | `src/components/ui/EmptyState.tsx` | Container border dashed `rounded-[14px]`, kotak ikon `h-11 w-11`, judul, deskripsi, dan CTA opsional |
| **`Pagination`** | `src/components/ui/Pagination.tsx` | Ringkasan `tabular-nums` + tombol Sebelumnya/Berikutnya (`Button variant="secondary" size="sm"`) |
| **`Skeleton`** | `src/components/ui/Skeleton.tsx` | `ProductCardSkeleton`, `ProductGridSkeleton`, `ProductDetailSkeleton` (rasio `4:5` anti-CLS) |
| **`LanguageSwitch`** | `src/components/ui/LanguageSwitch.tsx` | Tombol kotak `h-9 w-9` menampilkan `ID` / `EN` uppercase, sinkron dengan `LanguageProvider` |
| **`RealtimeClock`** | `src/components/ui/RealtimeClock.tsx` | Baris tipografi editorial minimalis (`Lora` regular `tabular-nums` tanggal & `HH:mm:ss` + zona waktu lokal), tanpa border/dot dekoratif, sinkron `ID`/`EN` & pause saat tab tidak aktif |
| **`OfflineBanner`** | `src/components/ui/OfflineBanner.tsx` | Banner status `role="status"` bernuansa amber saat `navigator.onLine === false` (pesan terpisah untuk storefront & admin) |

---

## 9. Pola Halaman Utama

- **Beranda (`HomePage.tsx`):** Hero terpusat (eyebrow `AURE · CURATED PRELOVED GOODS`, headline `Lora` + kata italic, search bar elevasi `max-w-md`), pill tab kategori live, seksi *Pilihan kurasi*, dan *Koleksi terbaru*.
- **Koleksi (`CatalogPage.tsx`) & Produk Admin (`AdminProductsPage.tsx`):** Filter bar 2 lapis tanpa double-card:
  - Lapis 1: Search bar + `FilterDropdown` fleksibel (tidak memotong label) + tombol segarkan (khusus storefront).
  - Lapis 2: Pill tab 1-klik (Kategori di Storefront; Status Publikasi di Admin) + jumlah item `tabular-nums` + link *Hapus Filter*.
- **Tentang (`AboutPage.tsx`) & Kontak (`ContactPage.tsx`):** Layout editorial sempit terpusat (`max-w-2xl` / `max-w-xl`), 1 card hairline `divide-y` untuk skala kondisi maupun daftar kanal resmi.
- **Profil Akun (`AccountPage.tsx`):** Header monogram inisial terpusat + 1 card hairline terpadu berisi banner admin (bila role admin), baris **Ubah nama** dengan dropdown akordeon 2-verifikasi (*Nama baru* + *Konfirmasi nama baru*), baris **Ubah kata sandi**, dan tombol **Keluar akun**.
- **Alur Daftar → Masuk:** Tanpa input WhatsApp dan tanpa layar verifikasi email; setelah daftar di `/register`, user langsung diarahkan ke `/login?registered=1` dengan email terisi otomatis dan banner sukses.

---

## 10. Motion & Transisi

- **Kurva Utama (`SMOOTH_EASE`):** `duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]` — dipakai pada expand/collapse sidebar desktop dan slide-over mobile drawer.
- **Micro-interaction:** `duration-150` untuk hover warna/border, `active:scale-[0.98]` pada tombol, rotasi chevron `duration-150` / `duration-200`.
- **Akordeon Halus:** CSS grid rows (`grid-rows-[0fr] opacity-0` ↔ `grid-rows-[1fr] opacity-100`) untuk blok Explore sidebar & dropdown Ubah Nama di profil.
- **Entrance:** `.animate-fade-up` (`0.45s cubic-bezier(0.22, 1, 0.36, 1)`, geser `10px → 0`) pada hero beranda dan card auth.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` otomatis mematikan durasi animasi & transisi secara global di `src/styles/index.css`.

---

## 11. Internasionalisasi (i18n)

- **Provider:** `src/hooks/LanguageProvider.tsx`, key penyimpanan `localStorage['aure-lang']` (`'id' | 'en'`, default `'id'`).
- **Kamus Tipe-Aman:** `src/lib/i18n/translations.ts` mengekspor `TranslationKey` sehingga TypeScript menjamin kelengkapan pasangan kunci `idMessages` dan `enMessages`.
- **Formatter Lokal (`src/lib/formatters.ts`):** Mata uang Rupiah (`formatRupiah`), tanggal zona waktu `Asia/Jakarta` (`formatDateJakarta`), label status/kondisi bilingual, dan template pesan WhatsApp bilingual.

---

## 12. Aksesibilitas (a11y) & Do / Don't

### Standar Aksesibilitas
- **Skip Links:** `#main-content` (storefront) dan `#admin-main-content` (admin) dengan `sr-only focus:not-sr-only`.
- **Focus Ring:** `:focus-visible` global `2px solid #111827` (`dark:#F4F4F5`) dengan `outline-offset: 2px`.
- **Hidden/Collapsed Regions:** Panel tertutup (mobile drawer, dropdown ubah nama) memakai `aria-hidden` + `inert` agar tidak ikut tertangkap fokus keyboard.
- **Touch Optimization:** `touch-action: manipulation` pada elemen interaktif, target sentuh minimal `36px`–`44px` (`h-9`–`h-11`).
- **Live Regions:** Error memakai `role="alert"`, status loading/banner memakai `role="status" aria-live="polite"`.

### Do / Don't
- **Do:** Gunakan `FilterDropdown` untuk filter storefront/admin, pasangan `Lora` + `Plus Jakarta Sans`, border hairline `#EAE8E3` / `dark:border-white/[0.08]`, dan `tabular-nums` untuk semua harga/angka.
- **Don't:** Jangan menambahkan gradient latar, neon glow, emoji sebagai ikon UI, shadow tebal di dark mode, kelas warna light-only tanpa pasangan `dark:`, atau `<select>` mentah pada filter bar utama.
