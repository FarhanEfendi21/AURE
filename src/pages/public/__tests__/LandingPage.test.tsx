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

  it('cycles available products smoothly in the Act 3 minimalist specimen slider and excludes sold items', async () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: {
        items: [
          {
            id: 'prod-a',
            category_id: 'cat-1',
            name: 'FOG T-Shirt',
            slug: 'fog-t-shirt',
            description: 'Bersih',
            price: 50000,
            condition: 'like_new',
            brand: 'FOG',
            size: 'L',
            color: 'Charcoal',
            material: 'Cotton',
            measurements: null,
            publication_status: 'published',
            availability_status: 'available',
            is_featured: true,
            published_at: '2026-11-30T00:00:00Z',
            created_at: '2026-11-30T00:00:00Z',
            updated_at: '2026-11-30T00:00:00Z',
            category: { id: 'cat-1', name: 'Atasan', slug: 'atasan', is_active: true },
            product_images: [
              {
                id: 'img-a',
                product_id: 'prod-a',
                storage_path: 'https://example.com/fog.webp',
                alt_text: 'FOG T-Shirt',
                sort_order: 0,
                is_cover: true,
                created_at: '2026-11-30T00:00:00Z',
              },
            ],
          },
          {
            id: 'prod-b',
            category_id: 'cat-1',
            name: 'Knit Cardigan Cream',
            slug: 'knit-cardigan-cream',
            description: 'Halus',
            price: 180000,
            condition: 'good',
            brand: 'COS',
            size: 'M',
            color: 'Cream',
            material: 'Wool',
            measurements: null,
            publication_status: 'published',
            availability_status: 'available',
            is_featured: false,
            published_at: '2026-11-29T00:00:00Z',
            created_at: '2026-11-29T00:00:00Z',
            updated_at: '2026-11-29T00:00:00Z',
            category: { id: 'cat-1', name: 'Luaran', slug: 'luaran', is_active: true },
            product_images: [
              {
                id: 'img-b',
                product_id: 'prod-b',
                storage_path: 'https://example.com/cardigan.webp',
                alt_text: 'Knit Cardigan Cream',
                sort_order: 0,
                is_cover: true,
                created_at: '2026-11-29T00:00:00Z',
              },
            ],
          },
          {
            id: 'prod-sold',
            category_id: 'cat-1',
            name: 'Archived Sold Coat',
            slug: 'archived-sold-coat',
            description: 'Terjual',
            price: 320000,
            condition: 'good',
            brand: 'Zara',
            size: 'L',
            color: 'Black',
            material: 'Wool',
            measurements: null,
            publication_status: 'published',
            availability_status: 'sold',
            is_featured: false,
            published_at: '2026-11-28T00:00:00Z',
            created_at: '2026-11-28T00:00:00Z',
            updated_at: '2026-11-28T00:00:00Z',
            category: { id: 'cat-1', name: 'Luaran', slug: 'luaran', is_active: true },
            product_images: [
              {
                id: 'img-sold',
                product_id: 'prod-sold',
                storage_path: 'https://example.com/sold.webp',
                alt_text: 'Archived Sold Coat',
                sort_order: 0,
                is_cover: true,
                created_at: '2026-11-28T00:00:00Z',
              },
            ],
          },
        ],
        total: 3,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      },
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    const user = userEvent.setup();
    renderLanding();
    await user.click(screen.getByRole('button', { name: /Jeda animasi/i }));

    const detailLink = screen.getByRole('link', { name: /Lihat detail produk/i });
    expect(detailLink).toHaveAttribute('href', '/products/fog-t-shirt');

    // Only available products are included in the minimalist indicator rail (sold item excluded)
    expect(screen.getByRole('button', { name: 'FOG T-Shirt' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Knit Cardigan Cream' })).not.toHaveAttribute('aria-current');
    expect(screen.queryByRole('button', { name: 'Archived Sold Coat' })).toBeNull();

    // Advance via next chevron -> updates detail link and wraps cleanly on second click
    await user.click(screen.getByRole('button', { name: 'Berikutnya' }));
    expect(detailLink).toHaveAttribute('href', '/products/knit-cardigan-cream');
    expect(screen.getByRole('button', { name: 'Knit Cardigan Cream' })).toHaveAttribute(
      'aria-current',
      'true',
    );

    await user.click(screen.getByRole('button', { name: 'Sebelumnya' }));
    expect(detailLink).toHaveAttribute('href', '/products/fog-t-shirt');
  });

  it('renders loading, error with retry, and honest empty states without fabricated archive cards', async () => {
    const refetch = vi.fn();

    // Loading state
    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch,
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    const { unmount } = renderLanding();
    expect(screen.getAllByRole('status').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByAltText(/AURE Archive/i)).toBeNull();
    unmount();

    // Error state with working retry action
    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch,
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    const user = userEvent.setup();
    const errView = renderLanding();
    expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(1);
    await new Promise((resolve) => window.requestAnimationFrame(() => resolve(undefined)));
    await user.click(screen.getAllByRole('button', { name: /Coba lagi/i })[0]);
    expect(refetch).toHaveBeenCalledTimes(1);
    errView.unmount();

    // Empty state without fake archive SVGs
    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: { items: [], total: 0, page: 1, pageSize: 12, totalPages: 1 },
      isLoading: false,
      isError: false,
      refetch,
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    renderLanding();
    expect(screen.getAllByText(/Belum ada koleksi aktif/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByAltText(/AURE Archive/i)).toBeNull();
  });

  it('supports mobile menu with Escape focus restore, pause-motion toggle, valid landmarks, and hero image attributes', async () => {
    vi.spyOn(StoreData, 'usePublicProducts').mockReturnValue({
      data: {
        items: [
          {
            id: 'prod-hero',
            category_id: 'cat-1',
            name: 'Overshirt Katun',
            slug: 'overshirt-katun',
            description: 'Bersih',
            price: 210000,
            condition: 'like_new',
            brand: 'MUJI',
            size: 'M',
            color: 'Olive',
            material: 'Cotton',
            measurements: null,
            publication_status: 'published',
            availability_status: 'available',
            is_featured: true,
            published_at: '2026-12-01T00:00:00Z',
            created_at: '2026-12-01T00:00:00Z',
            updated_at: '2026-12-01T00:00:00Z',
            category: { id: 'cat-1', name: 'Luaran', slug: 'luaran', is_active: true },
            product_images: [
              {
                id: 'img-hero',
                product_id: 'prod-hero',
                storage_path: 'https://example.com/overshirt.webp',
                alt_text: 'Overshirt Katun',
                sort_order: 0,
                is_cover: true,
                created_at: '2026-12-01T00:00:00Z',
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof StoreData.usePublicProducts>);

    const user = userEvent.setup();
    const { container } = renderLanding();

    // No em dash in rendered copy or title
    expect(container.textContent).not.toContain('—');
    expect(document.title).not.toContain('—');

    // Valid landmarks & HTML semantics: footer outside main, no div inside h1
    const mainEl = container.querySelector('main');
    const footerEl = container.querySelector('footer');
    expect(mainEl).not.toBeNull();
    expect(footerEl).not.toBeNull();
    expect(mainEl?.contains(footerEl)).toBe(false);
    expect(container.querySelector('h1 div')).toBeNull();

    // Hero image carries intrinsic dimensions and high fetchpriority
    const heroImg = screen.getAllByAltText('Overshirt Katun')[0];
    expect(heroImg).toHaveAttribute('width', '480');
    expect(heroImg).toHaveAttribute('height', '600');
    expect(heroImg.getAttribute('fetchpriority')).toBe('high');

    // Mobile menu opens, shows links, closes on Escape, and restores focus
    const menuBtn = screen.getByRole('button', { name: 'Menu' });
    await user.click(menuBtn);
    expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('landing-mobile-menu')).not.toBeNull();

    await user.keyboard('{Escape}');
    expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('landing-mobile-menu')).toBeNull();
    expect(document.activeElement).toBe(menuBtn);

    // Pause motion control toggles data-motion-paused and un-inerts sections
    const pauseBtn = screen.getByRole('button', { name: /Jeda animasi/i });
    await user.click(pauseBtn);
    expect(container.querySelector('[data-motion-paused="true"]')).not.toBeNull();
    expect(document.getElementById('curation')?.hasAttribute('inert')).toBe(false);
    expect(document.getElementById('showcase')?.hasAttribute('inert')).toBe(false);

    // R-08: Act 2 secondary CTA has no redundant arrow icon; R-12: shelf cards rest flat until hover/focus
    const curationSection = document.getElementById('curation');
    const curationCta = curationSection?.querySelector('a[href="/products"]');
    expect(curationCta).not.toBeNull();
    expect(curationCta?.querySelector('svg')).toBeNull();

    const shelfCardSurface = container.querySelector('a[href="/products/overshirt-katun"] > div');
    expect(shelfCardSurface?.className).toContain('shadow-none');
    expect(shelfCardSurface?.className).toContain('group-hover:shadow-');
  });
});
