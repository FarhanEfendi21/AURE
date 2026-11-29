import { useEffect, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;

const authMocks = vi.hoisted(() => ({
  listener: null as AuthListener | null,
  getSession: vi.fn(),
  unsubscribe: vi.fn(),
  checkIsAdmin: vi.fn(),
  checkAdminRequiresMfa: vi.fn(),
  fetchMyProfile: vi.fn(),
  signOutAdmin: vi.fn(),
}));

vi.mock('@/lib/supabase/client', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: authMocks.getSession,
      onAuthStateChange: (cb: AuthListener) => {
        authMocks.listener = cb;
        return { data: { subscription: { unsubscribe: authMocks.unsubscribe } } };
      },
    },
  },
}));

vi.mock('@/services/auth.service', () => ({
  checkIsAdmin: authMocks.checkIsAdmin,
  checkAdminRequiresMfa: authMocks.checkAdminRequiresMfa,
  fetchMyProfile: authMocks.fetchMyProfile,
  signInAdmin: vi.fn(),
  signInCustomer: vi.fn(),
  signOutAdmin: authMocks.signOutAdmin,
}));

import { AuthProvider } from '@/features/auth/AuthContext';
import { ProtectedAdminRoute } from '@/features/auth/ProtectedAdminRoute';

function makeSession(userId: string, token = 'token-1'): Session {
  return {
    access_token: token,
    refresh_token: 'refresh-1',
    expires_in: 3600,
    token_type: 'bearer',
    user: { id: userId, email: 'admin@aure.id' },
  } as Session;
}

function DummyAdminProductForm({ onMount }: { onMount: () => void }) {
  const [name, setName] = useState('');

  useEffect(() => {
    onMount();
  }, [onMount]);

  return (
    <input
      aria-label="Nama Produk"
      value={name}
      onChange={(e) => setName(e.target.value)}
    />
  );
}

describe('AuthProvider tab-switch session persistence', () => {
  beforeEach(() => {
    authMocks.listener = null;
    authMocks.getSession.mockReset();
    authMocks.unsubscribe.mockReset();
    authMocks.checkIsAdmin.mockReset();
    authMocks.checkAdminRequiresMfa.mockReset();
    authMocks.checkAdminRequiresMfa.mockResolvedValue({ required: false, factorId: null });
    authMocks.fetchMyProfile.mockReset();
    authMocks.signOutAdmin.mockReset();
  });

  it('keeps ProtectedAdminRoute and unsaved form input mounted on same-user SIGNED_IN and TOKEN_REFRESHED events', async () => {
    const initialSession = makeSession('admin-1', 'token-initial');
    authMocks.getSession.mockResolvedValue({ data: { session: initialSession } });
    authMocks.checkIsAdmin.mockResolvedValue(true);
    authMocks.fetchMyProfile.mockResolvedValue({
      id: 'admin-1',
      full_name: 'Admin AURE',
      whatsapp_number: null,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    });

    const onMount = vi.fn();
    const queryClient = new QueryClient();

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <MemoryRouter initialEntries={['/admin/products/new']}>
            <Routes>
              <Route path="/admin/login" element={<div>Halaman Login Admin</div>} />
              <Route path="/admin" element={<ProtectedAdminRoute />}>
                <Route
                  path="products/new"
                  element={<DummyAdminProductForm onMount={onMount} />}
                />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </QueryClientProvider>,
    );

    const input = await screen.findByLabelText('Nama Produk');
    fireEvent.change(input, { target: { value: 'Kemeja Linen Uniqlo' } });
    expect(input).toHaveValue('Kemeja Linen Uniqlo');
    expect(onMount).toHaveBeenCalledTimes(1);

    // Simulate Supabase visibilitychange recovery firing SIGNED_IN & TOKEN_REFRESHED for the same admin
    act(() => {
      authMocks.listener?.('SIGNED_IN', makeSession('admin-1', 'token-refreshed-1'));
      authMocks.listener?.('TOKEN_REFRESHED', makeSession('admin-1', 'token-refreshed-2'));
    });

    expect(screen.queryByText(/Memverifikasi sesi admin/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Nama Produk')).toHaveValue('Kemeja Linen Uniqlo');
    expect(onMount).toHaveBeenCalledTimes(1);
    expect(authMocks.checkIsAdmin).toHaveBeenCalledTimes(1);

    // Signing out must still immediately revoke admin access
    act(() => {
      authMocks.listener?.('SIGNED_OUT', null);
    });

    await waitFor(() => {
      expect(screen.getByText('Halaman Login Admin')).toBeInTheDocument();
    });
  });
});
