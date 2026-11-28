import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type TouchEvent,
} from 'react';
import { ChevronLeft, ChevronRight, ImageOff, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { getSortedProductImages } from '@/lib/formatters';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { useLanguage } from '@/hooks/language-context';
import { ModalDialog } from '@/components/ui/Dialog';
import type { ProductImage } from '@/types/database';

interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
}

const SWIPE_THRESHOLD_PX = 40;
const TAP_SLOP_PX = 8;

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
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const swipeStartRef = useRef<{ id: number; x: number; y: number } | null>(null);

  const safeIndex = Math.min(selectedIndex, Math.max(0, sortedImages.length - 1));
  const activeImage = sortedImages[safeIndex] ?? null;
  const activeUrl = activeImage ? getPublicImageUrl(activeImage.storage_path) : '';
  const hasActivePhoto = Boolean(activeImage && activeUrl && !failedIds[activeImage.id]);
  const hasMultiple = sortedImages.length > 1;

  const goPrev = useCallback(() => {
    setZoomed(false);
    setSelectedIndex((prev) => (prev <= 0 ? sortedImages.length - 1 : prev - 1));
  }, [sortedImages.length]);

  const goNext = useCallback(() => {
    setZoomed(false);
    setSelectedIndex((prev) => (prev >= sortedImages.length - 1 ? 0 : prev + 1));
  }, [sortedImages.length]);

  const openLightbox = () => {
    if (!hasActivePhoto) return;
    setZoomed(false);
    setLightboxOpen(true);
  };

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    setZoomed(false);
  }, []);

  useEffect(() => {
    if (!lightboxOpen || !hasMultiple) return;

    const handleLightboxKeys = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', handleLightboxKeys);
    return () => window.removeEventListener('keydown', handleLightboxKeys);
  }, [lightboxOpen, hasMultiple, goPrev, goNext]);

  const handleStageKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (hasMultiple && event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (hasMultiple && event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if ((event.key === 'Enter' || event.key === ' ') && event.target === event.currentTarget) {
      event.preventDefault();
      openLightbox();
    }
  };

  const finishGesture = (endX: number, endY: number, pointerId?: number) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    if (pointerId !== undefined && start.id !== -1 && start.id !== pointerId) return;

    const dx = endX - start.x;
    const dy = endY - start.y;

    if (
      hasMultiple &&
      Math.abs(dx) >= SWIPE_THRESHOLD_PX &&
      Math.abs(dx) > Math.abs(dy) * 1.2
    ) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }

    if (Math.hypot(dx, dy) <= TAP_SLOP_PX && hasActivePhoto) {
      openLightbox();
    }
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (typeof event.button === 'number' && event.button > 0) return;
    if ((event.target as Element | null)?.closest('button')) return;
    swipeStartRef.current = {
      id: event.pointerId ?? -1,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as Element | null)?.closest('button')) return;
    finishGesture(event.clientX, event.clientY, event.pointerId);
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if ((event.target as Element | null)?.closest('button')) return;
    const touch = event.touches[0];
    if (!touch) return;
    swipeStartRef.current = {
      id: -1,
      x: touch.clientX,
      y: touch.clientY,
    };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if ((event.target as Element | null)?.closest('button')) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    finishGesture(touch.clientX, touch.clientY);
  };

  const handlePointerCancel = () => {
    swipeStartRef.current = null;
  };

  const activeAlt = activeImage?.alt_text || `Foto ${productName} (${safeIndex + 1})`;

  return (
    <div className="space-y-3">
      <div
        tabIndex={hasActivePhoto ? 0 : undefined}
        onKeyDown={handleStageKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`relative aspect-[4/5] w-full overflow-hidden rounded-[14px] border border-[#EAE8E3] bg-[#F3F1EC] touch-pan-y select-none dark:border-white/[0.08] ${
          hasActivePhoto ? 'cursor-zoom-in' : ''
        }`}
      >
        {hasActivePhoto && activeImage ? (
          <img
            src={activeUrl}
            alt={activeAlt}
            width={900}
            height={1125}
            draggable={false}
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

        {hasActivePhoto && (
          <button
            type="button"
            onClick={openLightbox}
            aria-label={t('product.zoomPhoto')}
            title={t('product.zoomPhoto')}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] bg-white/90 text-[#111827] hover:bg-white dark:border-white/15 dark:bg-[#141418]/90 dark:text-[#F4F4F5] dark:hover:bg-[#1C1C22] transition-colors cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </button>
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
                aria-label={`${t('product.viewPhoto', { index: idx + 1 })}${img.alt_text ? `: ${img.alt_text}` : ''}`}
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

      <ModalDialog
        open={lightboxOpen}
        onClose={closeLightbox}
        title={productName}
        description={
          hasMultiple ? `${safeIndex + 1} / ${sortedImages.length}` : activeImage?.alt_text ?? undefined
        }
        maxWidthClass="max-w-3xl"
      >
        <div className="space-y-3">
          <div className="relative max-h-[72dvh] overflow-auto rounded-[12px] border border-[#EAE8E3] bg-[#F3F1EC] dark:border-white/[0.08]">
            {hasActivePhoto && (
              <img
                src={activeUrl}
                alt={activeAlt}
                onClick={() => setZoomed((prev) => !prev)}
                className={`block mx-auto select-none transition-[width] duration-150 ${
                  zoomed
                    ? 'w-[180%] max-w-none cursor-zoom-out'
                    : 'w-full max-h-[70dvh] object-contain cursor-zoom-in'
                }`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setZoomed((prev) => !prev)}
              aria-pressed={zoomed}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#EAE8E3] bg-white px-3.5 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5] dark:hover:bg-[#222229] transition-colors cursor-pointer"
            >
              {zoomed ? (
                <>
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('product.zoomOut')}</span>
                </>
              ) : (
                <>
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('product.zoomIn')}</span>
                </>
              )}
            </button>

            {hasMultiple && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={t('product.prevPhoto')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#EAE8E3] bg-white text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5] dark:hover:bg-[#222229] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={t('product.nextPhoto')}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#EAE8E3] bg-white text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#18181D] dark:text-[#F4F4F5] dark:hover:bg-[#222229] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}
