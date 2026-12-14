// Pure-JS PNG encoder (16.06 asset engine; 9.09 QR download). RGBA 8-bit, filter 0, zlib with stored (uncompressed)
// deflate blocks: always valid, no native module, no paid service. Sizes here are small (QR ≈ 150 KB at scale 8).
import { qrColours, qrMatrix, QUIET_MODULES } from './qr';
import type { CoachTheme } from '../identity';
import type { QrStyle } from './types';

const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(bytes: Uint8Array, start = 0, end = bytes.length): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function adler32(bytes: Uint8Array): number {
  let a = 1, b = 0;
  for (let i = 0; i < bytes.length; i++) { a = (a + bytes[i]) % 65521; b = (b + a) % 65521; }
  return ((b << 16) | a) >>> 0;
}
function zlibStored(raw: Uint8Array): Uint8Array {
  const blocks = Math.max(1, Math.ceil(raw.length / 65535));
  const out = new Uint8Array(2 + raw.length + blocks * 5 + 4);
  out[0] = 0x78; out[1] = 0x01;
  let p = 2;
  for (let b = 0; b < blocks; b++) {
    const start = b * 65535, len = Math.min(65535, raw.length - start);
    out[p++] = b === blocks - 1 ? 1 : 0;
    out[p++] = len & 255; out[p++] = len >> 8; out[p++] = ~len & 255; out[p++] = (~len >> 8) & 255;
    out.set(raw.subarray(start, start + len), p); p += len;
  }
  const ad = adler32(raw);
  out[p++] = ad >>> 24; out[p++] = (ad >>> 16) & 255; out[p++] = (ad >>> 8) & 255; out[p++] = ad & 255;
  return out;
}
function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + body.length), dv = new DataView(out.buffer);
  dv.setUint32(0, body.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(body, 8);
  dv.setUint32(8 + body.length, crc32(out, 4, 8 + body.length));
  return out;
}

export function encodePng(width: number, height: number, rgba: Uint8Array | Uint8ClampedArray): Uint8Array {
  if (rgba.length !== width * height * 4) throw new Error(`PNG pixel buffer size ${rgba.length} does not match ${width}×${height}×4`);
  const ihdr = new Uint8Array(13), dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width); dv.setUint32(4, height); ihdr[8] = 8; ihdr[9] = 6;
  const raw = new Uint8Array(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlibStored(raw)), chunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let p = 0; for (const part of parts) { out.set(part, p); p += part.length; }
  return out;
}

const rgb = (c: string) => { const v = parseInt(c.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

// Matrix to RGBA pixels with the quiet zone (default black on white).
export function matrixToRgba(matrix: boolean[][], opts: { scale?: number; dark?: string; light?: string } = {}) {
  const scale = opts.scale ?? 8, n = matrix.length, side = (n + 2 * QUIET_MODULES) * scale;
  const d = rgb(opts.dark ?? '#000000'), l = rgb(opts.light ?? '#FFFFFF');
  const data = new Uint8Array(side * side * 4);
  for (let py = 0; py < side; py++) for (let px = 0; px < side; px++) {
    const mx = Math.floor(px / scale) - QUIET_MODULES, my = Math.floor(py / scale) - QUIET_MODULES;
    const c = mx >= 0 && my >= 0 && mx < n && my < n && matrix[my][mx] ? d : l, i = (py * side + px) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  return { width: side, height: side, data };
}

// 9.09 download: the page QR as a PNG.
export function qrPng(url: string, style: QrStyle, theme: CoachTheme, scale = 8): Uint8Array {
  const img = matrixToRgba(qrMatrix(url), { scale, ...qrColours(style, theme) });
  return encodePng(img.width, img.height, img.data);
}
