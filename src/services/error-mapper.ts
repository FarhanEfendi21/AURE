interface SupabaseLikeError {
  code?: string;
  message?: string;
  details?: string;
  status?: number;
}

/**
 * Maps Supabase/PostgreSQL/network errors into clear, actionable Indonesian messages
 * without exposing raw SQL or internal codes to users (PRD 18.3).
 */
export function mapSupabaseError(error: unknown, fallback = 'Terjadi kendala. Coba lagi beberapa saat.'): string {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'Koneksi internet tidak tersedia. Periksa jaringan lalu coba lagi.';
  }

  if (!error) return fallback;

  const err = error as SupabaseLikeError;
  const code = err.code ?? '';
  const msg = (err.message ?? '').toLowerCase();

  if (code === '23505' || msg.includes('duplicate key') || msg.includes('unique constraint')) {
    if (msg.includes('slug')) {
      return 'Slug sudah digunakan. Ganti nama atau ubah slug agar unik.';
    }
    return 'Data yang sama sudah terdaftar. Gunakan nilai yang berbeda.';
  }

  if (code === '23503' || msg.includes('foreign key')) {
    return 'Data masih digunakan oleh produk lain sehingga tidak dapat dihapus. Nonaktifkan saja agar data lama tetap aman.';
  }

  if (code === '42501' || msg.includes('row-level security') || msg.includes('permission denied') || msg.includes('forbidden')) {
    return 'Akses tidak memadai untuk melakukan tindakan ini. Pastikan akun Anda memiliki hak admin.';
  }

  if (code === 'PGRST116') {
    return 'Data yang diminta tidak ditemukan.';
  }

  if (msg.includes('invalid login credentials')) {
    return 'Email atau kata sandi tidak sesuai. Periksa kembali lalu coba lagi.';
  }

  if (msg.includes('email not confirmed')) {
    return 'Akun belum aktif. Pastikan opsi Confirm email sudah dinonaktifkan di Supabase Auth.';
  }

  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Pendaftaran belum dapat diproses. Jika Anda sudah memiliki akun, silakan masuk atau gunakan fitur lupa kata sandi.';
  }

  if (msg.includes('captcha')) {
    return 'Verifikasi keamanan CAPTCHA gagal atau kedaluwarsa. Silakan ulangi verifikasi.';
  }

  if (
    code === 'mfa_verification_failed' ||
    code === 'mfa_challenge_expired' ||
    msg.includes('invalid totp') ||
    msg.includes('verification failed')
  ) {
    return 'Kode autentikator 6 digit tidak sesuai atau sudah kedaluwarsa.';
  }

  if (msg.includes('signups not allowed')) {
    return 'Pendaftaran pengguna baru belum diaktifkan pada pengaturan Supabase Auth.';
  }

  if (msg.includes('new password should be different') || msg.includes('same_password')) {
    return 'Kata sandi baru harus berbeda dari kata sandi sebelumnya.';
  }

  if (msg.includes('weak_password') || msg.includes('password should be at least')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.';
  }

  if (msg.includes('rate limit') || msg.includes('over_email_send_rate_limit') || err.status === 429) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }

  if (msg.includes('jwt expired') || msg.includes('session') || err.status === 401) {
    return 'Sesi admin telah berakhir. Silakan login kembali.';
  }

  if (msg.includes('payload too large') || msg.includes('file size') || msg.includes('exceeded the maximum allowed size')) {
    return 'Ukuran foto melebihi batas 5 MB. Kompres gambar lalu unggah ulang.';
  }

  if (msg.includes('mime') || msg.includes('content-type')) {
    return 'Format foto belum didukung. Gunakan JPEG, PNG, atau WebP.';
  }

  if (msg.includes('failed to fetch') || msg.includes('networkerror') || msg.includes('timeout')) {
    return 'Gagal terhubung ke server. Periksa koneksi internet lalu coba lagi.';
  }

  if (error instanceof Error && error.message.startsWith('Konfigurasi Supabase')) {
    return error.message;
  }

  return fallback;
}
