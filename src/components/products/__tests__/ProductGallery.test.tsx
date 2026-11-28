import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductGallery } from '@/components/products/ProductGallery';
import type { ProductImage } from '@/types/database';

const mockImages: ProductImage[] = [
  {
    id: 'img-1',
    product_id: 'p1',
    storage_path: 'https://example.com/detail-1.webp',
    alt_text: 'Tampak samping',
    sort_order: 0,
    is_cover: false,
    created_at: '2026-11-26T00:00:00Z',
  },
  {
    id: 'img-2',
    product_id: 'p1',
    storage_path: 'https://example.com/cover.webp',
    alt_text: 'Tampak depan cover',
    sort_order: 1,
    is_cover: true,
    created_at: '2026-11-26T00:01:00Z',
  },
];

describe('ProductGallery swipe & lightbox zoom', () => {
  it('promotes cover photo first, advances on horizontal swipe, and opens 2x zoom lightbox', async () => {
    const user = userEvent.setup();
    render(<ProductGallery images={mockImages} productName="Blazer Linen" />);

    // Cover image (img-2) is promoted to slot 1 / 2
    expect(screen.getByAltText('Tampak depan cover')).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    // Horizontal touch swipe left advances to 2 / 2
    const mainImg = screen.getByAltText('Tampak depan cover');
    const stage = mainImg.parentElement!;
    fireEvent.touchStart(stage, { touches: [{ clientX: 220, clientY: 200 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 120, clientY: 205 }] });

    expect(screen.getByAltText('Tampak samping')).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    // Open lightbox via enlarge button and toggle 2x zoom
    await user.click(screen.getByRole('button', { name: /Perbesar foto produk/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const zoomToggle = screen.getByRole('button', { name: /Perbesar 2x/i });
    expect(zoomToggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(zoomToggle);
    expect(screen.getByRole('button', { name: /Ukuran normal/i })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
