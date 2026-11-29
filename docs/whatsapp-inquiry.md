# Integrasi Pemesanan via WhatsApp

AURE menggunakan model **katalog-ke-WhatsApp** tanpa keranjang belanja atau payment gateway internal. Pembeli meninjau detail barang di storefront lalu diarahkan ke tautan `https://wa.me/<nomor>?text=<pesan>` yang sudah terisi otomatis.

## Alur Pengguna

1. Pengguna membuka detail produk (`/products/:slug`) atau halaman kontak (`/contact`).
2. Sistem memeriksa status autentikasi dari `AuthContext` (`Boolean(session)`):
   - **Belum login (Tamu):** Tombol WhatsApp diganti CTA *Masuk untuk Hubungi via WhatsApp* / *Masuk* yang mengarahkan ke `/login?redirect=<path-saat-ini>`. URL `wa.me` tidak dirender di DOM.
   - **Sudah login (Member / Admin):** Tautan `wa.me` dirender jika `store_settings.whatsapp_number` valid; jika belum diatur, ditampilkan pesan informasi beserta tautan ke `/contact`.
3. Setelah login di `LoginPage`, parameter `redirect` divalidasi dengan `getSafeRedirectPath` (`src/lib/validators/schemas.ts`) untuk mencegah serangan open-redirect (`//...` atau `/\...`) sebelum mengembalikan pengguna ke halaman produk/kontak.

## Normalisasi & Validasi Nomor

Dikelola di `src/lib/formatters.ts` dan dipakai ulang oleh validator Zod (`storeSettingsSchema` di `src/lib/validators/schemas.ts`):

- `normalizeWhatsAppNumber(raw)`:
  - Menghapus seluruh karakter non-digit (`/\D/g`).
  - Mengonversi awalan lokal `0...` menjadi `62...` (kode negara Indonesia).
- `isValidWhatsAppNumber(normalized)`:
  - Wajib cocok pola `/^[1-9][0-9]{7,14}$/` (8–15 digit E.164 tanpa `+`), selaras dengan constraint CHECK di tabel `public.store_settings` dan `public.profiles`.

## Template Pesan Otomatis (`src/lib/formatters.ts`)

### Preview Tautan Produk di Chat (`api/og-product.ts` & `vercel.json`)

Saat pengguna membagikan tautan `/products/:slug` lewat WhatsApp atau tombol *Bagikan*, `vercel.json` mendeteksi header `User-Agent` bot crawler (`WhatsApp`, `TelegramBot`, `facebookexternalhit`, `Twitterbot`, dll.) lalu meneruskannya ke Vercel Function `/api/og-product` (lalu lintas manusia tetap dilayani langsung oleh SPA React). Function mengambil detail produk `published` dan foto cover dari Supabase REST API, lalu mengembalikan meta `og:title`, `og:description`, `og:image`, dan `twitter:card` yang di-cache CDN (`s-maxage=300`) sehingga thumbnail foto produk dan harga tampil otomatis di bubble chat WhatsApp.

### 1. Pesan Produk (`buildWhatsAppProductUrl`)

Menghasilkan pesan bilingual (`id` / `en`) yang menyertakan nama produk, harga Rupiah (`formatRupiah`), dan URL kanonis produk (`getCanonicalOrigin() + /products/:slug`), menyesuaikan `availability_status`:

| Status Ketersediaan | Tujuan Pesan | Label CTA (Desktop ID) |
| :--- | :--- | :--- |
| `available` | Menanyakan ketersediaan & pemesanan produk | *Tanya & Pesan via WhatsApp* |
| `reserved` | Meminta kabar jika pesanan pembeli lain batal (daftar tunggu) | *Tanya Jika Batal Dipesan* |
| `sold` | Menanyakan ketersediaan barang serupa | *Tanya Produk Serupa via WhatsApp* |

### 2. Pesan Umum (`buildWhatsAppGeneralUrl`)

Digunakan pada `ContactPage` dan tombol *Uji Tautan wa.me* di `AdminSettingsPage`. Menyertakan nama toko (`store.store_name`) dalam bahasa aktif (`id` / `en`).

## Tampilan Responsif CTA

- **Desktop (`ProductDetailPage.tsx`):** Tombol penuh berwarna hijau semantik (`#15803D`, hover `#166534`) untuk `available`/`reserved`, dan tombol sekunder netral untuk `sold`.
- **Mobile (`< lg`):** Sticky bottom bar (`fixed bottom-0`) menampilkan ringkasan nama + harga produk di kiri dan tombol aksi singkat di kanan; bottom navigation utama disembunyikan agar fokus ke konversi.

## File Utama & Pengujian

- Formatter: `src/lib/formatters.ts` (`normalizeWhatsAppNumber`, `isValidWhatsAppNumber`, `buildWhatsAppProductUrl`, `buildWhatsAppGeneralUrl`, `getCanonicalOrigin`)
- UI Konsumen: `src/pages/public/ProductDetailPage.tsx`, `src/pages/public/ContactPage.tsx`
- Pengaturan Admin: `src/pages/admin/AdminSettingsPage.tsx`, `src/services/store-settings.service.ts`
- Tes: `src/lib/__tests__/formatters.test.ts`, `src/pages/public/__tests__/ProductDetailPage.test.tsx`

## Catatan Keamanan

- **Proteksi berlapis (UI + Hak Kolom PostgreSQL):** Selain gate login di `ProductDetailPage` dan `ContactPage`, migrasi `supabase/migrations/202611290001_security_package_2.sql` mencabut hak `SELECT` kolom `whatsapp_number` dari role `anon` pada `public.store_settings` (hanya kolom profil/sosial publik yang diizinkan bagi tamu & crawler OG). `fetchStoreSettings(includeWhatsApp)` hanya meminta `whatsapp_number` ketika sesi `authenticated` aktif, kueri tersebut dikecualikan dari `CacheStorage` Service Worker (`NetworkOnly`), dan cache memori `['store-settings', 'auth']` dibersihkan otomatis saat logout.
