import { useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { Loader2, Minimize2, Move, RotateCcw, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/hooks/language-context';
import { formatRupiah } from '@/lib/formatters';
import {
  computeCoverDrawRect,
  computeFitZoom,
  DEFAULT_IMAGE_ADJUST,
  drawAdjustedImageOnCanvas,
  getRotatedDimensions,
  MAX_IMAGE_ZOOM,
  MIN_IMAGE_ZOOM,
  PRODUCT_PHOTO_STAGE_BG,
  renderAdjustedImageFile,
  type ImageAdjustParams,
  type RotationDegrees,
} from '@/lib/image-adjuster';
import { AvailabilityBadge, ConditionBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import type { AvailabilityStatus, ProductCondition } from '@/types/database';

export interface ProductCardPreviewMeta {
  name: string;
  price: number;
  brand?: string;
  categoryName?: string;
  size?: string;
  condition: ProductCondition;
  availabilityStatus: AvailabilityStatus;
  isFeatured: boolean;
}

interface ProductImageAdjustModalProps {
  open: boolean;
  imageSrc: string | null;
  fileName?: string;
  previewMeta: ProductCardPreviewMeta;
  onClose: () => void;
  onApply: (adjustedFile: File) => Promise<void> | void;
}

const EDITOR_W = 480;
const EDITOR_H = 600;
const NEW_ARRIVALS_W = 312;
const NEW_ARRIVALS_H = 400; // 0.78 aspect matching CircularGallery itemAspect
const COLLECTION_W = 320;
const COLLECTION_H = 400; // 4:5 aspect matching ProductCard

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function ProductImageAdjustModal({
  open,
  imageSrc,
  fileName = 'product-photo',
  previewMeta,
  onClose,
  onApply,
}: ProductImageAdjustModalProps) {
  const { locale, t } = useLanguage();
  const [params, setParams] = useState<ImageAdjustParams>(DEFAULT_IMAGE_ADJUST);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const editorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const newArrivalsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const collectionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Load image cleanly with CORS support whenever modal opens for a target photo
  useEffect(() => {
    if (!open || !imageSrc) {
      setLoadedImage(null);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setParams(DEFAULT_IMAGE_ADJUST);
    setLoadedImage(null);
    setLoadError(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled) return;
      setLoadedImage(img);
    };
    img.onerror = () => {
      if (cancelled) return;
      setLoadError(
        locale === 'en'
          ? 'Could not load image for adjustment.'
          : 'Foto tidak dapat dimuat untuk disesuaikan.',
      );
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
    };
  }, [open, imageSrc, locale]);

  // Repaint editor stage + both storefront preview canvases whenever parameters change
  useEffect(() => {
    if (!loadedImage) return;

    const drawTarget = (canvas: HTMLCanvasElement | null, w: number, h: number) => {
      const ctx = canvas?.getContext('2d');
      if (!ctx) return;
      drawAdjustedImageOnCanvas(ctx, loadedImage, w, h, params, PRODUCT_PHOTO_STAGE_BG);
    };

    drawTarget(editorCanvasRef.current, EDITOR_W, EDITOR_H);
    drawTarget(newArrivalsCanvasRef.current, NEW_ARRIVALS_W, NEW_ARRIVALS_H);
    drawTarget(collectionCanvasRef.current, COLLECTION_W, COLLECTION_H);
  }, [loadedImage, params]);

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!loadedImage || event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      offsetX: params.offsetX,
      offsetY: params.offsetY,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const start = dragStartRef.current;
    const canvas = editorCanvasRef.current;
    if (!start || !loadedImage || !canvas || start.pointerId !== event.pointerId) return;

    const rectBounds = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rectBounds.width);
    const cssH = Math.max(1, rectBounds.height);
    const rotated = getRotatedDimensions(
      loadedImage.naturalWidth || loadedImage.width,
      loadedImage.naturalHeight || loadedImage.height,
      params.rotation,
    );
    const cover = computeCoverDrawRect(rotated.width, rotated.height, cssW, cssH, params);

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    const nextOffsetX =
      cover.maxShiftX > 0 ? clamp(start.offsetX + dx / cover.maxShiftX, -1, 1) : 0;
    const nextOffsetY =
      cover.maxShiftY > 0 ? clamp(start.offsetY + dy / cover.maxShiftY, -1, 1) : 0;

    setParams((prev) => ({
      ...prev,
      offsetX: nextOffsetX,
      offsetY: nextOffsetY,
    }));
  };

  const handlePointerEnd = (event: PointerEvent<HTMLCanvasElement>) => {
    const start = dragStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStartRef.current = null;
    setDragging(false);
  };

  const handleWheelZoom = (event: WheelEvent<HTMLCanvasElement>) => {
    if (!loadedImage) return;
    event.preventDefault();
    const step = event.deltaY > 0 ? -0.08 : 0.08;
    setParams((prev) => ({
      ...prev,
      zoom: Number(clamp(prev.zoom + step, MIN_IMAGE_ZOOM, MAX_IMAGE_ZOOM).toFixed(2)),
    }));
  };

  const fitToFrame = () => {
    if (!loadedImage) return;
    const rotated = getRotatedDimensions(
      loadedImage.naturalWidth || loadedImage.width,
      loadedImage.naturalHeight || loadedImage.height,
      params.rotation,
    );
    setParams((prev) => ({
      ...prev,
      zoom: computeFitZoom(rotated.width, rotated.height, EDITOR_W, EDITOR_H),
      offsetX: 0,
      offsetY: 0,
    }));
  };

  const rotate90 = () => {
    setParams((prev) => ({
      ...prev,
      rotation: (((prev.rotation + 90) % 360) as RotationDegrees),
      offsetX: 0,
      offsetY: 0,
    }));
  };

  const resetAll = () => {
    setParams(DEFAULT_IMAGE_ADJUST);
  };

  const handleSave = async () => {
    if (!loadedImage) return;
    setSaving(true);
    try {
      const adjustedFile = await renderAdjustedImageFile(loadedImage, params, fileName);
      await onApply(adjustedFile);
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : locale === 'en'
            ? 'Failed to save adjusted photo.'
            : 'Gagal menerapkan penyesuaian foto.',
      );
    } finally {
      setSaving(false);
    }
  };

  const displayTitle =
    previewMeta.name.trim() || (locale === 'en' ? 'Product Name' : 'Nama Produk');
  const displayMetaLine = [previewMeta.brand || previewMeta.categoryName, previewMeta.size]
    .filter(Boolean)
    .join(' · ');
  const isSold = previewMeta.availabilityStatus === 'sold';

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={locale === 'en' ? 'Adjust Product Photo' : 'Sesuaikan Foto Produk'}
      description={
        locale === 'en'
          ? 'Drag to reposition, zoom, or fine-tune tone with live homepage & collection card previews.'
          : 'Geser posisi, perbesar, atau atur pencahayaan sambil memantau preview kartu beranda dan koleksi.'
      }
      maxWidthClass="max-w-5xl"
    >
      {loadError ? (
        <div className="rounded-[12px] border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
          {loadError}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Interactive Adjust Canvas & Controls */}
            <div className="lg:col-span-6 space-y-4">
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[340px] overflow-hidden rounded-[14px] border border-[#EAE8E3] bg-[#F3F1EC] dark:border-white/[0.1]">
                {!loadedImage && (
                  <div className="absolute inset-0 flex items-center justify-center text-[#71717A] dark:text-[#A1A1AA]">
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                  </div>
                )}

                <canvas
                  ref={editorCanvasRef}
                  width={EDITOR_W}
                  height={EDITOR_H}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerEnd}
                  onPointerCancel={handlePointerEnd}
                  onWheel={handleWheelZoom}
                  aria-label={
                    locale === 'en'
                      ? 'Interactive photo framing canvas'
                      : 'Kanvas penyesuaian bingkai foto'
                  }
                  className={`h-full w-full touch-none select-none ${
                    dragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                />

                {/* Subtle rule-of-thirds guides while dragging */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 transition-opacity duration-150 ${
                    dragging ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <div className="absolute inset-x-0 top-1/3 h-px bg-white/45" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-white/45" />
                  <div className="absolute inset-y-0 left-1/3 w-px bg-white/45" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-white/45" />
                </div>

                {loadedImage && !dragging && (
                  <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                    <Move className="h-3 w-3" aria-hidden="true" />
                    <span>{locale === 'en' ? 'Drag to reposition' : 'Geser untuk atur posisi'}</span>
                  </div>
                )}
              </div>

              {/* Compact Precision Controls */}
              <div className="rounded-[12px] border border-[#EAE8E3] bg-[#FAF9F7] p-4 space-y-3.5 dark:border-white/[0.08] dark:bg-[#18181D]">
                {/* Scale / Zoom (supports shrinking down to 40% so garments never feel cramped) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="adjust-zoom"
                      className="font-medium text-[#18181B] dark:text-[#F4F4F5]"
                    >
                      {locale === 'en' ? 'Scale / Zoom' : 'Ukuran / Zoom'}
                    </label>
                    <span className="text-[#6B6B73] dark:text-[#A1A1AA] tabular-nums">
                      {Math.round(params.zoom * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={params.zoom <= MIN_IMAGE_ZOOM}
                      onClick={() =>
                        setParams((p) => ({
                          ...p,
                          zoom: Number(clamp(p.zoom - 0.1, MIN_IMAGE_ZOOM, MAX_IMAGE_ZOOM).toFixed(2)),
                        }))
                      }
                      aria-label="Zoom out"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[#EAE8E3] bg-white text-[#6B6B73] hover:text-[#18181B] disabled:opacity-40 dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
                    >
                      <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <input
                      id="adjust-zoom"
                      type="range"
                      min={MIN_IMAGE_ZOOM}
                      max={MAX_IMAGE_ZOOM}
                      step={0.02}
                      value={params.zoom}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, zoom: Number(e.target.value) }))
                      }
                      className="w-full accent-[#18181B] dark:accent-[#F4F4F5] cursor-pointer"
                    />
                    <button
                      type="button"
                      disabled={params.zoom >= MAX_IMAGE_ZOOM}
                      onClick={() =>
                        setParams((p) => ({
                          ...p,
                          zoom: Number(clamp(p.zoom + 0.1, MIN_IMAGE_ZOOM, MAX_IMAGE_ZOOM).toFixed(2)),
                        }))
                      }
                      aria-label="Zoom in"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[#EAE8E3] bg-white text-[#6B6B73] hover:text-[#18181B] disabled:opacity-40 dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
                    >
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Brightness & Contrast */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="adjust-brightness"
                        className="font-medium text-[#18181B] dark:text-[#F4F4F5]"
                      >
                        {locale === 'en' ? 'Brightness' : 'Kecerahan'}
                      </label>
                      <span className="text-[#6B6B73] dark:text-[#A1A1AA] tabular-nums">
                        {params.brightness}%
                      </span>
                    </div>
                    <input
                      id="adjust-brightness"
                      type="range"
                      min={80}
                      max={120}
                      step={1}
                      value={params.brightness}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, brightness: Number(e.target.value) }))
                      }
                      className="w-full accent-[#18181B] dark:accent-[#F4F4F5] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor="adjust-contrast"
                        className="font-medium text-[#18181B] dark:text-[#F4F4F5]"
                      >
                        {locale === 'en' ? 'Contrast' : 'Kontras'}
                      </label>
                      <span className="text-[#6B6B73] dark:text-[#A1A1AA] tabular-nums">
                        {params.contrast}%
                      </span>
                    </div>
                    <input
                      id="adjust-contrast"
                      type="range"
                      min={80}
                      max={120}
                      step={1}
                      value={params.contrast}
                      onChange={(e) =>
                        setParams((p) => ({ ...p, contrast: Number(e.target.value) }))
                      }
                      className="w-full accent-[#18181B] dark:accent-[#F4F4F5] cursor-pointer"
                    />
                  </div>
                </div>

                {/* Quick Fit, Rotate & Reset */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!loadedImage}
                      onClick={fitToFrame}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#EAE8E3] bg-white px-3 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] disabled:opacity-40 dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] cursor-pointer"
                    >
                      <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{locale === 'en' ? 'Fit Frame' : 'Pas Bingkai'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={rotate90}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#EAE8E3] bg-white px-3 text-xs font-medium text-[#18181B] hover:bg-[#FAF9F7] dark:border-white/[0.1] dark:bg-[#141418] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24] cursor-pointer"
                    >
                      <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {locale === 'en' ? 'Rotate 90°' : 'Putar 90°'}
                        {params.rotation > 0 ? ` (${params.rotation}°)` : ''}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-medium text-[#6B6B73] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:text-[#F4F4F5] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Live Storefront Card Previews */}
            <div className="lg:col-span-6 space-y-4">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#71717A] dark:text-[#A1A1AA]">
                {locale === 'en' ? 'Live Storefront Preview' : 'Preview Langsung Storefront'}
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* Preview 1: New Arrivals Homepage (CircularGallery card) */}
                <div className="flex flex-col rounded-[14px] border border-[#EAE8E3] bg-[#FAF9F7] p-4 dark:border-white/[0.08] dark:bg-[#0B0B0D]">
                  <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[#71717A] dark:text-[#A1A1AA]">
                    New Arrivals · Homepage
                  </p>
                  <div className="flex flex-1 flex-col items-center justify-center py-2">
                    <div className="w-full max-w-[188px] space-y-2.5 text-center">
                      <div className="aspect-[78/100] w-full overflow-hidden rounded-[12px] border border-[#E2DFD7] bg-[#F3F1EC] shadow-[0_8px_22px_rgba(24,24,27,0.08)] dark:border-white/[0.12] dark:shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
                        <canvas
                          ref={newArrivalsCanvasRef}
                          width={NEW_ARRIVALS_W}
                          height={NEW_ARRIVALS_H}
                          aria-label="Preview kartu New Arrivals homepage"
                          className="h-full w-full block"
                        />
                      </div>
                      <p className="truncate font-display-serif text-sm text-[#18181B] dark:text-[#F4F4F5]">
                        {displayTitle}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Preview 2: Collections Storefront (ProductCard mirror) */}
                <div className="flex flex-col rounded-[14px] border border-[#EAE8E3] bg-[#FAF9F7] p-4 dark:border-white/[0.08] dark:bg-[#0B0B0D]">
                  <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.12em] text-[#71717A] dark:text-[#A1A1AA]">
                    Collections · Storefront
                  </p>
                  <div className="flex flex-1 items-center justify-center">
                    <article className="w-full max-w-[204px] overflow-hidden rounded-[12px] border border-[#EAE8E3] bg-white dark:border-white/[0.08] dark:bg-[#141418]">
                      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3F1EC]">
                        <canvas
                          ref={collectionCanvasRef}
                          width={COLLECTION_W}
                          height={COLLECTION_H}
                          aria-label="Preview kartu Collections storefront"
                          className={`h-full w-full block ${isSold ? 'opacity-65 grayscale-[20%]' : ''}`}
                        />
                        <div className="absolute left-2 top-2">
                          <AvailabilityBadge
                            status={previewMeta.availabilityStatus}
                            className="scale-90 origin-top-left backdrop-blur-xs"
                          />
                        </div>
                        {previewMeta.isFeatured && !isSold && (
                          <span className="absolute right-2 top-2 rounded-[6px] bg-[#18181B]/90 px-1.5 py-0.5 text-[10px] font-medium text-white">
                            {t('product.featuredBadge')}
                          </span>
                        )}
                      </div>

                      <div className="p-3 space-y-2">
                        <div className="min-w-0 space-y-0.5">
                          {displayMetaLine && (
                            <p className="truncate text-[11px] text-[#667085] dark:text-[#A1A1AA]">
                              {displayMetaLine}
                            </p>
                          )}
                          <p className="line-clamp-1 text-xs font-medium text-[#111827] dark:text-[#F4F4F5]">
                            {displayTitle}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 border-t border-[#F3F4F6] pt-2 dark:border-white/[0.06]">
                          <p className="text-xs font-medium text-[#111827] dark:text-[#F4F4F5] tabular-nums">
                            {formatRupiah(Number.isFinite(previewMeta.price) ? previewMeta.price : 0)}
                          </p>
                          <ConditionBadge
                            condition={previewMeta.condition}
                            className="py-0 text-[10px]"
                          />
                        </div>
                      </div>
                    </article>
                  </div>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#6B6B73] dark:text-[#A1A1AA]">
                {locale === 'en'
                  ? 'Output is exported cleanly at 4:5 portrait (960 × 1200 WebP) so framing stays consistent across Homepage, Collections, and Product Detail.'
                  : 'Hasil disimpan rapi dalam rasio potret 4:5 (960 × 1200 WebP) agar bingkai konsisten di Beranda, Koleksi, dan Detail Produk.'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#EAE8E3] pt-4 dark:border-white/[0.08]">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              onClick={() => void handleSave()}
              disabled={!loadedImage}
              isLoading={saving}
              loadingLabel={t('common.saving')}
            >
              {locale === 'en' ? 'Apply Adjustment' : 'Terapkan Penyesuaian'}
            </Button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
