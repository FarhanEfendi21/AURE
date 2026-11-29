import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../og-product';

describe('api/og-product GET handler', () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.VITE_SUPABASE_URL = 'https://demo.supabase.co';
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'anon-key';
    delete process.env.VITE_SITE_URL;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('returns OpenGraph HTML with formatted price and cover image for published product', async () => {
    globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes('/rest/v1/products')) {
        return new Response(
          JSON.stringify([
            {
              name: 'Jaket Denim Vintage',
              slug: 'jaket-denim-vintage',
              description: 'Selvedge tebal, warna biru pudar alami tanpa minus.',
              price: 275000,
              condition: 'like_new',
              availability_status: 'available',
              size: 'M',
              brand: 'Levi’s',
              product_images: [
                {
                  storage_path: 'jaket-denim/detail.webp',
                  alt_text: 'Detail kancing',
                  is_cover: false,
                  sort_order: 0,
                  created_at: '2026-11-25T00:00:00Z',
                },
                {
                  storage_path: 'jaket-denim/cover.webp',
                  alt_text: 'Jaket Denim Tampak Depan',
                  is_cover: true,
                  sort_order: 2,
                  created_at: '2026-11-25T00:01:00Z',
                },
              ],
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      return new Response(
        JSON.stringify([{ store_name: 'AURE', short_description: 'Curated Preloved Goods' }]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as unknown as typeof fetch;

    const req = new Request('https://aure.vercel.app/api/og-product?slug=jaket-denim-vintage', {
      headers: {
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'aure.vercel.app',
      },
    });

    const res = await GET(req);
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');
    expect(res.headers.get('Cache-Control')).toContain('s-maxage=300');
    expect(html).toContain(
      '<meta property="og:title" content="Jaket Denim Vintage (Rp\u00a0275.000) — AURE" />',
    );
    expect(html).toContain(
      'Tersedia · Kondisi Seperti Baru · Ukuran M · Levi’s — Selvedge tebal, warna biru pudar alami tanpa minus.',
    );
    expect(html).toContain(
      '<meta property="og:image" content="https://demo.supabase.co/storage/v1/object/public/product-images/jaket-denim/cover.webp" />',
    );
    expect(html).toContain(
      '<meta property="og:url" content="https://aure.vercel.app/products/jaket-denim-vintage" />',
    );
    expect(html).not.toContain('http-equiv="refresh"');

    // Also supports direct /products/<slug> pathnames
    const pathRes = await GET(new Request('https://aure.vercel.app/products/jaket-denim-vintage'));
    expect(pathRes.status).toBe(200);
  });

  it('escapes HTML special characters in product title and description to prevent XSS', async () => {
    globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.includes('/rest/v1/products')) {
        return new Response(
          JSON.stringify([
            {
              name: 'Kemeja "Classic" <script>alert(1)</script>',
              slug: 'kemeja-classic',
              description: 'Bahan <img src=x onerror=alert(2)> nyaman & adem.',
              price: 120000,
              condition: 'good',
              availability_status: 'reserved',
              size: null,
              brand: null,
              product_images: [],
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify([]), { status: 200 });
    }) as unknown as typeof fetch;

    const res = await GET(new Request('https://aure.vercel.app/api/og-product?slug=kemeja-classic'));
    const html = await res.text();

    expect(res.status).toBe(200);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&quot;Classic&quot;');
    expect(html).toContain('&lt;img src=x onerror=alert(2)&gt;');
  });

  it('returns 404 with store fallback metadata when product is missing or slug invalid', async () => {
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify([]), { status: 200 })) as unknown as typeof fetch;

    const missingRes = await GET(
      new Request('https://aure.vercel.app/api/og-product?slug=tidak-ada'),
    );
    const missingHtml = await missingRes.text();
    expect(missingRes.status).toBe(404);
    expect(missingHtml).toContain(
      '<meta property="og:image" content="https://aure.vercel.app/icons/icon-512.png" />',
    );
    expect(missingHtml).toContain('<meta property="og:type" content="website" />');

    const invalidRes = await GET(
      new Request('https://aure.vercel.app/api/og-product?slug=../etc/passwd'),
    );
    expect(invalidRes.status).toBe(404);
  });
});
