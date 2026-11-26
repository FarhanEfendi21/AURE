import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { ContactPage } from '@/pages/public/ContactPage';
import { ProductDetailPage } from '@/pages/public/ProductDetailPage';
import * as AuthModule from '@/features/auth/auth-context';
import * as StoreData from '@/hooks/useStoreData';
import type { ProductWithRelations, StoreSettings } from '@/types/database';

function mockAuth(overrides: Partial<AuthModule.AuthContextValue> = {}) {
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
}

const mockStore: StoreSettings = {
  id: 's1',
  store_name: 'AURE',
  short_description: 'CURATED PRELOVED GOODS.',
  whatsapp_number: '6281234567890',
  instagram_url: null,
  tiktok_url: null,
  contact_email: null,
  location_label: 'Jakarta',
  show_sold_products: true,
  updated_at: '2026-11-25T00:00:00Z',
};

const mockProduct: ProductWithRelations = {
  id: 'p1',
  category_id: 'c1',
  name: 'Kemeja Linen Putih',
  slug: 'kemeja-linen-putih',
  description: 'Linen adem, tanpa noda.',
  price: 150000,
  condition: 'good',
  brand: 'Uniqlo',
  size: 'L',
  color: 'Putih',
  material: 'Linen',
  measurements: 'LD 108 cm',
  publication_status: 'published',
  availability_status: 'available',
  is_featured: false,
  published_at: '2026-11-25T00:00:00Z',
  created_at: '2026-11-25T00:00:00Z',
  updated_at: '2026-11-25T00:00:00Z',
  category: { id: 'c1', name: 'Atasan', slug: 'atasan', is_active: true },
  product_images: [],
};

describe('ProductDetailPage & ContactPage WhatsApp access', () => {
  it('blocks WhatsApp access for guests and links to login with redirect', () => {
    mockAuth({ session: null, user: null, isLoading: false });
    vi.spyOn(StoreData, 'useStoreSettings').mockReturnValue({
      data: mockStore,
    } as ReturnType<typeof StoreData.useStoreSettings>);

    vi.spyOn(StoreData, 'usePublicProductBySlug').mockReturnValue({
      data: mockProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof StoreData.usePublicProductBySlug>);

    render(
      <MemoryRouter initialEntries={['/products/kemeja-linen-putih']}>
        <Routes>
          <Route path="/products/:slug" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    const links = screen.getAllByRole('link');
    expect(links.some((a) => (a.getAttribute('href') ?? '').includes('wa.me'))).toBe(false);

    const loginCta = screen.getByRole('link', { name: /Masuk untuk Hubungi via WhatsApp/i });
    expect(loginCta).toHaveAttribute(
      'href',
      '/login?redirect=%2Fproducts%2Fkemeja-linen-putih',
    );
  });

  it('renders product detail and contextual WhatsApp link for signed-in users (AT-04)', () => {
    const fakeSession = { user: { id: 'u1', email: 'buyer@aure.id' } } as Session;
    mockAuth({ session: fakeSession, user: fakeSession.user, isLoading: false });
    vi.spyOn(StoreData, 'useStoreSettings').mockReturnValue({
      data: mockStore,
    } as ReturnType<typeof StoreData.useStoreSettings>);

    vi.spyOn(StoreData, 'usePublicProductBySlug').mockReturnValue({
      data: mockProduct,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof StoreData.usePublicProductBySlug>);

    render(
      <MemoryRouter initialEntries={['/products/kemeja-linen-putih']}>
        <Routes>
          <Route path="/products/:slug" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Kemeja Linen Putih' })).toBeInTheDocument();
    expect(screen.getByText('Tersedia')).toBeInTheDocument();
    expect(screen.getByText('Bagus')).toBeInTheDocument();

    const waLinks = screen.getAllByRole('link', { name: /WhatsApp/i });
    expect(waLinks.length).toBeGreaterThan(0);
    const href = waLinks[0].getAttribute('href') ?? '';
    expect(href).toContain('https://wa.me/6281234567890?text=');
    expect(decodeURIComponent(href)).toContain('Kemeja Linen Putih');
    expect(decodeURIComponent(href)).toContain('/products/kemeja-linen-putih');
  });

  it('gates ContactPage WhatsApp link behind login and unlocks when authenticated', () => {
    vi.spyOn(StoreData, 'useStoreSettings').mockReturnValue({
      data: mockStore,
    } as ReturnType<typeof StoreData.useStoreSettings>);

    mockAuth({ session: null, user: null, isLoading: false });
    const { unmount } = render(
      <MemoryRouter initialEntries={['/contact']}>
        <ContactPage />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: /Chat sekarang/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Masuk$/i })).toHaveAttribute(
      'href',
      '/login?redirect=%2Fcontact',
    );
    unmount();

    const fakeSession = { user: { id: 'u1', email: 'buyer@aure.id' } } as Session;
    mockAuth({ session: fakeSession, user: fakeSession.user, isLoading: false });
    render(
      <MemoryRouter initialEntries={['/contact']}>
        <ContactPage />
      </MemoryRouter>,
    );
    const waLink = screen.getByRole('link', { name: /Chat sekarang/i });
    expect(waLink.getAttribute('href')).toContain('https://wa.me/6281234567890?text=');
  });

  it('shows not-available view for draft or missing slug (AT-02)', () => {
    mockAuth({ session: null, user: null, isLoading: false });
    vi.spyOn(StoreData, 'useStoreSettings').mockReturnValue({
      data: mockStore,
    } as ReturnType<typeof StoreData.useStoreSettings>);

    vi.spyOn(StoreData, 'usePublicProductBySlug').mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof StoreData.usePublicProductBySlug>);

    render(
      <MemoryRouter initialEntries={['/products/rahasia-draft']}>
        <Routes>
          <Route path="/products/:slug" element={<ProductDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Produk tidak tersedia')).toBeInTheDocument();
  });
});
