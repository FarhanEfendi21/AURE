import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  customerProfileSchema,
  customerRegisterSchema,
  getSafeRedirectPath,
} from '@/lib/validators/schemas';
import { AccountPage } from '@/pages/public/AccountPage';
import { LoginPage } from '@/pages/public/LoginPage';
import { RegisterPage } from '@/pages/public/RegisterPage';
import * as AuthContext from '@/features/auth/auth-context';
import * as AuthService from '@/services/auth.service';

vi.mock('@/lib/supabase/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase/client')>();
  return {
    ...actual,
    isSupabaseConfigured: true,
  };
});

function renderInApp(initialEntry: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/home" element={<div>Beranda</div>} />
          <Route path="/" element={<div>Landing</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Customer Auth Logic & UI', () => {
  it('validates registration schema and normalizes email', () => {
    const valid = customerRegisterSchema.safeParse({
      full_name: 'Nadia Putri',
      email: 'Nadia@Example.com',
      password: 'Password123',
      confirm_password: 'Password123',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.email).toBe('nadia@example.com');
    }

    const mismatch = customerRegisterSchema.safeParse({
      full_name: 'Nadia',
      email: 'nadia@example.com',
      password: 'password',
      confirm_password: 'other',
    });
    expect(mismatch.success).toBe(false);
  });

  it('prevents open redirect attacks in getSafeRedirectPath', () => {
    expect(getSafeRedirectPath('/products/kemeja')).toBe('/products/kemeja');
    expect(getSafeRedirectPath('https://evil.com')).toBe('/');
    expect(getSafeRedirectPath('//evil.com')).toBe('/');
    expect(getSafeRedirectPath('/\\evil.com')).toBe('/');
  });

  it('shows login error alert without email verification resend prompt', async () => {
    const signInCustomer = vi
      .fn()
      .mockRejectedValue(new Error('Email atau kata sandi tidak sesuai.'));

    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: null,
      user: null,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      signIn: vi.fn(),
      signInCustomer,
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    const user = userEvent.setup();
    renderInApp('/login');

    await user.type(screen.getByLabelText(/Email/i), 'nadia@example.com');
    await user.type(screen.getByLabelText(/^Kata sandi/i), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Email atau kata sandi tidak sesuai/i);
    expect(screen.queryByRole('button', { name: /Kirim ulang/i })).not.toBeInTheDocument();
  });

  it('navigates straight to login page after signup without email verification screen', async () => {
    vi.spyOn(AuthService, 'signUpCustomer').mockResolvedValue(undefined);

    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: null,
      user: null,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    const user = userEvent.setup();
    renderInApp('/register');

    expect(screen.queryByLabelText(/WhatsApp/i)).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/Nama lengkap/i), 'Nadia Putri');
    await user.type(screen.getByLabelText(/Email/i), 'nadia@example.com');
    await user.type(screen.getByLabelText(/^Kata sandi/i), 'Password123');
    await user.type(screen.getByLabelText(/Konfirmasi kata sandi/i), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Daftar' }));

    expect(await screen.findByText(/Masuk ke akun/i)).toBeInTheDocument();
    expect(screen.getByText(/Akun berhasil dibuat\. Silakan masuk dengan akun Anda\./i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toHaveValue('nadia@example.com');
    expect(screen.queryByText(/Periksa email Anda/i)).not.toBeInTheDocument();
  });

  it('requires dropdown toggle and matching confirmation to change account name', async () => {
    expect(
      customerProfileSchema.safeParse({ full_name: 'Farhan Baru', confirm_full_name: 'Beda' })
        .success,
    ).toBe(false);

    const updateSpy = vi.spyOn(AuthService, 'updateMyProfile').mockResolvedValue({
      id: 'user-1',
      full_name: 'Farhan Baru',
      whatsapp_number: null,
      created_at: '2026-11-26T00:00:00Z',
      updated_at: '2026-11-26T00:00:00Z',
    });

    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: { access_token: 'tok', user: { id: 'user-1' } } as never,
      user: {
        id: 'user-1',
        email: 'farhan@example.com',
        created_at: '2026-11-26T00:00:00Z',
        user_metadata: { full_name: 'Farhan' },
      } as never,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    });

    const user = userEvent.setup();
    renderInApp('/account');

    const toggleBtn = screen.getByRole('button', { name: /Ubah nama/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');

    await user.type(screen.getByLabelText(/^Nama baru/i), 'Farhan Baru');
    await user.type(screen.getByLabelText(/^Konfirmasi nama baru/i), 'Salah');
    await user.click(screen.getByRole('button', { name: /Simpan perubahan/i }));

    expect(await screen.findByText(/Konfirmasi nama tidak sama/i)).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();

    const confirmInput = screen.getByLabelText(/^Konfirmasi nama baru/i);
    await user.clear(confirmInput);
    await user.type(confirmInput, 'Farhan Baru');
    await user.click(screen.getByRole('button', { name: /Simpan perubahan/i }));

    expect(updateSpy).toHaveBeenCalledWith('user-1', { full_name: 'Farhan Baru' });
  });

  it('renders responsive joined metadata without truncation and randomizes DiceBear avatar', async () => {
    const avatarSpy = vi.spyOn(AuthService, 'updateMyAvatarSeed').mockResolvedValue(undefined);

    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: { access_token: 'tok', user: { id: 'user-1' } } as never,
      user: {
        id: 'user-1',
        email: 'farhanefendi71@gmail.com',
        created_at: '2026-11-26T00:00:00Z',
        user_metadata: { full_name: 'Farhan' },
      } as never,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    });

    const user = userEvent.setup();
    renderInApp('/account');

    const joinedEl = screen.getByText(/Bergabung/i);
    expect(joinedEl.className).not.toContain('truncate');
    expect(joinedEl.parentElement?.className).not.toContain('truncate');

    const avatarImg = await screen.findByRole('img', { name: 'Foto profil Farhan' });
    const initialSrc = avatarImg.getAttribute('src');
    expect(initialSrc).toMatch(/^data:image\/svg\+xml/);

    await user.click(screen.getByRole('button', { name: 'Acak foto profil' }));

    expect(avatarSpy).toHaveBeenCalledTimes(1);
    const updatedImg = await screen.findByRole('img', { name: 'Foto profil Farhan' });
    expect(updatedImg.getAttribute('src')).not.toBe(initialSrc);
  });

  it('redirects customer straight to homepage after login even if redirect=/account is present', async () => {
    const signInCustomer = vi.fn().mockResolvedValue(undefined);

    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: null,
      user: null,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      signIn: vi.fn(),
      signInCustomer,
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    const user = userEvent.setup();
    renderInApp('/login?redirect=/account');

    await user.type(screen.getByLabelText(/Email/i), 'nadia@example.com');
    await user.type(screen.getByLabelText(/^Kata sandi/i), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    expect(signInCustomer).toHaveBeenCalledWith('nadia@example.com', 'Password123', undefined);
    expect(await screen.findByText('Beranda')).toBeInTheDocument();
  });

  it('requires modal confirmation before signing out on AccountPage', async () => {
    const signOut = vi.fn().mockResolvedValue(undefined);

    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: { access_token: 'tok', user: { id: 'user-1' } } as never,
      user: {
        id: 'user-1',
        email: 'farhan@example.com',
        created_at: '2026-11-26T00:00:00Z',
        user_metadata: { full_name: 'Farhan' },
      } as never,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut,
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    });

    const user = userEvent.setup();
    renderInApp('/account');

    await user.click(screen.getByRole('button', { name: /Keluar akun/i }));
    expect(screen.getByRole('dialog', { name: /Keluar dari akun\?/i })).toBeInTheDocument();
    expect(signOut).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /Batal/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(signOut).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: /Keluar akun/i }));
    await user.click(screen.getByRole('button', { name: /Ya, keluar/i }));

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Beranda')).toBeInTheDocument();
  });
});
