import { describe, expect, it, vi } from 'vitest';
import {
  computeCoverDrawRect,
  computeFitZoom,
  DEFAULT_IMAGE_ADJUST,
  drawAdjustedImageOnCanvas,
  getRotatedDimensions,
} from '@/lib/image-adjuster';

describe('image-adjuster geometry', () => {
  it('centers a landscape image with object-cover framing and clamps pan bounds', () => {
    // 1600x800 landscape inside 400x500 (4:5) frame -> scale = 500/800 = 0.625 -> 1000x500
    const centered = computeCoverDrawRect(1600, 800, 400, 500, {
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
    });
    expect(centered.drawW).toBeCloseTo(1000);
    expect(centered.drawH).toBeCloseTo(500);
    expect(centered.dx).toBeCloseTo(-300);
    expect(centered.dy).toBeCloseTo(0);
    expect(centered.maxShiftX).toBeCloseTo(300);
    expect(centered.maxShiftY).toBeCloseTo(0);

    // Extreme pan values clamp strictly to [-1, 1] so no empty gaps appear
    const panned = computeCoverDrawRect(1600, 800, 400, 500, {
      zoom: 1,
      offsetX: 5,
      offsetY: -5,
    });
    expect(panned.dx).toBeCloseTo(0);
    expect(panned.dy).toBeCloseTo(0);
  });

  it('expands pan range on zoom and swaps dimensions on 90/270 degree rotation', () => {
    const rotated = getRotatedDimensions(1200, 800, 90);
    expect(rotated).toEqual({ width: 800, height: 1200 });

    const zoomed = computeCoverDrawRect(400, 500, 400, 500, {
      zoom: 2,
      offsetX: -1,
      offsetY: 1,
    });
    expect(zoomed.drawW).toBeCloseTo(800);
    expect(zoomed.drawH).toBeCloseTo(1000);
    expect(zoomed.dx).toBeCloseTo(-400);
    expect(zoomed.dy).toBeCloseTo(0);
  });

  it('preserves alpha transparency by default when drawing adjusted image on canvas', () => {
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      drawImage: vi.fn(),
      fillStyle: '',
      filter: 'none',
    } as unknown as CanvasRenderingContext2D;

    const fakeImg = { naturalWidth: 800, naturalHeight: 1000 } as HTMLImageElement;

    drawAdjustedImageOnCanvas(ctx, fakeImg, 400, 500, DEFAULT_IMAGE_ADJUST);
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 400, 500);
    expect(ctx.fillRect).not.toHaveBeenCalled();

    drawAdjustedImageOnCanvas(ctx, fakeImg, 400, 500, DEFAULT_IMAGE_ADJUST, '#F3F1EC');
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 400, 500);
  });

  it('supports zooming out below 1x with bounded inner positioning and computes fit-to-frame zoom', () => {
    // 1000x1000 square inside 400x500 frame -> contain/cover = 0.8 -> with 0.88 margin = 0.70
    const fitZoom = computeFitZoom(1000, 1000, 400, 500);
    expect(fitZoom).toBe(0.7);

    // At 0.7x on a 400x500 (4:5) image inside 400x500 frame: draw = 280x350, centered at (60, 75), shift = (60, 75)
    const shrunk = computeCoverDrawRect(400, 500, 400, 500, {
      zoom: 0.7,
      offsetX: 0,
      offsetY: 0,
    });
    expect(shrunk.drawW).toBeCloseTo(280);
    expect(shrunk.drawH).toBeCloseTo(350);
    expect(shrunk.dx).toBeCloseTo(60);
    expect(shrunk.dy).toBeCloseTo(75);
    expect(shrunk.maxShiftX).toBeCloseTo(60);
    expect(shrunk.maxShiftY).toBeCloseTo(75);

    // Panning to (+1, +1) keeps the shrunk image flush inside bottom-right without leaving the frame
    const nudged = computeCoverDrawRect(400, 500, 400, 500, {
      zoom: 0.7,
      offsetX: 1,
      offsetY: 1,
    });
    expect(nudged.dx).toBeCloseTo(120);
    expect(nudged.dy).toBeCloseTo(150);
    expect(nudged.dx + nudged.drawW).toBeCloseTo(400);
    expect(nudged.dy + nudged.drawH).toBeCloseTo(500);
  });
});
