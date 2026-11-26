import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Generates crisp solid PNG icons for PWA manifest and Apple Touch Icon
 * without external binary dependencies.
 */
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([lenBuf, combined, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderMonogramIcon(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const bg = [17, 24, 39, 255]; // #111827
  const fg = [255, 255, 255, 255]; // #FFFFFF
  const border = [255, 255, 255, 42]; // subtle hairline frame

  // Safe area padding (maskable needs ~20% margin; standard ~10%)
  const pad = maskable ? size * 0.28 : size * 0.22;
  const left = pad;
  const right = size - pad;
  const top = pad;
  const bottom = size - pad;
  const stroke = Math.max(4, Math.round((right - left) * 0.19));

  const frameInset = maskable ? size * 0.14 : size * 0.085;
  const frameWidth = Math.max(2, Math.round(size * 0.01));

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = bg;

      // Subtle inner hairline frame
      const inFrameX = x >= frameInset && x <= size - frameInset;
      const inFrameY = y >= frameInset && y <= size - frameInset;
      const onFrameEdge =
        inFrameX &&
        inFrameY &&
        (x < frameInset + frameWidth ||
          x > size - frameInset - frameWidth ||
          y < frameInset + frameWidth ||
          y > size - frameInset - frameWidth);

      if (onFrameEdge) {
        // Alpha blend hairline over bg
        const a = border[3] / 255;
        color = [
          Math.round(bg[0] * (1 - a) + border[0] * a),
          Math.round(bg[1] * (1 - a) + border[1] * a),
          Math.round(bg[2] * (1 - a) + border[2] * a),
          255,
        ];
      }

      // Geometric "A" letterform for AURE
      if (x >= left && x <= right && y >= top && y <= bottom) {
        const t = (y - top) / Math.max(1, bottom - top);
        const centerX = (left + right) / 2;
        const halfSpan = ((right - left) / 2) * t;
        const leftLegCenter = centerX - halfSpan;
        const rightLegCenter = centerX + halfSpan;
        const onLeftLeg = Math.abs(x - leftLegCenter) <= stroke * 0.52;
        const onRightLeg = Math.abs(x - rightLegCenter) <= stroke * 0.52;
        const crossbarY = top + (bottom - top) * 0.66;
        const onCrossbar =
          Math.abs(y - crossbarY) <= stroke * 0.45 &&
          x >= leftLegCenter &&
          x <= rightLegCenter;

        if (onLeftLeg || onRightLeg || onCrossbar) {
          color = fg;
        }
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = color[0];
      rgba[idx + 1] = color[1];
      rgba[idx + 2] = color[2];
      rgba[idx + 3] = color[3];
    }
  }

  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const targets = [
  { name: 'icon-192.png', size: 192, maskable: false },
  { name: 'icon-512.png', size: 512, maskable: false },
  { name: 'icon-maskable-512.png', size: 512, maskable: true },
  { name: 'apple-touch-icon.png', size: 180, maskable: false },
];

for (const t of targets) {
  const png = renderMonogramIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(outDir, t.name), png);
  console.log(`Generated public/icons/${t.name} (${png.length} bytes)`);
}
