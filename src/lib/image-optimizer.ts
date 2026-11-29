const MAX_DIMENSION = 1600;
const OUTPUT_QUALITY = 0.85;
const COMPACT_FALLBACK_QUALITY = 0.72;

/**
 * Resizes, compresses, and strips EXIF/GPS metadata from JPEG/PNG/WebP images client-side
 * by re-encoding through an HTMLCanvasElement before uploading to public Supabase Storage.
 * Safely falls back to the original File only when browser Canvas APIs aren't available (e.g. SSR/tests).
 */
export async function optimizeProductImage(file: File): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  try {
    const bitmap = await loadImage(file);
    const { width, height } = bitmap;

    const longestSide = Math.max(width, height);
    const scale = longestSide > MAX_DIMENSION ? MAX_DIMENSION / longestSide : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);

    const targetMime = 'image/webp';
    let blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMime, OUTPUT_QUALITY),
    );

    // If initial WebP output grew larger than a heavily compressed input, re-encode once more
    // at compact quality rather than returning the raw file (which may retain camera EXIF/GPS tags).
    if (blob && blob.size > file.size) {
      const smallerBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, targetMime, COMPACT_FALLBACK_QUALITY),
      );
      if (smallerBlob && smallerBlob.size < blob.size) {
        blob = smallerBlob;
      }
    }

    if (!blob) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'product-photo';
    return new File([blob], `${baseName}.webp`, { type: targetMime });
  } catch {
    return file;
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}
