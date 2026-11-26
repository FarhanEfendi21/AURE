const MAX_DIMENSION = 1600;
const OUTPUT_QUALITY = 0.85;

/**
 * Resizes and compresses JPEG/PNG/WebP image client-side before uploading to Supabase Storage
 * to keep LCP fast and storage lean (PRD 11.2 & NFR-PERF-01).
 * Safely falls back to the original File if browser Canvas APIs aren't available.
 */
export async function optimizeProductImage(file: File): Promise<File> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  // Small already-WebP images don't need re-encoding
  if (file.type === 'image/webp' && file.size <= 350 * 1024) {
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

    const targetMime = file.type === 'image/png' ? 'image/webp' : 'image/webp';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, targetMime, OUTPUT_QUALITY),
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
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
