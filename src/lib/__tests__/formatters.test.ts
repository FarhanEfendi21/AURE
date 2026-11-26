import { describe, expect, it } from 'vitest';
import {
  buildWhatsAppProductUrl,
  formatDateJakarta,
  formatRupiah,
  getCoverProductImage,
  getSortedProductImages,
  isValidWhatsAppNumber,
  normalizeWhatsAppNumber,
  slugify,
} from '@/lib/formatters';
import type { ProductImage } from '@/types/database';

describe('formatters', () => {
  it('formats integer IDR prices cleanly', () => {
    const formatted = formatRupiah(125000);
    expect(formatted).toContain('125.000');
    expect(formatted).toMatch(/Rp/);
    expect(formatRupiah(-50)).toContain('0');
  });

  it('generates clean lowercase hyphen slugs', () => {
    expect(slugify('Kemeja Linen Putih — Uniqlo!')).toBe('kemeja-linen-putih-uniqlo');
    expect(slugify('  Café Dress   Size M  ')).toBe('cafe-dress-size-m');
  });

  it('normalizes Indonesian and international WhatsApp numbers', () => {
    expect(normalizeWhatsAppNumber('0812-3456-7890')).toBe('6281234567890');
    expect(normalizeWhatsAppNumber('+62 812 3456 7890')).toBe('6281234567890');
    expect(isValidWhatsAppNumber('6281234567890')).toBe(true);
    expect(isValidWhatsAppNumber('0812')).toBe(false);
  });

  it('builds contextual wa.me URL with product name, price, and detail URL', () => {
    const url = buildWhatsAppProductUrl({
      whatsappNumber: '0812-3456-7890',
      productName: 'Blazer Wol Abu',
      price: 250000,
      productUrl: 'https://aure.example/products/blazer-wol-abu',
      availabilityStatus: 'available',
    });

    expect(url.startsWith('https://wa.me/6281234567890?text=')).toBe(true);
    const decoded = decodeURIComponent(url.split('?text=')[1]);
    expect(decoded).toContain('Blazer Wol Abu');
    expect(decoded).toContain('250.000');
    expect(decoded).toContain('https://aure.example/products/blazer-wol-abu');
  });

  it('adapts WhatsApp message for reserved and sold items', () => {
    const reservedUrl = buildWhatsAppProductUrl({
      whatsappNumber: '6281234567890',
      productName: 'Tas Kulit',
      price: 300000,
      productUrl: 'https://aure.example/products/tas-kulit',
      availabilityStatus: 'reserved',
    });
    expect(decodeURIComponent(reservedUrl)).toContain('Dipesan');

    const soldUrl = buildWhatsAppProductUrl({
      whatsappNumber: '6281234567890',
      productName: 'Tas Kulit',
      price: 300000,
      productUrl: 'https://aure.example/products/tas-kulit',
      availabilityStatus: 'sold',
    });
    expect(decodeURIComponent(soldUrl)).toContain('produk serupa');
  });

  it('formats timestamps in Asia/Jakarta timezone', () => {
    expect(formatDateJakarta('2026-11-25T10:00:00Z')).toContain('2026');
    expect(formatDateJakarta(null)).toBe('—');
  });

  it('selects cover image or falls back to lowest sort_order', () => {
    const images: ProductImage[] = [
      {
        id: '2',
        product_id: 'p1',
        storage_path: 'products/p1/b.webp',
        alt_text: 'B',
        sort_order: 2,
        is_cover: false,
        created_at: '2026-01-02T00:00:00Z',
      },
      {
        id: '1',
        product_id: 'p1',
        storage_path: 'products/p1/a.webp',
        alt_text: 'A',
        sort_order: 1,
        is_cover: false,
        created_at: '2026-01-01T00:00:00Z',
      },
    ];

    expect(getSortedProductImages(images).map((i) => i.id)).toEqual(['1', '2']);
    expect(getCoverProductImage(images)?.id).toBe('1');

    images[0].is_cover = true;
    expect(getCoverProductImage(images)?.id).toBe('2');
  });
});
