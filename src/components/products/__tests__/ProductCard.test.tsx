import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from '@/components/products/ProductCard';
import type { ProductWithRelations } from '@/types/database';

const sampleProduct: ProductWithRelations = {
  id: 'p-1',
  category_id: 'c-1',
  name: 'Jaket Denim Vintage',
  slug: 'jaket-denim-vintage',
  description: 'Denim tebal warna indigo.',
  price: 275000,
  condition: 'like_new',
  brand: 'Levi’s',
  size: 'M',
  color: 'Indigo',
  material: 'Denim',
  measurements: null,
  publication_status: 'published',
  availability_status: 'reserved',
  is_featured: true,
  published_at: '2026-11-25T00:00:00Z',
  created_at: '2026-11-25T00:00:00Z',
  updated_at: '2026-11-25T00:00:00Z',
  category: { id: 'c-1', name: 'Luaran', slug: 'luaran', is_active: true },
  product_images: [],
};

describe('ProductCard', () => {
  it('renders product name, formatted price, condition, and text availability status', () => {
    render(
      <MemoryRouter>
        <ProductCard product={sampleProduct} />
      </MemoryRouter>,
    );

    expect(screen.getByText('Jaket Denim Vintage')).toBeInTheDocument();
    expect(screen.getByText(/275\.000/)).toBeInTheDocument();
    expect(screen.getByText('Seperti Baru')).toBeInTheDocument();
    expect(screen.getByText('Dipesan')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/products/jaket-denim-vintage');
  });
});
