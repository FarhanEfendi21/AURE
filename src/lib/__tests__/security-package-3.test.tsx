import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as AuthContext from '@/features/auth/auth-context';
import { ProtectedAdminRoute } from '@/features/auth/ProtectedAdminRoute';
import { LanguageProvider, LANGUAGE_STORAGE_KEY } from '@/hooks/LanguageProvider';
import { ThemeProvider } from '@/hooks/ThemeProvider';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AccountPage } from '@/pages/public/AccountPage';
import * as AuthService from '@/services/auth.service';
import { mapSupabaseError } from '@/services/error-mapper';
import { TurnstileWidget } from '@/components/ui/TurnstileWidget';

vi.mock('@/lib/supabase/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase/client')>();
  return {
    ...actual,
    isSupabaseConfigured: true,
  };
});

const repoRoot = resolve(__dirname, '../../..');

describe('Security Package 3 — Turnstile CAPTCHA, Anti-Enumeration, and Admin TOTP 2FA', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'id');
  });

  afterEach(() => {
    delete window.turnstile;
    vi.restoreAllMocks();
  });

  it('returns neutral OWASP anti-enumeration message for duplicate registration & maps CAPTCHA/MFA errors', () => {
    const duplicateMsg = mapSupabaseError({ message: 'User already registered' });
    expect(duplicateMsg).not.toMatch(/email ini sudah terdaftar/i);
    expect(duplicateMsg).toMatch(/jika anda sudah memiliki akun/i);

    const captchaMsg = mapSupabaseError({ message: 'captcha verification process failed' });
    expect(captchaMsg).toMatch(/CAPTCHA/i);

    const mfaMsg = mapSupabaseError({ code: 'mfa_verification_failed', message: 'Invalid TOTP code' });
    expect(mfaMsg).toMatch(/6 digit/i);
  });

  it('renders TurnstileWidget when site key is configured, emits token, and resets on resetKey increment', async () => {
    const resetSpy = vi.fn();
    const removeSpy = vi.fn();
    window.turnstile = {
      render: (_el, opts) => {
        opts.callback?.('cf-turnstile-token-ok');
        return 'widget-1';
      },
      reset: resetSpy,
      remove: removeSpy,
    };

    const onTokenChange = vi.fn();
    const { rerender, unmount } = render(
      <LanguageProvider>
        <ThemeProvider>
          <TurnstileWidget
            siteKeyOverride="1x00000000000000000000AA"
            resetKey={0}
            onTokenChange={onTokenChange}
          />
        </ThemeProvider>
      </LanguageProvider>,
    );

    expect(await screen.findByTestId('turnstile-widget')).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(onTokenChange).toHaveBeenCalledWith('cf-turnstile-token-ok');
    });

    rerender(
      <LanguageProvider>
        <ThemeProvider>
          <TurnstileWidget
            siteKeyOverride="1x00000000000000000000AA"
            resetKey={1}
            onTokenChange={onTokenChange}
          />
        </ThemeProvider>
      </LanguageProvider>,
    );

    expect(resetSpy).toHaveBeenCalledWith('widget-1');
    unmount();
    expect(removeSpy).toHaveBeenCalledWith('widget-1');
  });

  it('prompts AdminLoginPage for 6-digit TOTP code when signIn returns mfaRequired and verifies AAL2', async () => {
    const signInSpy = vi
      .fn()
      .mockResolvedValue({ mfaRequired: true, factorId: 'factor-totp-1' });
    const refreshProfileSpy = vi.fn().mockResolvedValue(undefined);
    const verifyMfaSpy = vi
      .spyOn(AuthService, 'verifyAdminMfaChallenge')
      .mockResolvedValue(undefined);

    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: null,
      user: null,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      mfaRequired: false,
      mfaFactorId: null,
      signIn: signInSpy,
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: refreshProfileSpy,
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const user = userEvent.setup();

    render(
      <LanguageProvider>
        <ThemeProvider>
          <QueryClientProvider client={qc}>
            <MemoryRouter initialEntries={['/admin/login']}>
              <Routes>
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin" element={<div>Dashboard Admin Aktif</div>} />
              </Routes>
            </MemoryRouter>
          </QueryClientProvider>
        </ThemeProvider>
      </LanguageProvider>,
    );

    await user.type(screen.getByLabelText(/Email/i), 'admin@aure.id');
    await user.type(screen.getByLabelText(/^Kata sandi/i), 'AdminPass123');
    await user.click(screen.getByRole('button', { name: /Masuk ke Dashboard/i }));

    const totpInput = await screen.findByLabelText(/Kode Autentikator/i);
    expect(totpInput).toBeInTheDocument();

    await user.type(totpInput, '654321');
    await user.click(screen.getByRole('button', { name: /Verifikasi & Masuk/i }));

    expect(verifyMfaSpy).toHaveBeenCalledWith('factor-totp-1', '654321');
    expect(refreshProfileSpy).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Dashboard Admin Aktif')).toBeInTheDocument();
  });

  it('redirects an aal1 admin session requiring MFA from ProtectedAdminRoute to /admin/login instead of Access Denied', () => {
    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: { user: { id: 'admin-1' } } as Session,
      user: { id: 'admin-1' } as Session['user'],
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      mfaRequired: true,
      mfaFactorId: 'factor-totp-1',
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    render(
      <LanguageProvider>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/admin/login" element={<div>Step-Up 2FA Admin</div>} />
            <Route path="/admin" element={<ProtectedAdminRoute />}>
              <Route index element={<div>Rahasia</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </LanguageProvider>,
    );

    expect(screen.getByText('Step-Up 2FA Admin')).toBeInTheDocument();
    expect(screen.queryByText(/Akses admin ditolak/i)).not.toBeInTheDocument();
  });

  it('keeps Admin Panel banner visible on AccountPage for aal1 admin requiring 2FA and routes to TOTP step-up', async () => {
    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: { access_token: 'tok', user: { id: 'admin-1' } } as unknown as Session,
      user: {
        id: 'admin-1',
        email: 'admin@aure.id',
        created_at: '2026-11-26T00:00:00Z',
        user_metadata: { full_name: 'Admin AURE' },
      } as unknown as Session['user'],
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      mfaRequired: true,
      mfaFactorId: 'factor-totp-1',
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const user = userEvent.setup();

    render(
      <LanguageProvider>
        <ThemeProvider>
          <QueryClientProvider client={qc}>
            <MemoryRouter initialEntries={['/account']}>
              <Routes>
                <Route path="/account" element={<AccountPage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin" element={<ProtectedAdminRoute />}>
                  <Route index element={<div>Dashboard Admin</div>} />
                </Route>
              </Routes>
            </MemoryRouter>
          </QueryClientProvider>
        </ThemeProvider>
      </LanguageProvider>,
    );

    expect(screen.getByText(/verifikasi 2FA untuk membuka panel/i)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Verifikasi 2FA & Buka Panel/i }));

    expect(await screen.findByLabelText(/Kode Autentikator/i)).toBeInTheDocument();
    expect(screen.queryByText(/Akses admin ditolak/i)).not.toBeInTheDocument();
  });

  it('allows Cloudflare Turnstile in CSP and enforces aal2 in SQL migration 0005', () => {
    const vercelJson = readFileSync(resolve(repoRoot, 'vercel.json'), 'utf8');
    expect(vercelJson).toContain('https://challenges.cloudflare.com');

    const sql = readFileSync(
      resolve(repoRoot, 'supabase/migrations/202611290002_security_package_3_admin_mfa.sql'),
      'utf8',
    );
    expect(sql).toContain('FROM auth.mfa_factors mf');
    expect(sql).toContain("= 'aal2'");
    expect(sql).toContain("SET search_path = ''");
  });
});
