import { getSupabaseClient } from '@/lib/supabase/client';
import { mapSupabaseError } from '@/services/error-mapper';
import type {
  CustomerProfileValues,
  CustomerRegisterValues,
} from '@/lib/validators/schemas';
import type { UserProfile } from '@/types/database';

export interface AdminSignInResult {
  mfaRequired: boolean;
  factorId?: string;
}

export interface AdminTotpFactor {
  id: string;
  friendlyName: string;
  status: 'verified' | 'unverified';
  createdAt: string;
}

export interface AdminTotpEnrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

export async function checkIsAdmin(): Promise<boolean> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.rpc('is_admin');
  if (error) {
    return false;
  }
  return Boolean(data);
}

export async function checkAdminRequiresMfa(): Promise<{
  required: boolean;
  factorId: string | null;
}> {
  const supabase = getSupabaseClient();
  const { data: rpcRequired, error: rpcErr } = await supabase.rpc('admin_requires_mfa');

  if (!rpcErr && rpcRequired === false) {
    return { required: false, factorId: null };
  }

  let needsStepUp = !rpcErr && rpcRequired === true;
  if (rpcErr) {
    const adminOk = await checkIsAdmin();
    if (!adminOk) {
      return { required: false, factorId: null };
    }
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    needsStepUp = aalData?.nextLevel === 'aal2' && aalData?.currentLevel !== 'aal2';
  }

  if (!needsStepUp) {
    return { required: false, factorId: null };
  }

  const { data: factorsData } = await supabase.auth.mfa.listFactors();
  const verifiedTotp =
    factorsData?.totp?.find((f) => f.status === 'verified') ??
    factorsData?.all?.find((f) => f.factor_type === 'totp' && f.status === 'verified') ??
    null;

  if (!verifiedTotp) {
    return { required: !rpcErr && rpcRequired === true, factorId: null };
  }

  return { required: true, factorId: verifiedTotp.id };
}

export async function signInAdmin(
  email: string,
  password: string,
  captchaToken?: string,
): Promise<AdminSignInResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Login memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
    options: captchaToken ? { captchaToken } : undefined,
  });

  if (error || !data.user) {
    throw new Error(mapSupabaseError(error, 'Email atau kata sandi tidak sesuai.'));
  }

  const mfaCheck = await checkAdminRequiresMfa();
  if (mfaCheck.required && mfaCheck.factorId) {
    return { mfaRequired: true, factorId: mfaCheck.factorId };
  }

  const isAdmin = await checkIsAdmin();
  if (!isAdmin) {
    await supabase.auth.signOut();
    throw new Error('Akun ini tidak memiliki hak akses admin.');
  }

  return { mfaRequired: false };
}

export async function verifyAdminMfaChallenge(factorId: string, code: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Verifikasi 2FA memerlukan koneksi internet.');
  }

  const cleanedCode = code.replace(/\D/g, '').trim();
  if (cleanedCode.length !== 6) {
    throw new Error('Masukkan 6 digit kode dari aplikasi autentikator.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code: cleanedCode,
  });

  if (error) {
    throw new Error(
      mapSupabaseError(error, 'Kode autentikator 6 digit tidak sesuai atau sudah kedaluwarsa.'),
    );
  }

  const isAdmin = await checkIsAdmin();
  if (!isAdmin) {
    await supabase.auth.signOut();
    throw new Error('Akun ini tidak memiliki hak akses admin.');
  }
}

export async function listAdminTotpFactors(): Promise<{
  factors: AdminTotpFactor[];
  currentLevel: 'aal1' | 'aal2' | null;
}> {
  const supabase = getSupabaseClient();
  const [{ data: factorsData, error: factorsErr }, { data: aalData }] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  if (factorsErr) {
    throw new Error(mapSupabaseError(factorsErr, 'Gagal memuat status autentikasi 2FA.'));
  }

  const factors: AdminTotpFactor[] = (factorsData?.totp ?? []).map((f) => ({
    id: f.id,
    friendlyName: f.friendly_name ?? 'AURE Authenticator',
    status: f.status,
    createdAt: f.created_at,
  }));

  return {
    factors,
    currentLevel: (aalData?.currentLevel as 'aal1' | 'aal2' | null) ?? null,
  };
}

export async function enrollAdminTotpFactor(
  friendlyName = 'AURE Admin',
): Promise<AdminTotpEnrollment> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Aktivasi 2FA memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();

  // Clean up any stale unverified TOTP factors so re-enrollment never collides on friendly_name
  const { data: existing } = await supabase.auth.mfa.listFactors();
  const staleUnverified = (existing?.all ?? []).filter(
    (f) => f.factor_type === 'totp' && f.status === 'unverified',
  );
  for (const stale of staleUnverified) {
    await supabase.auth.mfa.unenroll({ factorId: stale.id });
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    friendlyName,
  });

  if (error || !data) {
    throw new Error(mapSupabaseError(error, 'Gagal memulai pendaftaran autentikator 2FA.'));
  }

  return {
    factorId: data.id,
    qrCode: data.totp.qr_code,
    secret: data.totp.secret,
  };
}

export async function unenrollAdminTotpFactor(factorId: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Menonaktifkan 2FA memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  if (error) {
    throw new Error(
      mapSupabaseError(
        error,
        'Gagal menonaktifkan 2FA. Pastikan sesi Anda sudah terverifikasi 2FA (AAL2).',
      ),
    );
  }
}

export async function signInCustomer(
  email: string,
  password: string,
  captchaToken?: string,
): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Masuk akun memerlukan koneksi internet.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
    options: captchaToken ? { captchaToken } : undefined,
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
  captchaToken?: string,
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
      captchaToken: captchaToken || undefined,
    },
  });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal mendaftarkan akun baru.'));
  }

  // Neutral OWASP anti-enumeration message when identities array is empty
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error(
      'Pendaftaran belum dapat diproses. Jika Anda sudah memiliki akun, silakan masuk atau gunakan fitur lupa kata sandi.',
    );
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

export async function requestPasswordReset(email: string, captchaToken?: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Reset kata sandi memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
    captchaToken: captchaToken || undefined,
  });

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal mengirim tautan reset kata sandi.'));
  }
}

export async function requestCustomerPasswordReset(
  email: string,
  captchaToken?: string,
): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Reset kata sandi memerlukan koneksi internet.');
  }

  const supabase = getSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
    captchaToken: captchaToken || undefined,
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
