import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedAdminRoute } from '@/features/auth/ProtectedAdminRoute';
import * as AuthModule from '@/features/auth/auth-context';
import type { Session } from '@supabase/supabase-js';

function renderWithAuth(overrides: Partial<AuthModule.AuthContextValue>) {
  vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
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
    ...overrides,
  });

  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin/login" element={<div>Halaman Login Admin</div>} />
        <Route path="/admin" element={<ProtectedAdminRoute />}>
          <Route index element={<div>Konten Rahasia Admin</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedAdminRoute', () => {
  it('shows loading state while verifying session (FR-AUTH-03)', () => {
    renderWithAuth({ isLoading: true });
    expect(screen.getByText(/Memverifikasi sesi admin/i)).toBeInTheDocument();
    expect(screen.queryByText('Konten Rahasia Admin')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated visitor to /admin/login (AT-06)', () => {
    renderWithAuth({ session: null, isAdmin: false, isLoading: false });
    expect(screen.getByText('Halaman Login Admin')).toBeInTheDocument();
  });

  it('blocks authenticated non-admin user safely (AT-07)', () => {
    renderWithAuth({
      session: { user: { id: 'u-non-admin' } } as Session,
      isAdmin: false,
      isLoading: false,
    });
    expect(screen.getByText(/Akses admin ditolak/i)).toBeInTheDocument();
    expect(screen.queryByText('Konten Rahasia Admin')).not.toBeInTheDocument();
  });

  it('renders admin content for verified admin (AT-08)', () => {
    renderWithAuth({
      session: { user: { id: 'u-admin' } } as Session,
      isAdmin: true,
      isLoading: false,
    });
    expect(screen.getByText('Konten Rahasia Admin')).toBeInTheDocument();
  });
});
