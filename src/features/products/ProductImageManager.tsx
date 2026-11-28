import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGES_PER_PRODUCT,
  validateImageFile,
} from '@/lib/validators/schemas';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { getSortedProductImages } from '@/lib/formatters';
import {
  deleteProductImage,
  reorderProductImages,
  replaceProductImageFile,
  setProductCoverImage,
  uploadProductImage,
} from '@/services/storage.service';
import {
  ProductImageAdjustModal,
  type ProductCardPreviewMeta,
} from '@/features/products/ProductImageAdjustModal';
import { useLanguage } from '@/hooks/language-context';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import type { ProductImage } from '@/types/database';

export interface QueuedImageItem {
  localId: string;
  file: File;
  previewUrl: string;
  altText: string;
  isCover: boolean;
}

interface ProductImageManagerProps {
  /** Existing product ID when editing; null when creating a new product */
  productId: string | null;
  /** Product name fallback when getPreviewMeta is not supplied */
  productName?: string;
  /** Static preview metadata fallback */
  previewMeta?: ProductCardPreviewMeta;
  /** On-demand getter so parent forms never re-render on every keystroke */
  getPreviewMeta?: () => ProductCardPreviewMeta;
  /** Persisted images from DB (edit mode) */
  existingImages: ProductImage[];
  /** Callback to refetch product after mutations in edit mode */
  onExistingImagesChange?: () => void;
  /** Queued local files for new product creation (create mode) */
  queuedImages: QueuedImageItem[];
  onQueuedImagesChange: (next: QueuedImageItem[]) => void;
  disabled?: boolean;
}

type AdjustTarget =
  | { kind: 'persisted'; image: ProductImage; src: string; meta: ProductCardPreviewMeta }
  | { kind: 'queued'; item: QueuedImageItem; meta: ProductCardPreviewMeta };

export function ProductImageManager({
  productId,
  productName = '',
  previewMeta,
  getPreviewMeta,
  existingImages,
  onExistingImagesChange,
  queuedImages,
  onQueuedImagesChange,
  disabled = false,
}: ProductImageManagerProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductImage | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<AdjustTarget | null>(null);

  const resolveCurrentMeta = (): ProductCardPreviewMeta =>
    getPreviewMeta?.() ??
    previewMeta ?? {
      name: productName,
      price: 0,
      condition: 'good',
      availabilityStatus: 'available',
      isFeatured: false,
    };

  const sortedExisting = getSortedProductImages(existingImages);
  const totalCount = sortedExisting.length + queuedImages.length;
  const remainingSlots = Math.max(0, MAX_IMAGES_PER_PRODUCT - totalCount);

  // Revoke object URLs on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      for (const item of queuedImages) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    if (files.length > remainingSlots) {
      toast.error(
        `Maksimal ${MAX_IMAGES_PER_PRODUCT} foto per produk. Sisa slot saat ini: ${remainingSlots}.`,
      );
    }

    const accepted: File[] = [];
    for (const file of files.slice(0, remainingSlots)) {
      const check = validateImageFile(file);
      if (!check.valid) {
        toast.error(check.error ?? `File ${file.name} tidak valid.`);
      } else {
        accepted.push(file);
      }
    }

    if (inputRef.current) inputRef.current.value = '';
    if (accepted.length === 0) return;

    const currentName = resolveCurrentMeta().name.trim();

    // Create mode: queue files locally with previews until product is saved
    if (!productId) {
      const hasCoverAlready = queuedImages.some((i) => i.isCover);
      const nextItems: QueuedImageItem[] = accepted.map((file, idx) => ({
        localId: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        altText: currentName ? `Foto ${currentName}` : '',
        isCover: !hasCoverAlready && idx === 0,
      }));
      onQueuedImagesChange([...queuedImages, ...nextItems]);
      return;
    }

    // Edit mode: upload directly to Storage & persist metadata
    setUploading(true);
    let successCount = 0;
    const hasCover = sortedExisting.some((img) => img.is_cover);

    for (let i = 0; i < accepted.length; i++) {
      const file = accepted[i];
      try {
        await uploadProductImage({
          productId,
          file,
          altText: currentName ? `Foto ${currentName}` : undefined,
          sortOrder: sortedExisting.length + i,
          isCover: !hasCover && i === 0,
        });
        successCount++;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : `Gagal mengunggah ${file.name}.`);
      }
    }

    setUploading(false);
    if (successCount > 0) {
      toast.success(`${successCount} foto berhasil diunggah.`);
      onExistingImagesChange?.();
    }
  };

  // --- Queued (create mode) actions ---
  const setQueuedCover = (localId: string) => {
    onQueuedImagesChange(
      queuedImages.map((item) => ({
        ...item,
        isCover: item.localId === localId,
      })),
    );
  };

  const moveQueued = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= queuedImages.length) return;
    const copy = [...queuedImages];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onQueuedImagesChange(copy);
  };

  const removeQueued = (localId: string) => {
    const target = queuedImages.find((i) => i.localId === localId);
    if (target) URL.revokeObjectURL(target.previewUrl);
    const next = queuedImages.filter((i) => i.localId !== localId);
    if (next.length > 0 && !next.some((i) => i.isCover)) {
      next[0] = { ...next[0], isCover: true };
    }
    onQueuedImagesChange(next);
  };

  const updateQueuedAlt = (localId: string, altText: string) => {
    onQueuedImagesChange(
      queuedImages.map((i) => (i.localId === localId ? { ...i, altText } : i)),
    );
  };

  // --- Persisted (edit mode) actions ---
  const handleSetPersistedCover = async (image: ProductImage) => {
    if (!productId || image.is_cover) return;
    setBusyId(image.id);
    try {
      await setProductCoverImage(productId, image.id);
      toast.success('Foto cover diperbarui.');
      onExistingImagesChange?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah foto cover.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMovePersisted = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sortedExisting.length) return;
    const copy = [...sortedExisting];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setBusyId(copy[target].id);
    try {
      await reorderProductImages(copy.map((i) => i.id));
      toast.success('Urutan foto diperbarui.');
      onExistingImagesChange?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui urutan foto.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeletePersisted = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      const result = await deleteProductImage(deleteTarget);
      // If deleted image was cover, promote next available image automatically (FR-IMG-02)
      if (deleteTarget.is_cover && productId) {
        const remaining = sortedExisting.filter((i) => i.id !== deleteTarget.id);
        if (remaining[0]) {
          await setProductCoverImage(productId, remaining[0].id);
        }
      }
      if (result.orphanWarning) {
        toast.warning('Foto dihapus dari produk, namun file storage perlu dibersihkan secara berkala.');
      } else {
        toast.success('Foto produk berhasil dihapus.');
      }
      setDeleteTarget(null);
      onExistingImagesChange?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus foto.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApplyAdjustment = async (adjustedFile: File) => {
    if (!adjustTarget) return;

    if (adjustTarget.kind === 'queued') {
      const nextPreviewUrl = URL.createObjectURL(adjustedFile);
      onQueuedImagesChange(
        queuedImages.map((item) => {
          if (item.localId !== adjustTarget.item.localId) return item;
          URL.revokeObjectURL(item.previewUrl);
          return { ...item, file: adjustedFile, previewUrl: nextPreviewUrl };
        }),
      );
      toast.success('Foto berhasil disesuaikan.');
      return;
    }

    setBusyId(adjustTarget.image.id);
    try {
      await replaceProductImageFile(adjustTarget.image, adjustedFile);
      toast.success('Penyesuaian foto berhasil disimpan.');
      onExistingImagesChange?.();
    } finally {
      setBusyId(null);
    }
  };

  const resolvedPreviewMeta: ProductCardPreviewMeta = adjustTarget?.meta ?? resolveCurrentMeta();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-[#18181B] dark:text-[#F4F4F5] tabular-nums">
            {t('imgMgr.heading', { count: totalCount, max: MAX_IMAGES_PER_PRODUCT })}
          </h2>
          <p className="text-xs text-[#6B6B73] dark:text-[#A1A1AA]">{t('imgMgr.hint')}</p>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ALLOWED_IMAGE_TYPES.join(',')}
            multiple
            disabled={disabled || uploading || remainingSlots === 0}
            onChange={(e) => void handleFilesSelected(e.target.files)}
            className="sr-only"
            id="product-image-upload-input"
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={disabled || uploading || remainingSlots === 0}
            isLoading={uploading}
            loadingLabel={t('imgMgr.uploading')}
            onClick={() => inputRef.current?.click()}
          >
            <span className="inline-flex items-center gap-1.5">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {t('imgMgr.choosePhotos')}
            </span>
          </Button>
        </div>
      </div>

      {totalCount === 0 ? (
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-[#D4D1C9] bg-[#FAF9F7] px-4 py-10 text-center hover:border-[#18181B] dark:border-white/[0.15] dark:bg-[#18181D] dark:hover:border-white/35 transition-colors cursor-pointer disabled:opacity-50"
        >
          <ImagePlus className="h-7 w-7 text-[#71717A] dark:text-[#A1A1AA]" aria-hidden="true" />
          <span className="text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
            {t('imgMgr.emptyCta')}
          </span>
          <span className="text-xs text-[#6B6B73] dark:text-[#A1A1AA]">
            {t('imgMgr.emptyHint')}
          </span>
        </button>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Persisted images (Edit mode) */}
          {sortedExisting.map((img, idx) => {
            const url = getPublicImageUrl(img.storage_path);
            const isBusy = busyId === img.id;
            return (
              <li
                key={img.id}
                className="flex items-start gap-3 rounded-[12px] border border-[#EAE8E3] bg-white p-3 dark:border-white/[0.08] dark:bg-[#18181D]"
              >
                <img
                  src={url}
                  alt={img.alt_text || `Foto ${idx + 1}`}
                  width={80}
                  height={96}
                  className="h-24 w-20 shrink-0 rounded-[8px] border border-[#EAE8E3] object-cover bg-[#F3F1EC] dark:border-white/[0.08]"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#6B6B73] dark:text-[#A1A1AA] tabular-nums">
                      {t('imgMgr.orderLabel', { index: idx + 1 })}
                    </span>
                    {img.is_cover && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-2 py-0.5 text-[11px] font-medium text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D]">
                        <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                        Cover
                      </span>
                    )}
                  </div>

                  {img.alt_text && (
                    <p className="truncate text-xs text-[#6B6B73] dark:text-[#A1A1AA]">
                      {img.alt_text}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={disabled || isBusy}
                      onClick={() =>
                        setAdjustTarget({
                          kind: 'persisted',
                          image: img,
                          src: url,
                          meta: resolveCurrentMeta(),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#EAE8E3] px-2 py-1 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:text-[#F4F4F5] dark:hover:bg-white/[0.06] cursor-pointer disabled:opacity-50"
                    >
                      <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                      <span>Adjust</span>
                    </button>
                    {!img.is_cover && (
                      <button
                        type="button"
                        disabled={disabled || isBusy}
                        onClick={() => void handleSetPersistedCover(img)}
                        className="rounded-[6px] border border-[#EAE8E3] px-2 py-1 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:text-[#F4F4F5] dark:hover:bg-white/[0.06] cursor-pointer disabled:opacity-50"
                      >
                        {t('imgMgr.setCover')}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={disabled || isBusy || idx === 0}
                      onClick={() => void handleMovePersisted(idx, -1)}
                      aria-label={`Geser foto ${idx + 1} ke atas`}
                      className="rounded-[6px] border border-[#EAE8E3] p-1 text-[#71717A] hover:text-[#18181B] dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={disabled || isBusy || idx === sortedExisting.length - 1}
                      onClick={() => void handleMovePersisted(idx, 1)}
                      aria-label={`Geser foto ${idx + 1} ke bawah`}
                      className="rounded-[6px] border border-[#EAE8E3] p-1 text-[#71717A] hover:text-[#18181B] dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={disabled || isBusy}
                      onClick={() => setDeleteTarget(img)}
                      aria-label={`Hapus foto ${idx + 1}`}
                      className="ml-auto rounded-[6px] border border-red-200 p-1 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 disabled:opacity-40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}

          {/* Queued images (Create mode) */}
          {queuedImages.map((item, idx) => (
            <li
              key={item.localId}
              className="flex items-start gap-3 rounded-[12px] border border-[#EAE8E3] bg-white p-3 dark:border-white/[0.08] dark:bg-[#18181D]"
            >
              <img
                src={item.previewUrl}
                alt={item.altText || `Preview foto ${idx + 1}`}
                width={80}
                height={96}
                className="h-24 w-20 shrink-0 rounded-[8px] border border-[#EAE8E3] object-cover bg-[#F3F1EC] dark:border-white/[0.08]"
              />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[#6B6B73] dark:text-[#A1A1AA]">
                    {item.file.name}
                  </span>
                  {item.isCover && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#18181B] px-2 py-0.5 text-[11px] font-medium text-white dark:bg-[#F4F4F5] dark:text-[#0B0B0D] shrink-0">
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      Cover
                    </span>
                  )}
                </div>

                <input
                  type="text"
                  value={item.altText}
                  onChange={(e) => updateQueuedAlt(item.localId, e.target.value)}
                  placeholder={t('imgMgr.altPlaceholder')}
                  aria-label={`Deskripsi foto ${idx + 1}`}
                  className="h-8 w-full rounded-[6px] border border-[#EAE8E3] bg-white px-2 text-xs text-[#18181B] placeholder:text-[#9C9A94] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:placeholder:text-[#71717A]"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      setAdjustTarget({ kind: 'queued', item, meta: resolveCurrentMeta() })
                    }
                    className="inline-flex items-center gap-1 rounded-[6px] border border-[#EAE8E3] px-2 py-1 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:text-[#F4F4F5] dark:hover:bg-white/[0.06] cursor-pointer disabled:opacity-50"
                  >
                    <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                    <span>Adjust</span>
                  </button>
                  {!item.isCover && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setQueuedCover(item.localId)}
                      className="rounded-[6px] border border-[#EAE8E3] px-2 py-1 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:text-[#F4F4F5] dark:hover:bg-white/[0.06] cursor-pointer"
                    >
                      {t('imgMgr.setCover')}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={disabled || idx === 0}
                    onClick={() => moveQueued(idx, -1)}
                    aria-label={`Geser preview foto ${idx + 1} ke atas`}
                    className="rounded-[6px] border border-[#EAE8E3] p-1 text-[#71717A] hover:text-[#18181B] dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || idx === queuedImages.length - 1}
                    onClick={() => moveQueued(idx, 1)}
                    aria-label={`Geser preview foto ${idx + 1} ke bawah`}
                    className="rounded-[6px] border border-[#EAE8E3] p-1 text-[#71717A] hover:text-[#18181B] dark:border-white/[0.1] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => removeQueued(item.localId)}
                    aria-label={`Batalkan foto ${item.file.name}`}
                    className="ml-auto rounded-[6px] border border-red-200 p-1 text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ProductImageAdjustModal
        open={Boolean(adjustTarget)}
        imageSrc={
          adjustTarget
            ? adjustTarget.kind === 'queued'
              ? adjustTarget.item.previewUrl
              : adjustTarget.src
            : null
        }
        fileName={
          adjustTarget
            ? adjustTarget.kind === 'queued'
              ? adjustTarget.item.file.name
              : resolvedPreviewMeta.name || 'product-photo'
            : 'product-photo'
        }
        previewMeta={resolvedPreviewMeta}
        onClose={() => setAdjustTarget(null)}
        onApply={handleApplyAdjustment}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeletePersisted}
        title={t('imgMgr.deleteTitle')}
        description={t('imgMgr.deleteDesc')}
        confirmLabel={t('imgMgr.deleteConfirm')}
        variant="danger"
        isLoading={Boolean(busyId)}
      />
    </div>
  );
}
