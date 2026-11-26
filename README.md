# AURE — CURATED PRELOVED GOODS

Progressive Web App (PWA) katalog barang preloved single-vendor dengan storefront publik dan dashboard admin, dibangun menggunakan **React + Vite + TypeScript + Tailwind CSS + TanStack Query + Supabase**, siap deploy di **Vercel**.

## Fitur Utama (MVP)

- **Storefront Publik**: Beranda editorial, katalog produk dengan pencarian, filter kategori & ketersediaan, pengurutan harga/terbaru, pagination, halaman kategori, halaman detail dengan galeri foto, tombol berbagi tautan, dan CTA **WhatsApp** otomatis (`wa.me`) berisi nama produk, harga IDR, dan tautan detail.
- **Dashboard Admin**: Autentikasi **Supabase Auth** (tanpa public sign-up), proteksi rute + verifikasi `is_admin()`, ringkasan statistik dashboard, CRUD produk lengkap (status publikasi `draft`/`published`/`archived` terpisah dari ketersediaan `available`/`reserved`/`sold`), manajemen multi-foto (optimasi ukuran otomatis, pilih cover, urutkan, hapus), CRUD kategori, dan pengaturan toko.
- **Keamanan & RLS**: Seluruh tabel (`categories`, `products`, `product_images`, `store_settings`) dan bucket Storage (`product-images`) dilindungi Row Level Security. Daftar admin disimpan di schema `private.admin_users` yang tidak terekspos Data API.
- **PWA & Offline**: Web manifest, ikon installable + maskable, Service Worker (`vite-plugin-pwa`), cache terpisah per resource, halaman fallback `/offline`, penanda data cache, dan prompt pembaruan non-intrusif.

## Memulai Pengembangan Lokal

1. **Install dependensi**:
   ```bash
   npm install
   ```

2. **Siapkan environment variable**:
   Salin `.env.example` menjadi `.env.local` lalu isi dengan URL dan publishable/anon key project Supabase Anda:
   ```env
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
   VITE_SITE_URL=http://localhost:5173
   ```
   > **Penting:** Jangan pernah memasukkan `SUPABASE_SECRET_KEY` / `service_role` key ke variabel `VITE_*` atau kode frontend.

3. **Jalankan migrasi database & storage Supabase**:
   Jalankan file migrasi secara berurutan melalui Supabase CLI (`supabase db push`) atau SQL Editor:
   - `supabase/migrations/202611250001_initial_schema.sql`
   - `supabase/migrations/202611250002_storage_policies.sql`
   - *(Opsional dev)* `supabase/seed.sql` untuk kategori awal & pengaturan toko awal.

4. **Provisioning akun admin pertama**:
   - Matikan **Allow new users to sign up** pada dashboard Supabase Auth (Authentication → Providers → Email).
   - Buat user admin secara manual di Supabase Dashboard → Authentication → Users.
   - Daftarkan `user_id` tersebut ke `private.admin_users` melalui SQL Editor (role `postgres` / `service_role`):
     ```sql
     INSERT INTO private.admin_users (user_id)
     VALUES ('<UUID-USER-ADMIN>');
     ```

5. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```

## Pengujian & Verifikasi

```bash
# Typecheck
npm run typecheck

# Lint
npm run lint

# Unit & component tests (Vitest + Testing Library)
npm run test

# Production build (termasuk manifest & service worker PWA)
npm run build

# Pengujian RLS database (memerlukan Supabase CLI + Docker lokal)
supabase test db
```

## Deployment ke Vercel

1. Hubungkan repository ke Vercel (Framework Preset: **Vite**).
2. Tambahkan `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, dan `VITE_SITE_URL` di Environment Variables Vercel.
3. File `vercel.json` sudah menyediakan SPA rewrite `/(.*) -> /index.html` sehingga direct link dan refresh pada `/products/:slug`, `/categories/:slug`, dan `/admin/*` tidak menghasilkan 404.
4. Pastikan **Redirect URLs** pada Supabase Auth mencakup domain production & preview Vercel untuk fitur reset password admin.
