import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { optimizeProductImage } from '@/lib/image-optimizer';
import { sanitizeSearchTerm } from '@/services/products.service';

const repoRoot = resolve(__dirname, '../../..');

describe('Security Package 1 — CSP/HSTS, PostgREST search sanitizer, and EXIF stripping', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces strict CSP without unsafe-inline/unsafe-eval scripts and HSTS in vercel.json + external theme-init.js', () => {
    const indexHtml = readFileSync(resolve(repoRoot, 'index.html'), 'utf8');
    expect(indexHtml).toContain('<script src="/theme-init.js"></script>');
    // Ensure no inline script blocks remain in index.html (only external src scripts allowed by CSP)
    const scriptTags = indexHtml.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
    for (const tag of scriptTags) {
      expect(tag).toMatch(/\bsrc="/i);
    }

    const themeInitJs = readFileSync(resolve(repoRoot, 'public/theme-init.js'), 'utf8');
    expect(themeInitJs).toContain("localStorage.getItem('aure-theme')");

    const vercelConfig = JSON.parse(readFileSync(resolve(repoRoot, 'vercel.json'), 'utf8')) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const globalHeaders = vercelConfig.headers.find((h) => h.source === '/(.*)')?.headers ?? [];
    const csp = globalHeaders.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
    const hsts = globalHeaders.find((h) => h.key === 'Strict-Transport-Security')?.value ?? '';

    expect(csp).toContain("default-src 'self'");
    const scriptSrc = csp.split(';').find((d) => d.trim().startsWith('script-src')) ?? '';
    expect(scriptSrc).toContain("'self'");
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(hsts).toContain('max-age=63072000');
  });

  it('strips PostgREST .or() operators and ILIKE wildcards in sanitizeSearchTerm', () => {
    expect(sanitizeSearchTerm('kemeja,brand.eq.secret')).toBe('kemeja brand eq secret');
    expect(sanitizeSearchTerm('100%_asli\\test*(baru)')).toBe('100 asli test baru');
    expect(sanitizeSearchTerm('...,,,%%%___***\\\\')).toBe('');
    expect(sanitizeSearchTerm('a'.repeat(120)).length).toBe(80);
  });

  it('re-encodes small WebP and compact JPEGs through Canvas so EXIF/GPS metadata is always stripped', async () => {
    const origImage = globalThis.Image;
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;

    URL.createObjectURL = vi.fn(() => 'blob:mock-photo');
    URL.revokeObjectURL = vi.fn();

    class MockImage {
      width = 800;
      height = 1000;
      onload: (() => void) | null = null;
      onerror: ((err: unknown) => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    globalThis.Image = MockImage as unknown as typeof Image;

    const drawImageSpy = vi.fn();
    const toBlobSpy = vi
      .fn()
      .mockImplementation((cb: (b: Blob | null) => void, mime: string, quality: number) => {
        // Simulate first pass larger than input (200 bytes > 100 bytes), compact pass 90 bytes
        const size = quality < 0.8 ? 90 : 200;
        cb(new Blob([new Uint8Array(size)], { type: mime }));
      });

    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName.toLowerCase() === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => ({ drawImage: drawImageSpy }),
          toBlob: toBlobSpy,
        } as unknown as HTMLCanvasElement;
      }
      return origCreateElement(tagName);
    });

    try {
      // 1. Small <=350KB WebP still passes through Canvas to strip EXIF
      const smallWebpWithExif = new File([new Uint8Array(100)], 'studio-gps.webp', {
        type: 'image/webp',
      });
      const sanitized = await optimizeProductImage(smallWebpWithExif);

      expect(drawImageSpy).toHaveBeenCalledTimes(1);
      expect(toBlobSpy).toHaveBeenCalledTimes(2); // Retried at compact quality instead of returning raw file
      expect(sanitized).not.toBe(smallWebpWithExif);
      expect(sanitized.type).toBe('image/webp');
      expect(sanitized.size).toBe(90);
    } finally {
      globalThis.Image = origImage;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });
});
