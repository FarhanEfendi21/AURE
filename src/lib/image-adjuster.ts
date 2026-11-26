export type RotationDegrees = 0 | 90 | 180 | 270;

export interface ImageAdjustParams {
  zoom: number;
  /** Normalized horizontal pan from -1 (leftmost) to 1 (rightmost) */
  offsetX: number;
  /** Normalized vertical pan from -1 (topmost) to 1 (bottommost) */
  offsetY: number;
  rotation: RotationDegrees;
  /** Brightness percentage (80–120, default 100) */
  brightness: number;
  /** Contrast percentage (80–120, default 100) */
  contrast: number;
}

export const DEFAULT_IMAGE_ADJUST: ImageAdjustParams = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  brightness: 100,
  contrast: 100,
};

/** 4:5 portrait output matching ProductCard (4:5), ProductDetail (4:5), and CircularGallery (0.78) */
export const ADJUST_OUTPUT_WIDTH = 960;
export const ADJUST_OUTPUT_HEIGHT = 1200;
export const MIN_IMAGE_ZOOM = 0.4;
export const MAX_IMAGE_ZOOM = 3;
/** Uniform editorial studio backdrop shared across storefront & admin photo stages */
export const PRODUCT_PHOTO_STAGE_BG = '#F3F1EC';
const ADJUST_OUTPUT_QUALITY = 0.88;

export interface CoverDrawRect {
  drawW: number;
  drawH: number;
  dx: number;
  dy: number;
  maxShiftX: number;
  maxShiftY: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function getRotatedDimensions(
  naturalWidth: number,
  naturalHeight: number,
  rotation: RotationDegrees,
): { width: number; height: number } {
  if (rotation === 90 || rotation === 270) {
    return { width: naturalHeight, height: naturalWidth };
  }
  return { width: naturalWidth, height: naturalHeight };
}

/**
 * Computes zoom factor that fits the full image inside the target frame with editorial breathing room.
 */
export function computeFitZoom(
  sourceWidth: number,
  sourceHeight: number,
  frameWidth: number,
  frameHeight: number,
  fillRatio = 0.88,
): number {
  const safeSrcW = Math.max(1, sourceWidth);
  const safeSrcH = Math.max(1, sourceHeight);
  const safeFrameW = Math.max(1, frameWidth);
  const safeFrameH = Math.max(1, frameHeight);
  const coverScale = Math.max(safeFrameW / safeSrcW, safeFrameH / safeSrcH);
  const containScale = Math.min(safeFrameW / safeSrcW, safeFrameH / safeSrcH);
  const rawZoom = (containScale / coverScale) * fillRatio;
  return Number(clamp(rawZoom, MIN_IMAGE_ZOOM, MAX_IMAGE_ZOOM).toFixed(2));
}

/**
 * Computes draw rectangle inside a target frame after zoom (0.4x..3x) and normalized pan (-1..1).
 * Works both when zoomed in (cover crop pan) and zoomed out (repositioning within studio margins).
 */
export function computeCoverDrawRect(
  sourceWidth: number,
  sourceHeight: number,
  frameWidth: number,
  frameHeight: number,
  params: Pick<ImageAdjustParams, 'zoom' | 'offsetX' | 'offsetY'>,
): CoverDrawRect {
  const safeSrcW = Math.max(1, sourceWidth);
  const safeSrcH = Math.max(1, sourceHeight);
  const safeFrameW = Math.max(1, frameWidth);
  const safeFrameH = Math.max(1, frameHeight);
  const zoom = clamp(params.zoom, MIN_IMAGE_ZOOM, MAX_IMAGE_ZOOM);
  const offsetX = clamp(params.offsetX, -1, 1);
  const offsetY = clamp(params.offsetY, -1, 1);

  const baseScale = Math.max(safeFrameW / safeSrcW, safeFrameH / safeSrcH);
  const drawW = safeSrcW * baseScale * zoom;
  const drawH = safeSrcH * baseScale * zoom;
  const maxShiftX = Math.abs(drawW - safeFrameW) / 2;
  const maxShiftY = Math.abs(drawH - safeFrameH) / 2;

  const dx = (safeFrameW - drawW) / 2 + offsetX * maxShiftX;
  const dy = (safeFrameH - drawH) / 2 + offsetY * maxShiftY;

  return { drawW, drawH, dx, dy, maxShiftX, maxShiftY };
}

/** Draws an HTMLImageElement onto a 2D canvas with rotation, zoom, pan, brightness & contrast. */
export function drawAdjustedImageOnCanvas(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  frameWidth: number,
  frameHeight: number,
  params: ImageAdjustParams,
  backdropColor: string | null = null,
): void {
  const naturalW = Math.max(1, image.naturalWidth || image.width);
  const naturalH = Math.max(1, image.naturalHeight || image.height);
  const rotated = getRotatedDimensions(naturalW, naturalH, params.rotation);
  const rect = computeCoverDrawRect(rotated.width, rotated.height, frameWidth, frameHeight, params);

  ctx.save();
  ctx.clearRect(0, 0, frameWidth, frameHeight);
  if (backdropColor) {
    ctx.fillStyle = backdropColor;
    ctx.fillRect(0, 0, frameWidth, frameHeight);
  }

  if (params.brightness !== 100 || params.contrast !== 100) {
    ctx.filter = `brightness(${params.brightness}%) contrast(${params.contrast}%)`;
  } else {
    ctx.filter = 'none';
  }

  // Translate to the center of the covered draw box, apply rotation, then draw unrotated image
  const centerX = rect.dx + rect.drawW / 2;
  const centerY = rect.dy + rect.drawH / 2;
  ctx.translate(centerX, centerY);
  ctx.rotate((params.rotation * Math.PI) / 180);

  const unrotatedW = params.rotation === 90 || params.rotation === 270 ? rect.drawH : rect.drawW;
  const unrotatedH = params.rotation === 90 || params.rotation === 270 ? rect.drawW : rect.drawH;
  ctx.drawImage(image, -unrotatedW / 2, -unrotatedH / 2, unrotatedW, unrotatedH);
  ctx.restore();
}

export async function renderAdjustedImageFile(
  image: HTMLImageElement,
  params: ImageAdjustParams,
  baseFileName = 'product-photo',
): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = ADJUST_OUTPUT_WIDTH;
  canvas.height = ADJUST_OUTPUT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung Canvas 2D untuk memproses foto.');
  }

  // Composite onto the uniform studio stage so zoomed-out exports never create alpha-edge ringing/lines
  drawAdjustedImageOnCanvas(
    ctx,
    image,
    ADJUST_OUTPUT_WIDTH,
    ADJUST_OUTPUT_HEIGHT,
    params,
    PRODUCT_PHOTO_STAGE_BG,
  );

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', ADJUST_OUTPUT_QUALITY),
  );

  if (!blob) {
    throw new Error('Gagal mengekspor hasil penyesuaian foto.');
  }

  const cleanBase = baseFileName.replace(/\.[^.]+$/, '') || 'product-photo';
  return new File([blob], `${cleanBase}.webp`, { type: 'image/webp' });
}
