import { z } from 'zod';
import { isValidWhatsAppNumber, normalizeWhatsAppNumber } from '@/lib/formatters';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (OD-07)
export const MAX_IMAGES_PER_PRODUCT = 8; // OD-06

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email wajib diisi.')
    .email('Masukkan alamat email yang valid.'),
  password: z
    .string()
    .min(6, 'Password minimal 6 karakter.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const resetPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email wajib diisi.')
    .email('Masukkan alamat email yang valid.'),
});

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const strongPasswordSchema = z
  .string()
  .min(8, 'Kata sandi minimal 8 karakter.')
  .max(72, 'Kata sandi maksimal 72 karakter.')
  .regex(/[A-Za-z]/, 'Kata sandi harus mengandung minimal 1 huruf.')
  .regex(/[0-9]/, 'Kata sandi harus mengandung minimal 1 angka.');

export const customerRegisterSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, 'Nama lengkap minimal 2 karakter.')
      .max(100, 'Nama lengkap maksimal 100 karakter.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Email wajib diisi.')
      .email('Masukkan alamat email yang valid.'),
    password: strongPasswordSchema,
    confirm_password: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Konfirmasi kata sandi tidak sama.',
    path: ['confirm_password'],
  });

export type CustomerRegisterValues = z.infer<typeof customerRegisterSchema>;

export const customerProfileSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, 'Nama lengkap minimal 2 karakter.')
      .max(100, 'Nama lengkap maksimal 100 karakter.'),
    confirm_full_name: z.string().trim().min(1, 'Konfirmasi nama wajib diisi.'),
  })
  .refine((data) => data.full_name === data.confirm_full_name, {
    message: 'Konfirmasi nama tidak sama.',
    path: ['confirm_full_name'],
  });

export type CustomerProfileValues = z.infer<typeof customerProfileSchema>;

export const newPasswordSchema = z
  .object({
    password: strongPasswordSchema,
    confirm_password: z.string().min(1, 'Konfirmasi kata sandi wajib diisi.'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Konfirmasi kata sandi tidak sama.',
    path: ['confirm_password'],
  });

export type NewPasswordValues = z.infer<typeof newPasswordSchema>;

/** Prevents open-redirect attacks on post-login return URLs. */
export function getSafeRedirectPath(raw: string | null | undefined, fallback = '/'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return fallback;
  }
  return trimmed;
}

export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama produk wajib diisi minimal 2 karakter.')
    .max(150, 'Nama produk maksimal 150 karakter.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug produk wajib diisi.')
    .max(180, 'Slug produk maksimal 180 karakter.')
    .regex(SLUG_REGEX, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).'),
  category_id: z
    .string()
    .uuid('Pilih kategori produk yang tersedia.'),
  price: z.coerce
    .number({ invalid_type_error: 'Masukkan harga dalam Rupiah yang valid.' })
    .int('Harga harus berupa angka bulat tanpa desimal.')
    .min(0, 'Harga tidak boleh negatif.')
    .max(999_999_999, 'Harga terlalu besar.'),
  condition: z.enum(['like_new', 'good', 'fair'], {
    errorMap: () => ({ message: 'Pilih kondisi barang.' }),
  }),
  description: z
    .string()
    .trim()
    .min(10, 'Deskripsi produk wajib diisi minimal 10 karakter.')
    .max(5000, 'Deskripsi maksimal 5000 karakter.'),
  brand: z.string().trim().max(100, 'Merek maksimal 100 karakter.').optional().or(z.literal('')),
  size: z.string().trim().max(60, 'Ukuran maksimal 60 karakter.').optional().or(z.literal('')),
  color: z.string().trim().max(60, 'Warna maksimal 60 karakter.').optional().or(z.literal('')),
  material: z.string().trim().max(120, 'Bahan maksimal 120 karakter.').optional().or(z.literal('')),
  measurements: z
    .string()
    .trim()
    .max(1000, 'Detail ukuran maksimal 1000 karakter.')
    .optional()
    .or(z.literal('')),
  publication_status: z.enum(['draft', 'published', 'archived']),
  availability_status: z.enum(['available', 'reserved', 'sold']),
  is_featured: z.boolean(),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama kategori wajib diisi minimal 2 karakter.')
    .max(80, 'Nama kategori maksimal 80 karakter.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug kategori wajib diisi.')
    .max(100, 'Slug kategori maksimal 100 karakter.')
    .regex(SLUG_REGEX, 'Slug hanya boleh huruf kecil, angka, dan tanda hubung (-).'),
  description: z
    .string()
    .trim()
    .max(500, 'Deskripsi kategori maksimal 500 karakter.')
    .optional()
    .or(z.literal('')),
  sort_order: z.coerce
    .number({ invalid_type_error: 'Urutan harus berupa angka.' })
    .int('Urutan harus berupa angka bulat.')
    .min(0, 'Urutan minimal 0.')
    .max(9999, 'Urutan maksimal 9999.'),
  is_active: z.boolean(),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/.+/.test(val),
    'Masukkan tautan lengkap diawali https://',
  );

export const storeSettingsSchema = z.object({
  store_name: z
    .string()
    .trim()
    .min(2, 'Nama toko wajib diisi minimal 2 karakter.')
    .max(80, 'Nama toko maksimal 80 karakter.'),
  short_description: z
    .string()
    .trim()
    .max(400, 'Deskripsi singkat maksimal 400 karakter.'),
  whatsapp_number: z
    .string()
    .trim()
    .transform((val) => normalizeWhatsAppNumber(val))
    .refine(
      (val) => isValidWhatsAppNumber(val),
      'Masukkan nomor WhatsApp dengan kode negara, misalnya 6281234567890.',
    ),
  instagram_url: optionalUrlSchema.optional().or(z.literal('')),
  tiktok_url: optionalUrlSchema.optional().or(z.literal('')),
  contact_email: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val),
      'Masukkan alamat email yang valid.',
    )
    .optional()
    .or(z.literal('')),
  location_label: z
    .string()
    .trim()
    .max(120, 'Lokasi maksimal 120 karakter.')
    .optional()
    .or(z.literal('')),
  show_sold_products: z.boolean(),
});

export type StoreSettingsFormValues = z.infer<typeof storeSettingsSchema>;

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
}

export function validateImageFile(file: File): ImageValidationResult {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    return {
      valid: false,
      error: `Format ${file.name} belum didukung. Gunakan JPEG, PNG, atau WebP.`,
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Ukuran ${file.name} melebihi batas 5 MB. Kompres gambar lalu coba lagi.`,
    };
  }
  return { valid: true };
}
