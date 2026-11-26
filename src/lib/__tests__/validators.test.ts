import { describe, expect, it } from 'vitest';
import {
  MAX_IMAGE_SIZE_BYTES,
  productFormSchema,
  storeSettingsSchema,
  validateImageFile,
} from '@/lib/validators/schemas';

describe('validators', () => {
  it('validates product payload correctly', () => {
    const valid = productFormSchema.safeParse({
      name: 'Kemeja Linen Putih',
      slug: 'kemeja-linen-putih',
      category_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
      price: 125000,
      condition: 'like_new',
      description: 'Bahan linen adem, kondisi sangat terawat tanpa noda.',
      publication_status: 'published',
      availability_status: 'available',
      is_featured: false,
    });
    expect(valid.success).toBe(true);

    const invalidPrice = productFormSchema.safeParse({
      name: 'Kemeja Linen Putih',
      slug: 'INVALID SLUG!',
      category_id: 'not-a-uuid',
      price: -100,
      condition: 'like_new',
      description: 'Pendek',
      publication_status: 'published',
      availability_status: 'available',
    });
    expect(invalidPrice.success).toBe(false);
  });

  it('normalizes and validates store settings WhatsApp number', () => {
    const parsed = storeSettingsSchema.safeParse({
      store_name: 'AURE',
      short_description: 'CURATED PRELOVED GOODS.',
      whatsapp_number: '0812-9988-7766',
      instagram_url: 'https://instagram.com/aure',
      tiktok_url: '',
      contact_email: 'halo@aure.id',
      location_label: 'Jakarta',
      show_sold_products: true,
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.whatsapp_number).toBe('6281299887766');
    }
  });

  it('rejects non-image files and oversized images (AT-12)', () => {
    const pdfFile = new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(pdfFile).valid).toBe(false);

    const validWebp = new File(['img'], 'shirt.webp', { type: 'image/webp' });
    expect(validateImageFile(validWebp).valid).toBe(true);

    const bigFile = new File([new Uint8Array(MAX_IMAGE_SIZE_BYTES + 1)], 'huge.jpg', {
      type: 'image/jpeg',
    });
    expect(validateImageFile(bigFile).valid).toBe(false);
  });
});
