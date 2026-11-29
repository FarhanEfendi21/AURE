const PRODUCT_IMAGES_BUCKET = 'product-images';
const DEFAULT_STORE_NAME = 'AURE';
const DEFAULT_STORE_DESCRIPTION =
  'Curated Preloved Goods — temukan barang preloved pilihan dengan kondisi transparan dan informasi lengkap.';
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

const AVAILABILITY_LABELS: Record<string, string> = {
  available: 'Tersedia',
  reserved: 'Dipesan',
  sold: 'Terjual',
};

const CONDITION_LABELS: Record<string, string> = {
  like_new: 'Seperti Baru',
  good: 'Bagus',
  fair: 'Layak Pakai',
};

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

interface ProductImageRow {
  storage_path: string;
  alt_text: string | null;
  is_cover: boolean;
  sort_order: number;
  created_at: string;
}

interface ProductRow {
  name: string;
  slug: string;
  description: string;
  price: number;
  condition: string;
  availability_status: string;
  size: string | null;
  brand: string | null;
  product_images?: ProductImageRow[];
}

interface StoreSettingsRow {
  store_name: string | null;
  short_description: string | null;
}

function readEnv(key: string): string | undefined {
  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[
    key
  ];
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function extractProductSlug(request: Request): string {
  const url = new URL(request.url);
  const querySlug = url.searchParams.get('slug')?.trim();
  if (querySlug) {
    return querySlug;
  }

  const pathMatch = url.pathname.match(/^\/products\/([^/?#]+)/);
  if (!pathMatch) return '';

  try {
    return decodeURIComponent(pathMatch[1]).trim();
  } catch {
    return '';
  }
}

export function isValidSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= 160 && SLUG_PATTERN.test(slug);
}

function resolveSiteOrigin(request: Request): string {
  const configured = (readEnv('VITE_SITE_URL') || '').trim().replace(/\/+$/, '');
  if (configured) return configured;

  const url = new URL(request.url);
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const forwardedProto =
    request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
    url.protocol.replace(/:$/, '') ||
    'https';

  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return url.origin;
}

function sortImagesCoverFirst(images: ProductImageRow[] | undefined): ProductImageRow[] {
  if (!images || images.length === 0) return [];
  return [...images].sort((a, b) => {
    if (a.is_cover !== b.is_cover) return a.is_cover ? -1 : 1;
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.created_at.localeCompare(b.created_at);
  });
}

function resolveImageUrl(storagePath: string, supabaseUrl: string, siteOrigin: string): string {
  if (!storagePath) return '';
  if (/^https?:\/\//i.test(storagePath)) return storagePath;
  if (storagePath.startsWith('/')) return `${siteOrigin}${storagePath}`;
  if (!supabaseUrl) return '';
  const encodedPath = storagePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${supabaseUrl}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${encodedPath}`;
}

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return idrFormatter.format(safe);
}

function collapseExcerpt(text: string, maxLength = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

export interface OgPageMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  imageUrl: string;
  imageAlt: string;
  storeName: string;
  ogType: 'product' | 'website';
  heading: string;
  priceLabel?: string;
}

export function buildOgHtml(meta: OgPageMetadata): string {
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const canonicalUrl = escapeHtml(meta.canonicalUrl);
  const imageUrl = escapeHtml(meta.imageUrl);
  const imageAlt = escapeHtml(meta.imageAlt);
  const storeName = escapeHtml(meta.storeName);
  const ogType = escapeHtml(meta.ogType);
  const heading = escapeHtml(meta.heading);
  const priceLine = meta.priceLabel
    ? `\n    <p>${escapeHtml(meta.priceLabel)}</p>`
    : '';

  return `<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${canonicalUrl}" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="${storeName}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta property="og:image:secure_url" content="${imageUrl}" />
    <meta property="og:image:alt" content="${imageAlt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${imageUrl}" />
  </head>
  <body>
    <main>
      <h1>${heading}</h1>${priceLine}
      <p>${description}</p>
      <p><a href="${canonicalUrl}">Lihat produk di ${storeName}</a></p>
    </main>
  </body>
</html>`;
}

function buildHtmlResponse(meta: OgPageMetadata, status: number): Response {
  return new Response(buildOgHtml(meta), {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600',
    },
  });
}

async function fetchJson<T>(url: string, supabaseKey: string): Promise<T | null> {
  const response = await fetch(url, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(4000),
  });
  if (!response.ok) {
    throw new Error(`Supabase REST request failed (${response.status})`);
  }
  return (await response.json()) as T;
}

export async function GET(request: Request): Promise<Response> {
  const siteOrigin = resolveSiteOrigin(request);
  const fallbackImage = `${siteOrigin}/icons/icon-512.png`;
  const slug = extractProductSlug(request);
  const canonicalUrl = slug
    ? `${siteOrigin}/products/${encodeURIComponent(slug)}`
    : `${siteOrigin}/products`;

  const fallbackMeta = (storeName = DEFAULT_STORE_NAME, description = DEFAULT_STORE_DESCRIPTION): OgPageMetadata => ({
    title: `${storeName} — CURATED PRELOVED GOODS`,
    description,
    canonicalUrl,
    imageUrl: fallbackImage,
    imageAlt: storeName,
    storeName,
    ogType: 'website',
    heading: storeName,
  });

  if (!isValidSlug(slug)) {
    return buildHtmlResponse(fallbackMeta(), 404);
  }

  const supabaseUrl = (readEnv('SUPABASE_URL') || readEnv('VITE_SUPABASE_URL') || '')
    .trim()
    .replace(/\/+$/, '');
  const supabaseKey = (
    readEnv('SUPABASE_PUBLISHABLE_KEY') ||
    readEnv('SUPABASE_ANON_KEY') ||
    readEnv('VITE_SUPABASE_PUBLISHABLE_KEY') ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    return buildHtmlResponse(fallbackMeta(), 200);
  }

  try {
    const productEndpoint =
      `${supabaseUrl}/rest/v1/products` +
      `?select=name,slug,description,price,condition,availability_status,size,brand,product_images(storage_path,alt_text,is_cover,sort_order,created_at)` +
      `&slug=eq.${encodeURIComponent(slug)}` +
      `&publication_status=eq.published` +
      `&limit=1`;

    const settingsEndpoint = `${supabaseUrl}/rest/v1/store_settings?select=store_name,short_description&limit=1`;

    const [products, settings] = await Promise.all([
      fetchJson<ProductRow[]>(productEndpoint, supabaseKey),
      fetchJson<StoreSettingsRow[]>(settingsEndpoint, supabaseKey).catch(() => null),
    ]);

    const storeName = settings?.[0]?.store_name?.trim() || DEFAULT_STORE_NAME;
    const storeDesc = settings?.[0]?.short_description?.trim() || DEFAULT_STORE_DESCRIPTION;
    const product = products?.[0];

    if (!product) {
      return buildHtmlResponse(fallbackMeta(storeName, storeDesc), 404);
    }

    const sortedImages = sortImagesCoverFirst(product.product_images);
    const coverImage = sortedImages[0];
    const resolvedCover = coverImage
      ? resolveImageUrl(coverImage.storage_path, supabaseUrl, siteOrigin)
      : '';
    const imageUrl = resolvedCover || fallbackImage;
    const imageAlt = coverImage?.alt_text?.trim() || product.name;

    const priceLabel = formatRupiah(product.price);
    const availabilityLabel =
      AVAILABILITY_LABELS[product.availability_status] ?? product.availability_status;
    const conditionLabel = CONDITION_LABELS[product.condition] ?? product.condition;

    const metaParts = [
      availabilityLabel,
      conditionLabel ? `Kondisi ${conditionLabel}` : null,
      product.size ? `Ukuran ${product.size}` : null,
      product.brand || null,
    ].filter(Boolean);

    const excerpt = collapseExcerpt(product.description || '');
    const description = excerpt
      ? `${metaParts.join(' · ')} — ${excerpt}`
      : metaParts.join(' · ') || storeDesc;

    return buildHtmlResponse(
      {
        title: `${product.name} (${priceLabel}) — ${storeName}`,
        description,
        canonicalUrl: `${siteOrigin}/products/${encodeURIComponent(product.slug)}`,
        imageUrl,
        imageAlt,
        storeName,
        ogType: 'product',
        heading: product.name,
        priceLabel,
      },
      200,
    );
  } catch (error) {
    console.error('[og-product]', error);
    return buildHtmlResponse(fallbackMeta(), 200);
  }
}
