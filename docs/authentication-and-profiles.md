# Autentikasi Pelanggan, Profil Akun & Otorisasi Admin

AURE menggunakan **Supabase Auth** untuk dua jenis pengguna dalam satu sistem sesi dengan pemisahan otorisasi ketat di level database:

1. **Pelanggan (Member):** Mendaftar mandiri lewat storefront, memiliki profil di `public.profiles`, dan dapat mengakses CTA WhatsApp.
2. **Admin Toko:** Diprovisioning manual di tabel tertutup `private.admin_users`, diverifikasi melalui RPC `public.is_admin()`.

## Isolasi Otorisasi Admin

- Schema `private` dan tabel `private.admin_users` tidak diekspos oleh PostgREST (`supabase/config.toml` hanya mengekspos `public`, `storage`, `graphql_public`) dan dicabut hak aksesnya dari `PUBLIC`, `anon`, serta `authenticated`.
- Fungsi `public.is_admin()` (`SECURITY DEFINER`, `SET search_path = ''`) memeriksa apakah `(SELECT auth.uid())` terdaftar pada `private.admin_users`.
- Pengguna pelanggan yang terdaftar lewat `/register` **tidak pernah** mendapat hak admin walaupun memiliki akun `auth.users` yang valid.

## Manajemen State Sesi (`src/features/auth/AuthContext.tsx`)

`AuthProvider` mengekspos `session`, `user`, `profile`, `isAdmin`, `isLoading`, `isUnauthorizedUser`, `signIn`, `signInCustomer`, `signOut`, dan `refreshProfile`:

- **Bootstrap & Listener:** Memanggil `supabase.auth.getSession()` sekaligus berlangganan `supabase.auth.onAuthStateChange`.
- **Anti Race-Condition:** Menggunakan `hydrateIdRef` agar respons `checkIsAdmin()` + `fetchMyProfile()` yang terlambat tidak menimpa state sesi terbaru.
- **Anti Loading Flicker:** `activeUserIdRef` mencegah `isLoading` berkedip saat Supabase memicu refresh token atau event ulang untuk user yang sama (mis. saat berpindah tab browser). Pada event `USER_UPDATED`, profil disegarkan diam-diam.
- **Pembersihan Cache saat Logout:** Event `SIGNED_OUT` dan `signOut()` menghapus query TanStack Query dengan prefix `['admin']` dan `['customer']`.

## Alur Autentikasi Pelanggan

### 1. Registrasi (`/register` — `RegisterPage.tsx`)
- Validasi Zod `customerRegisterSchema`: nama lengkap (2–100 karakter), email valid (dinormalisasi lowercase), kata sandi kuat (`strongPasswordSchema`: 8–72 karakter, minimal 1 huruf dan 1 angka), dan konfirmasi sandi.
- Memanggil `signUpCustomer()` (`src/services/auth.service.ts`) yang mengirim `full_name` ke `user_metadata`.
- Trigger PostgreSQL `on_auth_user_created` (`handle_new_auth_user()` pada migrasi `202611260001_customer_profiles.sql`) otomatis membuat baris di `public.profiles`.
- Mendeteksi duplikasi pendaftaran dengan pesan netral anti-enumerasi (*"Jika Anda sudah memiliki akun..."*) agar email terdaftar tidak dapat dipanen bot.
- Mendukung proteksi bot **Cloudflare Turnstile CAPTCHA** (`src/components/ui/TurnstileWidget.tsx` & `src/lib/turnstile-config.ts`) secara otomatis pada halaman Registrasi, Login, Reset Sandi, dan Login Admin begitu variabel `VITE_TURNSTILE_SITE_KEY` disetel.
- Jika Supabase langsung membuat sesi (`enable_confirmations = false`), `signUpCustomer` melakukan `signOut({ scope: 'local' })` lalu mengarahkan pengguna ke `/login?registered=1` dengan email terisi otomatis melalui `location.state`.

### 2. Masuk & Lupa Sandi (`/login` — `LoginPage.tsx`)
- Mendukung mode **Login** (`signInCustomer`, validasi `loginSchema`) dan mode **Reset Sandi** (`requestCustomerPasswordReset`, redirect ke `<origin>/reset-password`).
- Setelah login berhasil, pengguna diarahkan langsung ke Beranda (`/`) sebagai tujuan baku (termasuk bila sebelumnya berasal dari tautan tamu atau `/account`), sambil tetap mempertahankan parameter `?redirect=...` kontekstual yang disanitasi via `getSafeRedirectPath` (seperti kembali ke `/products/:slug` atau `/contact` untuk melanjutkan pemesanan WhatsApp).

### 3. Pemulihan / Ubah Sandi (`/reset-password` — `ResetPasswordPage.tsx`)
- Dapat diakses dari tautan email recovery maupun dari halaman `/account`.
- Membutuhkan `session` aktif (token recovery diproses otomatis oleh `detectSessionInUrl: true` pada klien Supabase).
- Memperbarui sandi via `updateUserPassword()` (`newPasswordSchema`), lalu mengarahkan ke `/account`.

### 4. Profil Akun (`/account` — `AccountPage.tsx`)
- Redirect otomatis ke `/login` bila belum login (dan langsung ke `/` bila baru saja keluar akun).
- Menampilkan foto profil **DiceBear (`notionists`)** yang dirender lazy (`src/components/ui/UserAvatar.tsx` & `src/lib/avatar-generator.ts`, 100% offline-safe dengan tombol *Acak foto profil* yang menyimpan `avatar_seed` ke `user_metadata` via `updateMyAvatarSeed` tanpa migrasi SQL), nama tampilan (fallback berurutan: `profile.full_name` → `user_metadata.full_name` → prefix email), serta email dan tanggal bergabung (zona WIB) yang bertumpuk responsif di layar mobile tanpa terpotong.
- Jika `isAdmin === true` atau `mfaRequired === true` (admin ber-2FA yang login lewat `/login` di level `aal1`), tampil banner pintasan *Buka Panel Admin* / *Verifikasi 2FA & Buka Panel* (`/admin`, yang otomatis membuka verifikasi kode 6 digit 2FA sebelum masuk dashboard).
- **Ubah Nama:** Dropdown akordeon dengan verifikasi ganda (`full_name` + `confirm_full_name` via `customerProfileSchema`), memperbarui tabel `public.profiles` sekaligus menyinkronkan `auth.updateUser({ data })`.
- Menyediakan tautan *Ubah kata sandi* (`/reset-password`) dan tombol *Keluar akun* dengan modal konfirmasi (`ConfirmDialog` — juga dipasang pada tombol keluar di `AdminLayout` dan `ProtectedAdminRoute`).

## Alur Autentikasi Admin

### 1. Login Admin & Verifikasi 2FA (`/admin/login` — `AdminLoginPage.tsx`)
- Memanggil `signInAdmin()`: melakukan `signInWithPassword` (beserta `captchaToken` Turnstile jika aktif), lalu memeriksa `checkAdminRequiresMfa()`.
- **Step-Up 2FA (`AAL2`):** Jika akun admin sudah mengaktifkan TOTP Authenticator, halaman otomatis beralih ke input 6 digit OTP (`verifyAdminMfaChallenge` → `supabase.auth.mfa.challengeAndVerify`) untuk menaikkan sesi ke `aal2` sebelum masuk ke dashboard.
- Aktivasi & penonaktifan TOTP QR Authenticator tersedia langsung di halaman **Pengaturan Admin** (`src/features/auth/AdminMfaCard.tsx`).
- Jika kredensial valid tetapi akun bukan admin, sesi langsung dicabut (`signOut()`) dan dilempar error *Akun ini tidak memiliki hak akses admin*.

### 2. Proteksi Rute (`src/features/auth/ProtectedAdminRoute.tsx`)
- Menahan render dengan indikator loading selama `isLoading`.
- Jika tidak ada `session` atau admin ber-2FA masih berada pada sesi `aal1` (`mfaRequired === true`) → redirect ke `/admin/login` sambil menyimpan `state={{ from: location }}`.
- Jika ada `session` (mis. login sebagai pelanggan) tetapi `!isAdmin` → menampilkan layar *Akses admin ditolak* dengan opsi *Keluar akun* atau *Ke Beranda*.

## File Utama & Pengujian

- Konteks & Guard: `src/features/auth/{auth-context.ts,AuthContext.tsx,ProtectedAdminRoute.tsx}`
- Service & Schema: `src/services/auth.service.ts`, `src/lib/validators/schemas.ts`
- Halaman: `src/pages/public/{LoginPage,RegisterPage,ResetPasswordPage,AccountPage}.tsx`, `src/pages/admin/AdminLoginPage.tsx`, `src/components/layout/AuthShell.tsx`
- Migrasi: `supabase/migrations/202611250001_initial_schema.sql`, `supabase/migrations/202611260001_customer_profiles.sql`
- Tes: `src/features/auth/__tests__/{AuthContext,ProtectedAdminRoute}.test.tsx`, `src/pages/public/__tests__/CustomerAuth.test.tsx`, `supabase/tests/{rls,profiles_rls}.test.sql`

## Catatan Teknis & Drift

- **Drift `README.md`:** `README.md` masih mencantumkan instruksi mematikan public sign-up (`Allow new users to sign up`), sementara fitur akun pelanggan dan `supabase/config.toml` (`enable_signup = true`, `enable_confirmations = false`) sudah mengaktifkan pendaftaran publik.
