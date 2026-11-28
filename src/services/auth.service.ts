import { getSupabaseClient } from '@/lib/supabase/client';
import { mapSupabaseError } from '@/services/error-mapper';
import type {
  CustomerProfileValues,
  CustomerRegisterValues,
} from '@/lib/validators/schemas';
import type { UserProfile } from '@/types/database';

export async function checkIsAdmin(): Promise<boolean> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('is_admin');
  if (error) {
    return false;
  }
  return Boolean(data);
}

export async function signInAdmin(email: string, password: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Login memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error || !data.user) {
    throw new Error(mapSupabaseError(error, 'Email atau kata sandi tidak sesuai.'));
  }

  const isAdmin = await checkIsAdmin();
  if (!isAdmin) {
    await supabase.auth.signOut();
    throw new Error('Akun ini tidak memiliki hak akses admin.');
  }
}

export async function signInCustomer(email: string, password: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Masuk akun memerlukan koneksi internet.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Email atau kata sandi tidak sesuai.'));
  }

  if (!data.user) {
    throw new Error('Gagal memulai sesi akun. Silakan coba lagi.');
  }
}

export async function signUpCustomer(
  values: Pick<CustomerRegisterValues, 'full_name' | 'email' | 'password'>,
): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Pendaftaran akun memerlukan koneksi internet.');
  }

  const normalizedEmail = values.email.trim().toLowerCase();
  const supabase = getSupabaseClient();

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: values.password,
    options: {
      data: {
        full_name: values.full_name.trim(),
      },
    },
  });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal mendaftarkan akun baru.'));
  }

  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error('Email ini sudah terdaftar. Silakan masuk atau gunakan reset kata sandi.');
  }

  // Clear auto-created session so user proceeds directly to the login page as requested
  if (data.session) {
    await supabase.auth.signOut({ scope: 'local' });
  }
}

export async function signOutAdmin(): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal keluar dari sesi.'));
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Reset kata sandi memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/admin/login` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal mengirim tautan reset kata sandi.'));
  }
}

export async function requestCustomerPasswordReset(email: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Reset kata sandi memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal mengirim tautan reset kata sandi.'));
  }
}

export async function updateUserPassword(newPassword: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Pembaruan kata sandi memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memperbarui kata sandi.'));
  }
}

export async function fetchMyProfile(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, whatsapp_number, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return null;
  }
  return (data as UserProfile | null) ?? null;
}

export async function updateMyProfile(
  userId: string,
  values: Pick<CustomerProfileValues, 'full_name'>,
): Promise<UserProfile> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat memperbarui profil saat offline.');
  }

  const supabase = getSupabaseClient();
  const payload = {
    full_name: values.full_name.trim(),
  };

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, full_name, whatsapp_number, created_at, updated_at')
    .single();

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memperbarui profil akun.'));
  }

  // Keep auth metadata in sync for immediate fallback display
  await supabase.auth.updateUser({ data: payload });

  return data as UserProfile;
}

export async function updateMyAvatarSeed(avatarSeed: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat memperbarui foto profil saat offline.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.updateUser({
    data: { avatar_seed: avatarSeed.trim() },
  });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memperbarui foto profil.'));
  }
}
