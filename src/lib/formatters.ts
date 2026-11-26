import { translate, type Locale } from '@/lib/i18n/translations';
import type {
  AvailabilityStatus,
  ProductCondition,
  ProductImage,
  PublicationStatus,
} from '@/types/database';

const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const dateFormatters: Record<Locale, Intl.DateTimeFormat> = {
  id: new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }),
  en: new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }),
};

const dateTimeFormatters: Record<Locale, Intl.DateTimeFormat> = {
  id: new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }),
  en: new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }),
};

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return idrFormatter.format(safe);
}

export function formatDateJakarta(
  iso: string | null | undefined,
  withTime = false,
  locale: Locale = 'id',
): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return withTime
    ? `${dateTimeFormatters[locale].format(parsed)} WIB`
    : dateFormatters[locale].format(parsed);
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function isValidWhatsAppNumber(normalized: string): boolean {
  return /^[1-9][0-9]{7,14}$/.test(normalized);
}

export interface WhatsAppProductMessageInput {
  whatsappNumber: string;
  productName: string;
  price: number;
  productUrl: string;
  availabilityStatus?: AvailabilityStatus;
  locale?: Locale;
}

export function buildWhatsAppProductUrl({
  whatsappNumber,
  productName,
  price,
  productUrl,
  availabilityStatus = 'available',
  locale = 'id',
}: WhatsAppProductMessageInput): string {
  const normalized = normalizeWhatsAppNumber(whatsappNumber);
  if (!isValidWhatsAppNumber(normalized)) return '';

  const formattedPrice = formatRupiah(price);

  if (locale === 'en') {
    let intro = `Hi, I'm interested in *${productName}* (${formattedPrice}). Is it still available?`;
    if (availabilityStatus === 'reserved') {
      intro = `Hi, I saw that *${productName}* (${formattedPrice}) is currently Reserved. Could you let me know if it becomes available again?`;
    } else if (availabilityStatus === 'sold') {
      intro = `Hi, do you have any similar pieces to *${productName}* (${formattedPrice})?`;
    }
    const text = `${intro}\n\nProduct link: ${productUrl}`;
    return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
  }

  let intro = `Halo, saya tertarik dengan produk *${productName}* (${formattedPrice}). Apakah masih tersedia?`;

  if (availabilityStatus === 'reserved') {
    intro = `Halo, saya lihat produk *${productName}* (${formattedPrice}) sedang berstatus Dipesan. Jika batal, boleh kabari saya ya?`;
  } else if (availabilityStatus === 'sold') {
    intro = `Halo, apakah ada produk serupa dengan *${productName}* (${formattedPrice})?`;
  }

  const text = `${intro}\n\nTautan produk: ${productUrl}`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function buildWhatsAppGeneralUrl(
  whatsappNumber: string,
  storeName: string,
  locale: Locale = 'id',
): string {
  const normalized = normalizeWhatsAppNumber(whatsappNumber);
  if (!isValidWhatsAppNumber(normalized)) return '';
  const text =
    locale === 'en'
      ? `Hi ${storeName}, I would like to ask about your curated preloved collection.`
      : `Halo ${storeName}, saya ingin bertanya mengenai koleksi preloved.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

export function getConditionLabel(condition: ProductCondition, locale: Locale = 'id'): string {
  return translate(locale, `condition.${condition}`);
}

export function getConditionDescription(condition: ProductCondition, locale: Locale = 'id'): string {
  return translate(locale, `conditionDesc.${condition}`);
}

export function getAvailabilityLabel(status: AvailabilityStatus, locale: Locale = 'id'): string {
  return translate(locale, `availability.${status}`);
}

export function getPublicationLabel(status: PublicationStatus, locale: Locale = 'id'): string {
  return translate(locale, `publication.${status}`);
}

// Backward-compatible Indonesian maps
export const CONDITION_LABELS: Record<ProductCondition, string> = {
  like_new: 'Seperti Baru',
  good: 'Bagus',
  fair: 'Layak Pakai',
};

export const CONDITION_DESCRIPTIONS: Record<ProductCondition, string> = {
  like_new: 'Pemakaian sangat minim, tidak ada kerusakan berarti.',
  good: 'Ada tanda pemakaian wajar, fungsi dan tampilan tetap baik.',
  fair: 'Terdapat bekas pemakaian atau minus yang dijelaskan pada deskripsi dan foto.',
};

export const AVAILABILITY_LABELS: Record<AvailabilityStatus, string> = {
  available: 'Tersedia',
  reserved: 'Dipesan',
  sold: 'Terjual',
};

export const PUBLICATION_LABELS: Record<PublicationStatus, string> = {
  draft: 'Draf',
  published: 'Dipublikasikan',
  archived: 'Diarsipkan',
};

export function getSortedProductImages(images: ProductImage[] | null | undefined): ProductImage[] {
  if (!images || images.length === 0) return [];
  return [...images].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.created_at.localeCompare(b.created_at);
  });
}

export function getCoverProductImage(images: ProductImage[] | null | undefined): ProductImage | null {
  const sorted = getSortedProductImages(images);
  if (sorted.length === 0) return null;
  return sorted.find((img) => img.is_cover) ?? sorted[0] ?? null;
}

export function getCanonicalOrigin(): string {
  const configured = (import.meta.env.VITE_SITE_URL as string | undefined)?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}
