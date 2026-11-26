import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff } from 'lucide-react';
import { getSortedProductImages } from '@/lib/formatters';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { useLanguage } from '@/hooks/language-context';
import type { ProductImage } from '@/types/database';

interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const { t } = useLanguage();
  const sortedImages = useMemo(() => {
    const sorted = getSortedProductImages(images);
    const coverIdx = sorted.findIndex((i) => i.is_cover);
    if (coverIdx > 0) {
      const copy = [...sorted];
      const [cover] = copy.splice(coverIdx, 1);
      return [cover, ...copy];
    }
    return sorted;
  }, [images]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const safeIndex = Math.min(selectedIndex, Math.max(0, sortedImages.length - 1));
  const activeImage = sortedImages[safeIndex] ?? null;
  const activeUrl = activeImage ? getPublicImageUrl(activeImage.storage_path) : '';
  const hasMultiple = sortedImages.length > 1;

  const goPrev = () => {
    setSelectedIndex((prev) => (prev <= 0 ? sortedImages.length - 1 : prev - 1));
  };

  const goNext = () => {
    setSelectedIndex((prev) => (prev >= sortedImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] border border-[#EAE8E3] bg-[#F3F1EC] dark:border-white/[0.08]">
        {activeImage && activeUrl && !failedIds[activeImage.id] ? (
          <img
            src={activeUrl}
            alt={activeImage.alt_text || `Foto ${productName} (${safeIndex + 1})`}
            width={900}
            height={1125}
            fetchPriority="high"
            onError={() =>
              setFailedIds((prev) => ({
                ...prev,
                [activeImage.id]: true,
              }))
            }
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#71717A]">
            <ImageOff className="h-10 w-10" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-sm">{t('product.photoLoadError')}</span>
          </div>
        )}

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label={t('product.prevPhoto')}
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white/90 text-[#111827] hover:bg-white dark:border-white/15 dark:bg-[#141418]/90 dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label={t('product.nextPhoto')}
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E7EB] bg-white/90 text-[#111827] hover:bg-white dark:border-white/15 dark:bg-[#141418]/90 dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="absolute bottom-3 right-3 rounded-[6px] bg-[#111827]/85 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
              {safeIndex + 1} / {sortedImages.length}
            </div>
          </>
        )}
      </div>

      {hasMultiple && (
        <div
          role="list"
          aria-label="Galeri foto produk"
          className="grid grid-cols-5 sm:grid-cols-6 gap-2.5"
        >
          {sortedImages.map((img, idx) => {
            const url = getPublicImageUrl(img.storage_path);
            const isSelected = idx === safeIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-label={`Lihat foto ${idx + 1}${img.alt_text ? `: ${img.alt_text}` : ''}`}
                aria-current={isSelected ? 'true' : undefined}
                className={`relative aspect-square overflow-hidden rounded-[8px] border transition-colors cursor-pointer bg-[#F3F1EC] ${
                  isSelected
                    ? 'border-[#111827] ring-2 ring-[#111827]/15 dark:border-[#F4F4F5] dark:ring-white/15'
                    : 'border-[#EAE8E3] opacity-75 hover:opacity-100 dark:border-white/[0.08]'
                }`}
              >
                {url && !failedIds[img.id] ? (
                  <img
                    src={url}
                    alt=""
                    width={120}
                    height={120}
                    loading="lazy"
                    onError={() => setFailedIds((prev) => ({ ...prev, [img.id]: true }))}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[#98A2B3] dark:text-[#71717A]">
                    <ImageOff className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
