# Splash Screen & Identitas Brand (Logo Tipografi Serif)

Dokumentasi lengkap untuk layar pembuka aplikasi (`SplashScreen`), logo tipografi serif **AURE** (`BrandLogo`), serta aset ikon PWA dan favicon mobile.

---

## 1. Filosofi & Karakteristik Logo (`BrandLogo.tsx`)

Logo **AURE** dirancang sebagai *wordmark* tipografi serif minimalis beralur *high-contrast editorial* agar selaras dengan misi toko barang preloved terkurasi:

- **Makna Nama (*Aure / Aureole*):** Menggambarkan pesona dan nilai abadi sebuah barang pilihan yang layak memiliki kehidupan kedua (*second life*), bukan sekadar barang bekas pakai.
- **Kontras Tebal–Tipis (*Curated Precision*):** Perpaduan batang vertikal tegas (`5` unit) dengan goresan *hairline* (`1.8` unit) serta ujung serif terukur melambangkan kurasi selektif, pengukuran jelas, dan kondisi transparan.
- **Anatomi Huruf `A U R E` (`viewBox="0 0 206 48"`):**
  - **`A`:** Struktur stabil dengan palang horizontal tipis sebagai fondasi awal kurasi.
  - **`U`:** Lengkung bawah membulat penuh dengan bobot asimetris batang kiri-kanan, mewakili kesinambungan fesyen sirkular.
  - **`R`:** Kaki diagonal melengkung maju ke kanan, melambangkan perpindahan barang terkurasi ke pemilik baru.
  - **`E`:** Lengan horizontal berserif seimbang dengan lebar dasar sedikit lebih panjang untuk kestabilan optis.
- **Monogram `A` (`public/favicon.svg` & `public/icons/*.png`):** Mengambil glif `A` yang identik di dalam bingkai *hairline* tipis untuk tab browser, ikon instalasi mobile, dan cover pembuka PWA native.

### Resolusi Asset pada `BrandLogo` (`src/components/ui/BrandLogo.tsx`)

`BrandLogo` memilih tampilan berdasarkan urutan prioritas berikut:

1. **Override Aset Kustom (`src/assets/logo/`):** Memindai `logo.{svg,png,webp,jpg,jpeg}` (mode terang) dan opsional `logo-dark.*` (mode gelap) melalui `import.meta.glob`.
2. **Wordmark SVG Serif Bawaan (`storeName === 'AURE'`):** Merender vektor inline `<svg viewBox="0 0 206 48" fill="currentColor" fillRule="evenodd" aria-hidden="true">` agar adaptif terhadap Light/Dark mode (`#111827` / `#F4F4F5`) tanpa request jaringan tambahan, disertai `<span className="sr-only">{storeName}</span>` untuk pembaca layar.
3. **Fallback Teks Serif (`Lora`):** Jika admin mengubah `store_name` menjadi selain `AURE` tanpa mengunggah file di `src/assets/logo/`, `BrandLogo` otomatis merender teks `storeName` memakai `.font-display-serif`.

| Ukuran (`size`) | Tinggi SVG (`AURE`) | Tinggi Gambar Override | Ukuran Teks Fallback | Penggunaan Utama |
| :--- | :--- | :--- | :--- | :--- |
| `xs` | `h-[15px]` | `h-6 max-w-[60px]` | `15px` (`tracking-[0.08em]`) | Sidebar desktop collapsed (`w-[84px]`) |
| `sm` | `h-5` (`20px`) | `h-7 max-w-[140px]` | `text-xl` (`20px`) | Topbar mobile, navbar landing, footer |
| `md` *(default)* | `h-6` (`24px`) | `h-8 max-w-[160px]` | `text-2xl` (`24px`) | Sidebar expanded & halaman Auth (`AuthShell`) |
| `lg` | `h-8 sm:h-9` (`32px–36px`) | `h-10 max-w-[200px]` | `text-3xl sm:text-4xl` | `SplashScreen` pembuka aplikasi |

---

## 2. Arsitektur & Hierarki Visual Splash Screen (`SplashScreen.tsx`)

### Lokasi & Posisi Render

`<AppSplash />` (pembungkus `<SplashScreen />` yang mengambil `store_name` dan `short_description` dari `useStoreSettings()` dengan fallback instan `DEFAULT_STORE_SETTINGS`) dipasang di `src/main.tsx` tepat di dalam `<AppProviders>` dan berdampingan di atas `<RouterProvider router={router} />`:

- **First-Paint Pra-JS (`index.html` + `public/theme-init.js`):** `<div id="root">` memuat shell `.aure-boot-splash` berisi SVG logo `AURE`, garis *hairline*, dan deskriptor yang langsung tampil pada *First Paint* sebelum bundle JS selesai diunduh. Skrip sinkron `public/theme-init.js` menyetel kelas `.dark`, `meta[name="theme-color"]` (`#FAF9F7` / `#0B0B0D`), serta `data-splash-skip="true"` bila splash harus dilewati.
- **Mewarisi Konteks Tema & Penyelarasan Tonal:** Latar light mode di `index.html`, `src/styles/index.css`, `ThemeProvider.tsx`, `theme-init.js`, dan manifest PWA (`vite.config.ts`) disamakan ke `#FAF9F7` (`#0B0B0D` di dark mode) agar tidak ada lompatan warna saat transisi dari shell awal ke aplikasi React.
- **Sinkronisasi Animasi dengan `LandingPage`:** Selama fase `'visible'`, `SplashScreen` memasang `document.documentElement.dataset.splashActive = 'true'` via `useLayoutEffect`. `LandingPage` menahan timer `t0` hingga splash masuk fase `'exiting'` dan memancarkan event `aure:splash-exit`, sehingga intro morph hero baru mulai mulus saat tirai splash terbuka.
- **Tampil Sekali per Sesi Tab:** Setelah memasuki fase `'exiting'`, `sessionStorage['aure-splash-seen'] = '1'` disimpan sehingga reload (`F5`) di tab yang sama tidak memutar ulang splash, sementara pembukaan baru PWA mobile atau tab baru tetap menampilkan splash penuh.

### Hierarki Visual (3 Lapis Terarah)

| Tingkat Hierarki | Elemen | Token & Animasi | Peran UX |
| :--- | :--- | :--- | :--- |
| **1. Fokus Primer** | `<BrandLogo storeName={storeName} size="lg" />` | `animate-splash-rise` (`0.48s cubic-bezier(0.22, 1, 0.36, 1)`), `#111827` / `#F4F4F5` | Identitas merek langsung terbaca di tengah layar |
| **2. Pemisah Ritme** | Garis *hairline* `h-px w-24` | `animate-splash-line` (`scaleX(0 → 1)`, `0.78s`, delay `0.1s`), latar track `#18181B/12%` & `white/12%` | Memberi umpan balik progres halus tanpa spinner atau glow dekoratif |
| **3. Deskriptor Sekunder** | `CURATED PRELOVED GOODS` | `animate-splash-sub` (`0.48s`, delay `0.14s`), `10px–11px` uppercase `tracking-[0.26em]`, `#59554E` / `#A1A1AA` (rasio kontras ≥ 6.8:1) | Menegaskan kategori kurasi di bawah tanda baca logo |

Permukaan latar memakai token utama aplikasi (`bg-[#FAF9F7]` di light mode, `dark:bg-[#0B0B0D]` di dark mode) serta padding `pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]` agar tetap simetris di perangkat mobile berponi.

---

## 3. Siklus Hidup, Interaksi & Aksesibilitas

### State Machine & Timing (`SplashScreenProps`)

```text
mount ─▶ shouldSkipSplash()? ──(ya)──▶ phase = 'done' (return null)
              │
            (tidak)
              ▼
       phase = 'visible' ──(holdMs: 900ms / klik / Esc)──▶ phase = 'exiting' ──(exitMs: 360ms)──▶ phase = 'done'
```

| Prop | Tipe | Default | Fungsi |
| :--- | :--- | :--- | :--- |
| `storeName` | `string` | `'AURE'` | Nama brand yang diteruskan ke `<BrandLogo size="lg" />` |
| `tagline` | `string` | `'CURATED PRELOVED GOODS'` | Teks deskriptor sekunder di bawah garis *hairline* |
| `holdMs` | `number` | `900` | Lama fase tampil penuh sebelum transisi keluar dimulai |
| `exitMs` | `number` | `360` | Durasi transisi `opacity` & `-translate-y-1.5` sebelum komponen di-unmount |

### Guard & Aksesibilitas

- **Lewati Otomatis (`shouldSkipSplash()` & `theme-init.js`):**
  - Melewati splash (`phase = 'done'`) jika `prefers-reduced-motion: reduce` aktif.
  - Melewati splash jika `sessionStorage['aure-splash-seen'] === '1'` (sudah tampil pada sesi tab ini).
  - Melewati splash pada rute operasional `/admin*` dan deep-link produk `/products/:slug` agar admin maupun pembeli dari tautan WhatsApp/IG langsung melihat halaman tujuan.
  - Melewati splash jika URL membawa parameter callback autentikasi (`?code=`, `?error=`, `access_token=`, atau `error=` di hash).
- **Kunci Scroll & Penutupan Cepat:** Selama fase `'visible'`, `document.documentElement.style.overflow = 'hidden'` mencegah halaman di belakang ikut ter-scroll. Klik/tap (`cursor-pointer`), gulir (`wheel`), geser sentuh (`touchmove`), atau tombol `Escape` langsung memicu fase `'exiting'` dan memulihkan scroll.
- **Non-Intrusif bagi Pembaca Layar & Pointer:**
  - Kontainer splash memakai `aria-hidden="true"` agar pembaca layar langsung membaca struktur `main` dan `<h1>` halaman tujuan.
  - Begitu memasuki fase `'exiting'`, kelas `pointer-events-none` aktif sehingga klik langsung menembus ke halaman di bawahnya sambil menunggu fade-out selesai.

---

## 4. Cover Pembuka & Ikon Aplikasi Mobile (PWA)

Selain `SplashScreen` di dalam aplikasi web, identitas monogram serif `A` juga diterapkan pada aset native OS mobile:

- **Favicon Browser (`public/favicon.svg`):** Ikon SVG `512x512` bersudut membulat (`rx="112"`, latar `#111827`) dengan bingkai *hairline* putih `16%` dan monogram `A` serif (`scale(7.2)`).
- **Generator Ikon PWA (`scripts/generate-pwa-icons.mjs`):** Merasterisasi geometri kurva Bezier monogram `A` yang sama dengan supersampling `4x4` dan jarak bertanda (*rounded-rect SDF*) ke `public/icons/`:
  - `icon-192.png` (`192x192`, sudut membulat): ikon banner `PwaInstallPrompt` & manifest standar.
  - `icon-512.png` (`512x512`, sudut membulat): aset utama splash screen PWA Android dan fallback `og:image` di `useDocumentMeta.ts`.
  - `icon-maskable-512.png` (`512x512`, latar penuh `#111827` tanpa sudut transparan): adaptive icon Android dengan *safe-zone* tengah (`scale 5.8`).
  - `apple-touch-icon.png` (`180x180`, latar penuh `#111827` tanpa transparansi): ikon layar utama iOS Safari.

Untuk meregenerasi ulang seluruh file PNG setelah perubahan geometri ikon, jalankan:

```bash
node scripts/generate-pwa-icons.mjs
```

---

## 5. File Utama & Cakupan Pengujian

- **Komponen & Integrasi:** `src/components/ui/SplashScreen.tsx`, `src/components/ui/BrandLogo.tsx`, `src/main.tsx`, `src/styles/index.css`
- **Aset & Generator Mobile:** `public/favicon.svg`, `scripts/generate-pwa-icons.mjs`, `public/icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png`, `vite.config.ts`
- **Unit & Integration Tests:**
  - `src/components/ui/__tests__/SplashScreen.test.tsx` (3 skenario: scroll lock + `data-splash-active` + event `aure:splash-exit` + `sessionStorage` + auto-dismiss hingga unmount; skip instan via klik, `wheel`, `touchMove`, dan `Escape`; skip otomatis untuk sesi ulang, `/admin*`, `/products/:slug`, dan `prefers-reduced-motion: reduce`)
  - `src/hooks/__tests__/ThemeProvider.test.tsx` (2 skenario: verifikasi wordmark SVG `viewBox="0 0 206 48"` untuk `AURE` di mode terang/gelap, serta fallback teks serif saat `storeName` dikustomisasi)
