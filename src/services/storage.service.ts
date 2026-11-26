import { getSupabaseClient, PRODUCT_IMAGES_BUCKET } from '@/lib/supabase/client';
import { optimizeProductImage } from '@/lib/image-optimizer';
import { validateImageFile } from '@/lib/validators/schemas';
import { mapSupabaseError } from '@/services/error-mapper';
import type { ProductImage } from '@/types/database';

function getExtensionFromMime(mimeType: string): string {
  switch (mimeType) {
    case 'image/webp':
      return 'webp';
    case 'image/png':
      return 'png';
    case 'image/jpeg':
    default:
      return 'jpg';
  }
}

function generateUniqueFileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface UploadProductImageInput {
  productId: string;
  file: File;
  altText?: string;
  sortOrder: number;
  isCover: boolean;
}

export async function uploadProductImage({
  productId,
  file,
  altText,
  sortOrder,
  isCover,
}: UploadProductImageInput): Promise<ProductImage> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat mengunggah foto saat offline.');
  }

  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Format atau ukuran foto tidak valid.');
  }

  const optimized = await optimizeProductImage(file);
  const ext = getExtensionFromMime(optimized.type);
  const storagePath = `products/${productId}/${generateUniqueFileId()}.${ext}`;
  const supabase = getSupabaseClient();

  // 1. Upload binary object to Storage
  const { error: uploadError } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(storagePath, optimized, {
      contentType: optimized.type,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(mapSupabaseError(uploadError, `Gagal mengunggah foto ${file.name}.`));
  }

  // 2. Persist metadata row; roll back Storage object if DB insert fails (BR-12)
  const { data, error: dbError } = await supabase
    .from('product_images')
    .insert({
      product_id: productId,
      storage_path: storagePath,
      alt_text: altText?.trim() || null,
      sort_order: sortOrder,
      is_cover: isCover,
    })
    .select()
    .single();

  if (dbError) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([storagePath]);
    throw new Error(mapSupabaseError(dbError, `Gagal menyimpan metadata foto ${file.name}.`));
  }

  return data as ProductImage;
}

export async function replaceProductImageFile(
  image: ProductImage,
  file: File,
): Promise<ProductImage> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat memperbarui foto saat offline.');
  }

  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Format atau ukuran foto tidak valid.');
  }

  const optimized = await optimizeProductImage(file);
  const ext = getExtensionFromMime(optimized.type);
  const nextStoragePath = `products/${image.product_id}/${generateUniqueFileId()}.${ext}`;
  const supabase = getSupabaseClient();

  // 1. Upload adjusted image to a fresh path (busts immutable CDN cache cleanly)
  const { error: uploadError } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(nextStoragePath, optimized, {
      contentType: optimized.type,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(mapSupabaseError(uploadError, 'Gagal mengunggah hasil penyesuaian foto.'));
  }

  // 2. Point existing metadata row to new path; roll back new upload if DB update fails
  const { data, error: dbError } = await supabase
    .from('product_images')
    .update({ storage_path: nextStoragePath })
    .eq('id', image.id)
    .select()
    .single();

  if (dbError) {
    await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([nextStoragePath]);
    throw new Error(mapSupabaseError(dbError, 'Gagal menyimpan hasil penyesuaian foto.'));
  }

  // 3. Best-effort cleanup of superseded storage object
  await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([image.storage_path]);

  return data as ProductImage;
}

export async function deleteProductImage(image: ProductImage): Promise<{ orphanWarning?: boolean }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat menghapus foto saat offline.');
  }

  const supabase = getSupabaseClient();

  // 1. Delete metadata row first so storefront never references missing objects
  const { error: dbError } = await supabase.from('product_images').delete().eq('id', image.id);
  if (dbError) {
    throw new Error(mapSupabaseError(dbError, 'Gagal menghapus metadata foto.'));
  }

  // 2. Delete Storage object; flag warning if cleanup fails (BR-13)
  const { error: storageError } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .remove([image.storage_path]);

  if (storageError) {
    console.warn('[storage] Orphan object cleanup needed:', image.storage_path);
    return { orphanWarning: true };
  }

  return {};
}

export async function setProductCoverImage(productId: string, imageId: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat mengubah foto cover saat offline.');
  }

  const supabase = getSupabaseClient();

  // Clear existing cover first to respect partial unique index idx_product_images_single_cover
  const { error: clearErr } = await supabase
    .from('product_images')
    .update({ is_cover: false })
    .eq('product_id', productId)
    .eq('is_cover', true);

  if (clearErr) {
    throw new Error(mapSupabaseError(clearErr, 'Gagal memperbarui foto cover.'));
  }

  const { error: setErr } = await supabase
    .from('product_images')
    .update({ is_cover: true })
    .eq('id', imageId)
    .eq('product_id', productId);

  if (setErr) {
    throw new Error(mapSupabaseError(setErr, 'Gagal menetapkan foto cover.'));
  }
}

export async function updateProductImageAlt(imageId: string, altText: string): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat memperbarui alt text saat offline.');
  }
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('product_images')
    .update({ alt_text: altText.trim() || null })
    .eq('id', imageId);

  if (error) {
    throw new Error(mapSupabaseError(error, 'Gagal memperbarui deskripsi foto.'));
  }
}

export async function reorderProductImages(orderedImageIds: string[]): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Tidak dapat mengubah urutan foto saat offline.');
  }

  const supabase = getSupabaseClient();
  await Promise.all(
    orderedImageIds.map(async (id, index) => {
      const { error } = await supabase
        .from('product_images')
        .update({ sort_order: index })
        .eq('id', id);
      if (error) {
        throw new Error(mapSupabaseError(error, 'Gagal menyimpan urutan foto.'));
      }
    }),
  );
}
