// 16.06: a progressive JPEG cannot be checked byte by byte (photo.ts refuses it), so on the device it is decoded and drawn onto a
// canvas and saved again as a plain (baseline) JPEG. A canvas keeps only pixels: all metadata is gone by construction, and the
// photo then goes through preparePhoto like any other. Pure logic with injected decode/encode; the browser pair is below.
// Fails closed (null) wherever there is no canvas, the picture is huge, or anything throws.
export type Decoded = { width: number; height: number };
export type ReencodeDeps = { decode: (bytes: Uint8Array) => Promise<Decoded>; encode: (d: Decoded, mime: 'image/jpeg', quality: number) => Promise<Uint8Array | null> };
export const MAX_REENCODE_PIXELS = 24_000_000; // about 6000 x 4000, a large phone photo

export async function reencodeJpeg(bytes: Uint8Array, deps: ReencodeDeps | null = browserDeps()): Promise<Uint8Array | null> {
  if (!deps) return null;
  try {
    const d = await deps.decode(bytes);
    if (!(d.width > 0 && d.height > 0) || d.width * d.height > MAX_REENCODE_PIXELS) return null;
    const out = await deps.encode(d, 'image/jpeg', 0.92);
    return out && out.length > 0 ? out : null;
  } catch { return null; }
}

// Browser pair: createImageBitmap applies the photo's own orientation, so the result is upright (orientation 1).
export function browserDeps(): ReencodeDeps | null {
  const g = globalThis as { createImageBitmap?: (b: Blob, o?: object) => Promise<{ width: number; height: number; close?: () => void }>; document?: Document };
  if (typeof g.createImageBitmap !== 'function' || !g.document) return null;
  const bitmaps = new WeakMap<object, { width: number; height: number }>();
  return {
    decode: async bytes => { const bmp = await g.createImageBitmap!(new Blob([bytes as BlobPart], { type: 'image/jpeg' }), { imageOrientation: 'from-image' }); const d = { width: bmp.width, height: bmp.height }; bitmaps.set(d, bmp); return d; },
    encode: async (d, mime, q) => {
      const bmp = bitmaps.get(d); const canvas = g.document!.createElement('canvas');
      canvas.width = d.width; canvas.height = d.height;
      const ctx = canvas.getContext?.('2d');
      if (!ctx || !bmp || typeof canvas.toBlob !== 'function') return null;
      ctx.drawImage(bmp as unknown as CanvasImageSource, 0, 0);
      const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, mime, q));
      (bmp as { close?: () => void }).close?.();
      return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
    },
  };
}
