import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Generates crisp anti-aliased PNG icons with the AURE serif "A" monogram
 * for PWA splash covers, app icons, and Apple Touch Icon without native deps.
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
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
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

function quadBezier(p0, p1, p2, steps = 10) {
  const pts = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    pts.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    ]);
  }
  return pts;
}

function buildSerifAPolygons(scale, offset) {
  const tr = ([x, y]) => [x * scale + offset, y * scale + offset];

  const outerRaw = [
    [22.6, 6],
    [25.2, 6],
    [39.8, 40.2],
    ...quadBezier([39.8, 40.2], [40.5, 40.5], [43.5, 40.5]),
    [43.5, 42],
    [30.8, 42],
    [30.8, 40.5],
    ...quadBezier([30.8, 40.5], [33.8, 40.5], [34.4, 40.2]),
    [30.8, 31.3],
    [14.8, 31.3],
    [11.2, 40.2],
    ...quadBezier([11.2, 40.2], [11.8, 40.5], [14.5, 40.5]),
    [14.5, 42],
    [4.5, 42],
    [4.5, 40.5],
    ...quadBezier([4.5, 40.5], [7.5, 40.5], [8.1, 40.2]),
  ].map(tr);

  const holeRaw = [
    [22.9, 12.2],
    [15.36, 29.5],
    [30.01, 29.5],
  ].map(tr);

  return [outerRaw, holeRaw];
}

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function roundedRectSdf(x, y, left, top, width, height, radius) {
  const cx = left + width / 2;
  const cy = top + height / 2;
  const hx = width / 2 - radius;
  const hy = height / 2 - radius;
  const dx = Math.max(Math.abs(x - cx) - hx, 0);
  const dy = Math.max(Math.abs(y - cy) - hy, 0);
  return Math.hypot(dx, dy) - radius;
}

function renderMonogramIcon(size, { maskable = false, rounded = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const bg = [17, 24, 39]; // #111827
  const fg = [255, 255, 255];
  const hairline = [48, 54, 67]; // #111827 blended with white 0.16

  const unit = size / 512;
  const monoScale = (maskable ? 5.8 : 7.2) * unit;
  const monoOffset = (maskable ? 116.8 : 83.2) * unit;
  const polys = buildSerifAPolygons(monoScale, monoOffset);

  const frameInset = (maskable ? 72 : 44) * unit;
  const frameSize = size - frameInset * 2;
  const frameRadius = (maskable ? 64 : 76) * unit;
  const frameHalfStroke = 2.0 * unit;
  const bgRadius = 112 * unit;

  const sub = 4;
  const subStep = 1 / sub;
  const subCount = sub * sub;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;

      for (let sy = 0; sy < sub; sy++) {
        const py = y + (sy + 0.5) * subStep;
        for (let sx = 0; sx < sub; sx++) {
          const px = x + (sx + 0.5) * subStep;

          if (rounded && roundedRectSdf(px, py, 0, 0, size, size, bgRadius) > 0) {
            continue;
          }

          const inOuter = pointInPolygon(px, py, polys[0]);
          const inHole = pointInPolygon(px, py, polys[1]);

          let rgb = bg;
          if (inOuter && !inHole) {
            rgb = fg;
          } else {
            const frameDist = Math.abs(
              roundedRectSdf(px, py, frameInset, frameInset, frameSize, frameSize, frameRadius),
            );
            if (frameDist <= frameHalfStroke) {
              rgb = hairline;
            }
          }

          rSum += rgb[0];
          gSum += rgb[1];
          bSum += rgb[2];
          aSum += 255;
        }
      }

      const idx = (y * size + x) * 4;
      if (aSum === 0) {
        rgba[idx] = 0;
        rgba[idx + 1] = 0;
        rgba[idx + 2] = 0;
        rgba[idx + 3] = 0;
      } else {
        rgba[idx] = Math.round(rSum / aSum * 255);
        rgba[idx + 1] = Math.round(gSum / aSum * 255);
        rgba[idx + 2] = Math.round(bSum / aSum * 255);
        rgba[idx + 3] = Math.round(aSum / subCount);
      }
    }
  }

  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });

const targets = [
  { name: 'icon-192.png', size: 192, maskable: false, rounded: true },
  { name: 'icon-512.png', size: 512, maskable: false, rounded: true },
  { name: 'icon-maskable-512.png', size: 512, maskable: true, rounded: false },
  { name: 'apple-touch-icon.png', size: 180, maskable: false, rounded: false },
];

for (const t of targets) {
  const png = renderMonogramIcon(t.size, { maskable: t.maskable, rounded: t.rounded });
  fs.writeFileSync(path.join(outDir, t.name), png);
  console.log(`Generated public/icons/${t.name} (${png.length} bytes)`);
}
