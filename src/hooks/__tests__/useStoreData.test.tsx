import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { queryKeys } from '@/lib/query-client';
import { useCategoryBySlug, usePublicProductBySlug } from '@/hooks/useStoreData';
import * as CategoriesService from '@/services/categories.service';
import * as ProductsService from '@/services/products.service';
import type { Category, PaginatedResult, ProductWithRelations } from '@/types/database';

const sampleCategory: Category = {
  id: 'cat-1',
  name: 'Tas',
  slug: 'tas',
  description: 'Koleksi tas terkurasi',
  sort_order: 1,
  is_active: true,
  created_at: '2026-11-26T00:00:00Z',
  updated_at: '2026-11-26T00:00:00Z',
};

const sampleProduct: ProductWithRelations = {
  id: 'prod-1',
  category_id: 'cat-1',
  name: 'Tas Kulit Cokelat',
  slug: 'tas-kulit-cokelat',
  description: 'Kulit asli terawat.',
  price: 275000,
  condition: 'like_new',
  brand: 'Fossil',
  size: 'Medium',
  color: 'Cokelat',
  material: 'Kulit',
  measurements: '28 x 20 cm',
  publication_status: 'published',
  availability_status: 'available',
  is_featured: true,
  published_at: '2026-11-26T00:00:00Z',
  created_at: '2026-11-26T00:00:00Z',
  updated_at: '2026-11-26T00:00:00Z',
  category: { id: 'cat-1', name: 'Tas', slug: 'tas', is_active: true },
  product_images: [],
};

describe('useStoreData cache placeholder hydration', () => {
  it('hydrates usePublicProductBySlug synchronously from cached public product lists', () => {
    vi.spyOn(ProductsService, 'fetchPublicProductBySlug').mockImplementation(
      () => new Promise(() => {}),
    );

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const cachedPage: PaginatedResult<ProductWithRelations> = {
      items: [sampleProduct],
      total: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    };
    qc.setQueryData(queryKeys.productsPublic({ sort: 'newest', page: 1 }), cachedPage);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => usePublicProductBySlug('tas-kulit-cokelat'), { wrapper });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data?.name).toBe('Tas Kulit Cokelat');
  });

  it('hydrates useCategoryBySlug synchronously from cached public categories', () => {
    vi.spyOn(CategoriesService, 'fetchCategoryBySlug').mockImplementation(
      () => new Promise(() => {}),
    );

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    qc.setQueryData(queryKeys.categoriesPublic, [sampleCategory]);

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useCategoryBySlug('tas'), { wrapper });
    expect(result.current.isLoading).toBe(false);
    expect(result.current.data?.name).toBe('Tas');
  });
});
