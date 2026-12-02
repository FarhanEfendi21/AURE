import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from '@/pages/public/LandingPage';
import { LanguageProvider, LANGUAGE_STORAGE_KEY } from '@/hooks/LanguageProvider';
import { ThemeProvider } from '@/hooks/ThemeProvider';
import * as AuthContext from '@/features/auth/auth-context';
import * as StoreData from '@/hooks/useStoreData';

function renderLanding() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <LanguageProvider>
      <ThemeProvider>
        <QueryClientProvider client={qc}>
          <MemoryRouter initialEntries={['/']}>
            <LandingPage />
          </MemoryRouter>
        </QueryClientProvider>
      </ThemeProvider>
    </LanguageProvider>,
  );
}

describe('LandingPage — Editorial Kinetic Entry', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'id');
    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      session: null,
      user: null,
      profile: null,
      isAdmin: false,
      isLoading: false,
      isUnauthorizedUser: false,
      mfaRequired: false,
      mfaFactorId: null,
      signIn: vi.fn(),
      signInCustomer: vi.fn(),
      signOut: vi.fn(),
      refreshProfile: vi.fn(),
    });
    vi.spyOn(StoreData, 'useStoreSettings').mockReturnValue({
      data: undefined,
    } as unknown as ReturnType<typeof StoreData.useStoreSettings>);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders editorial hero, curation sections, manifesto, and primary links to /home and /products', () => {
    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: {
        items: [
          {
            id: 'prod-1',
            category_id: 'cat-1',
            name: 'Jaket Denim Vintage',
            slug: 'jaket-denim-vintage',
            description: 'Kondisi mulus',
            price: 275000,
            condition: 'like_new',
            brand: 'Levis',
            size: 'L',
            color: 'Indigo',
            material: 'Katun',
            measurements: null,
            publication_status: 'published',
            availability_status: 'available',
            is_featured: true,
            published_at: '2026-11-28T00:00:00Z',
            created_at: '2026-11-28T00:00:00Z',
            updated_at: '2026-11-28T00:00:00Z',
            category: { id: 'cat-1', name: 'Luaran', slug: 'luaran', is_active: true },
            product_images: [
              {
                id: 'img-1',
                product_id: 'prod-1',
                storage_path: 'https://example.com/jaket.webp',
                alt_text: 'Jaket Denim Vintage',
                sort_order: 0,
                is_cover: true,
                created_at: '2026-11-28T00:00:00Z',
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      },
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    renderLanding();

    expect(screen.getByRole('heading', { level: 1, name: 'Kurasi Pilihan' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Masuk Toko$/i })).toHaveAttribute('href', '/home');
    expect(screen.getByRole('link', { name: /Lihat Semua Koleksi/i })).toHaveAttribute(
      'href',
      '/products',
    );
    expect(screen.getAllByRole('link', { name: /Masuk ke Beranda/i }).length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByRole('link', { name: /Lihat detail produk/i })).toHaveAttribute(
      'href',
      '/products/jaket-denim-vintage',
    );
    expect(screen.getAllByAltText('Jaket Denim Vintage')[0]).toHaveAttribute(
      'src',
      'https://example.com/jaket.webp',
    );
    expect(screen.getAllByText('Jaket Denim Vintage').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Rp\s?275\.000/).length).toBeGreaterThanOrEqual(1);
  });

  it('switches copy cleanly between Indonesian and English', async () => {
    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: { items: [], total: 0, page: 1, pageSize: 12, totalPages: 1 },
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    const user = userEvent.setup();
    renderLanding();

    expect(screen.getByRole('heading', { level: 1, name: 'Kurasi Pilihan' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ganti bahasa ke English/i }));

    expect(screen.getByRole('heading', { level: 1, name: 'Curated Pieces' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Enter Store$/i })).toHaveAttribute('href', '/home');
    expect(
      screen.getAllByRole('link', { name: /^Enter Storefront$/i }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('link', { name: /View All Collections/i })).toHaveAttribute(
      'href',
      '/products',
    );
  });

  it('links live hero product card to detail page and initializes kinetic scroll attributes cleanly', () => {
    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: {
        items: [
          {
            id: 'prod-2',
            category_id: 'cat-1',
            name: 'Kemeja Linen Natural',
            slug: 'kemeja-linen-natural',
            description: 'Ringan dan bersih',
            price: 195000,
            condition: 'good',
            brand: 'Uniqlo',
            size: 'M',
            color: 'Cream',
            material: 'Linen',
            measurements: null,
            publication_status: 'published',
            availability_status: 'available',
            is_featured: false,
            published_at: '2026-11-29T00:00:00Z',
            created_at: '2026-11-29T00:00:00Z',
            updated_at: '2026-11-29T00:00:00Z',
            category: { id: 'cat-1', name: 'Atasan', slug: 'atasan', is_active: true },
            product_images: [
              {
                id: 'img-2',
                product_id: 'prod-2',
                storage_path: 'https://example.com/linen.webp',
                alt_text: 'Kemeja Linen Natural',
                sort_order: 0,
                is_cover: true,
                created_at: '2026-11-29T00:00:00Z',
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        pageSize: 8,
        totalPages: 1,
      },
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    const { container } = renderLanding();

    const manifesto = container.querySelector('#manifesto');
    const footer = container.querySelector('footer');
    expect(manifesto?.className).toContain('bg-[#FAF9F7]');
    expect(manifesto?.className).toContain('dark:bg-[#0B0B0D]');
    expect(footer?.className).toContain('bg-[#FAF9F7]');
    expect(footer?.className).toContain('dark:bg-[#0B0B0D]');
    // Hero eyebrow badge removed
    expect(container.querySelector('header .rounded-full')).toBeNull();

    const productLinks = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href') === '/products/kemeja-linen-natural');
    // Live product linked in unified 12-card morphing deck and Atelier Specimen CTA
    expect(productLinks.length).toBeGreaterThanOrEqual(2);
  });
});
