import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import * as StoreData from '@/hooks/useStoreData';
import type { ProductWithRelations } from '@/types/database';

const sampleAdminProduct: ProductWithRelations = {
  id: 'p-admin-1',
  category_id: 'c1',
  name: 'Jaket Denim Vintage',
  slug: 'jaket-denim-vintage',
  description: 'Kondisi bagus.',
  price: 210000,
  condition: 'good',
  brand: 'Levis',
  size: 'L',
  color: 'Biru',
  material: 'Denim',
  measurements: null,
  publication_status: 'draft',
  availability_status: 'reserved',
  is_featured: false,
  published_at: null,
  created_at: '2026-11-26T00:00:00Z',
  updated_at: '2026-11-26T00:00:00Z',
  category: { id: 'c1', name: 'Luaran', slug: 'luaran', is_active: true },
  product_images: [],
};

describe('AdminProductsPage URL sync & search debounce', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('hydrates filters from URL query params and debounces search updates by 300ms', () => {
    vi.useFakeTimers();

    vi.spyOn(StoreData, 'useAdminCategories').mockReturnValue({
      data: [{ id: 'c1', name: 'Luaran', slug: 'luaran', description: null, sort_order: 1, is_active: true, created_at: '', updated_at: '' }],
    } as unknown as ReturnType<typeof StoreData.useAdminCategories>);

    const adminProductsSpy = vi.spyOn(StoreData, 'useAdminProducts').mockReturnValue({
      data: {
        items: [sampleAdminProduct],
        total: 1,
        page: 2,
        pageSize: 15,
        totalPages: 2,
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof StoreData.useAdminProducts>);

    vi.spyOn(StoreData, 'useQuickUpdateProductStatus').mockReturnValue({
      isPending: false,
      mutateAsync: vi.fn(),
    } as unknown as ReturnType<typeof StoreData.useQuickUpdateProductStatus>);

    render(
      <MemoryRouter initialEntries={['/admin/products?pub=draft&status=reserved&page=2']}>
        <Routes>
          <Route path="/admin/products" element={<AdminProductsPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(adminProductsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        publicationStatus: 'draft',
        availabilityStatus: 'reserved',
        page: 2,
        search: undefined,
      }),
    );

    const searchInput = screen.getByPlaceholderText(/Cari nama, slug, atau merek/i);
    fireEvent.change(searchInput, { target: { value: 'Levis' } });

    // Before 300ms debounce expires, URL query param `q` has not updated yet
    expect(adminProductsSpy).not.toHaveBeenCalledWith(
      expect.objectContaining({ search: 'Levis' }),
    );

    act(() => {
      vi.advanceTimersByTime(300);
    });

    // After 300ms debounce, search updates and page resets to 1
    expect(adminProductsSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: 'Levis',
        publicationStatus: 'draft',
        availabilityStatus: 'reserved',
        page: 1,
      }),
    );
  });
});
