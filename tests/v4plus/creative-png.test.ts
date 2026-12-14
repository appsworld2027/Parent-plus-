// Module 22 PNG export (requirement 16.06 asset engine: rendered to PNG client-side with free code; 9.09 QR download).
// A small pure-JS PNG encoder (stored deflate blocks, CRC-32, Adler-32): no paid service, no native module.
// Contract test: imports only src/creative/index.ts. Fictional data only.
import { inflateSync } from 'node:zlib';
import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { V4_THEME } from '../../src/identity';
import { encodePng, qrPng } from '../../src/creative';

const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
// Minimal PNG reader for the test: reads IHDR and the IDAT stream, removes the per-row filter byte (filter 0 only).
function readPng(png: Uint8Array) {
  expect([...png.slice(0, 8)]).toEqual(SIG);
  const dv = new DataView(png.buffer, png.byteOffset, png.byteLength);
  let p = 8, width = 0, height = 0; const idat: Uint8Array[] = []; const types: string[] = [];
  while (p < png.length) {
    const len = dv.getUint32(p); const type = String.fromCharCode(...png.slice(p + 4, p + 8)); types.push(type);
    const body = png.slice(p + 8, p + 8 + len);
    if (type === 'IHDR') { width = dv.getUint32(p + 8); height = dv.getUint32(p + 12); expect([...body.slice(8, 10)]).toEqual([8, 6]); }
    if (type === 'IDAT') idat.push(body);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) { expect(raw[y * (width * 4 + 1)]).toBe(0); rgba.set(raw.subarray(y * (width * 4 + 1) + 1, (y + 1) * (width * 4 + 1)), y * width * 4); }
  return { width, height, rgba, types };
}

describe('16.06 PNG encoder', () => {
  it('16.06 encodes RGBA pixels into a valid PNG that decodes back to the same pixels', () => {
    const w = 3, h = 2, px = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 12, 34, 56, 255, 0, 0, 0, 0, 200, 100, 50, 128]);
    const out = readPng(encodePng(w, h, px));
    expect(out).toMatchObject({ width: 3, height: 2 });
    expect([...out.rgba]).toEqual([...px]);
    expect(out.types).toEqual(['IHDR', 'IDAT', 'IEND']);
  });
  it('16.06 large images (over one 65535-byte deflate block) still round-trip', () => {
    const w = 300, h = 300, px = new Uint8Array(w * h * 4).map((_, i) => (i * 7) % 256);
    expect([...readPng(encodePng(w, h, px)).rgba]).toEqual([...px]);
  });
  it('16.06 rejects a pixel buffer whose size does not match width × height × 4', () => {
    expect(() => encodePng(2, 2, new Uint8Array(15))).toThrow(/size/);
  });
});

describe('9.09 QR PNG download', () => {
  it('9.09 qrPng produces a PNG that scans back to the page URL (plain and branded)', () => {
    const url = 'https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e';
    for (const style of ['plain', 'branded'] as const) {
      const img = readPng(qrPng(url, style, V4_THEME, 4));
      expect(jsQR(img.rgba, img.width, img.height)?.data).toBe(url);
    }
  });
});
