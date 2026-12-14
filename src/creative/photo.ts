// The coach's own photo (D-V4P-13, founder 14 Dec: the coach's photo is allowed on public assets, children's photos never; the
// "no children in this photo" confirmation is required; illustrations stay the default). Pure JS, no library:
// - format check by magic bytes (JPEG, PNG, WebP only; SVG, GIF, HTML refused whatever the file name says);
// - metadata stripped before upload and before any export: JPEG APP1–APP15 and comments (EXIF, GPS, XMP, Photoshop/IPTC),
//   PNG ancillary chunks except transparency (tEXt, iTXt, zTXt, eXIf, tIME …), WebP EXIF and XMP chunks;
// - size limit 5 MB.

export type PhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';
export type PreparedPhoto = { bytes: Uint8Array; mime: PhotoMime; ext: 'jpg' | 'png' | 'webp'; width: number; height: number };
// A photo as an asset reads it: prepared bytes plus the coach's confirmation that no child is in it.
export type CoachPhoto = PreparedPhoto & { noChildren: boolean };
export type PhotoResult = { ok: true; photo: PreparedPhoto } | { ok: false; reason: 'unsupported' | 'too_large' | 'corrupt' };
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);
const tag = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
const concat = (parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };

function jpeg(b: Uint8Array): PreparedPhoto | null {
  const keep: Uint8Array[] = [b.subarray(0, 2)]; let p = 2, w = 0, h = 0;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) return null;
    const m = b[p + 1];
    if (m === 0xff) { p++; continue; }
    const len = (b[p + 2] << 8) | b[p + 3];
    if (len < 2 || p + 2 + len > b.length) return null;
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = (b[p + 5] << 8) | b[p + 6]; w = (b[p + 7] << 8) | b[p + 8]; }
    const drop = (m >= 0xe1 && m <= 0xef) || m === 0xfe; // APP1–APP15 and COM carry EXIF, GPS, XMP, IPTC, comments
    if (!drop) keep.push(b.subarray(p, p + 2 + len));
    if (m === 0xda) { // start of scan: the rest is image data up to EOI
      const rest = b.subarray(p + 2 + len);
      if (rest.length < 2 || rest[rest.length - 2] !== 0xff || rest[rest.length - 1] !== 0xd9) return null;
      keep.push(rest);
      return w && h ? { bytes: concat(keep), mime: 'image/jpeg', ext: 'jpg', width: w, height: h } : null;
    }
    p += 2 + len;
  }
  return null;
}

const CRITICAL = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS']);
function png(b: Uint8Array): PreparedPhoto | null {
  const keep: Uint8Array[] = [b.subarray(0, 8)]; let p = 8, w = 0, h = 0, end = false;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  while (p + 12 <= b.length) {
    const len = dv.getUint32(p), type = tag(b, p + 4);
    if (p + 12 + len > b.length) return null;
    if (type === 'IHDR') { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); }
    if (CRITICAL.has(type)) keep.push(b.subarray(p, p + 12 + len));
    p += 12 + len;
    if (type === 'IEND') { end = true; break; }
  }
  return end && w && h ? { bytes: concat(keep), mime: 'image/png', ext: 'png', width: w, height: h } : null;
}

function webp(b: Uint8Array): PreparedPhoto | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 20 || dv.getUint32(4, true) + 8 > b.length) return null;
  const keep: Uint8Array[] = []; let p = 12, w = 0, h = 0;
  while (p + 8 <= b.length) {
    const id = tag(b, p), len = dv.getUint32(p + 4, true), padded = len + (len & 1);
    if (p + 8 + len > b.length) return null;
    if (id === 'EXIF' || id === 'XMP ') { p += 8 + padded; continue; }
    const c = b.slice(p, Math.min(b.length, p + 8 + padded));
    if (id === 'VP8X') { c[8] &= ~0x0c; w = 1 + (c[12] | (c[13] << 8) | (c[14] << 16)); h = 1 + (c[15] | (c[16] << 8) | (c[17] << 16)); }
    if (id === 'VP8 ' && !w && len >= 10) { w = (b[p + 14] | (b[p + 15] << 8)) & 0x3fff; h = (b[p + 16] | (b[p + 17] << 8)) & 0x3fff; }
    if (id === 'VP8L' && !w && len >= 5) { const v = b[p + 9] | (b[p + 10] << 8) | (b[p + 11] << 16) | (b[p + 12] << 24); w = (v & 0x3fff) + 1; h = ((v >>> 14) & 0x3fff) + 1; }
    keep.push(c); p += 8 + padded;
  }
  const body = concat(keep);
  const out = new Uint8Array(12 + body.length);
  out.set(b.subarray(0, 12)); out.set(body, 12);
  new DataView(out.buffer).setUint32(4, out.length - 8, true);
  return w && h ? { bytes: out, mime: 'image/webp', ext: 'webp', width: w, height: h } : null;
}

export function preparePhoto(bytes: Uint8Array): PhotoResult {
  if (!(bytes instanceof Uint8Array)) return { ok: false, reason: 'unsupported' };
  const kind = startsWith(bytes, [0xff, 0xd8, 0xff]) ? jpeg : startsWith(bytes, [137, 80, 78, 71, 13, 10, 26, 10]) ? png
    : bytes.length >= 12 && tag(bytes, 0) === 'RIFF' && tag(bytes, 8) === 'WEBP' ? webp : null;
  if (!kind) return { ok: false, reason: 'unsupported' };
  if (bytes.length > MAX_PHOTO_BYTES) return { ok: false, reason: 'too_large' };
  const photo = kind(bytes);
  return photo ? { ok: true, photo } : { ok: false, reason: 'corrupt' };
}

// Storage path for #488's bucket coach-photos: <auth user id>/coach-photo.<ext>. Anything that is not a plain UUID is refused.
export function photoPath(userId: string, photo: PreparedPhoto): string | null {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(userId) ? `${userId}/coach-photo.${photo.ext}` : null;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function base64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < b.length ? B64[n & 63] : '=');
  }
  return s;
}
