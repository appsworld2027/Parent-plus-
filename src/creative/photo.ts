// The coach's own photo (D-V4P-13, founder 14 Dec: the coach's photo is allowed on public assets, children's photos never; the
// "no children in this photo" confirmation is required; illustrations stay the default). Pure JS, no library:
// - format check by magic bytes (JPEG, PNG, WebP only; SVG, GIF, HTML refused whatever the file name says);
// - metadata stripped before upload and before any export: JPEG APP1–APP15 and comments (EXIF, GPS, XMP, Photoshop/IPTC),
//   PNG ancillary chunks except transparency (tEXt, iTXt, zTXt, eXIf, tIME …), WebP EXIF and XMP chunks;
// - size limit 5 MB.

import { buildHuff, walkScan, type Frame, type FrameComp, type Huff } from './jpegScan';

export type PhotoMime = 'image/jpeg' | 'image/png' | 'image/webp';
// width/height: the stored pixels; displayWidth/displayHeight: after the EXIF orientation (1–8) is applied.
export type PreparedPhoto = { bytes: Uint8Array; mime: PhotoMime; ext: 'jpg' | 'png' | 'webp'; width: number; height: number; displayWidth: number; displayHeight: number; orientation: number };
// A photo as an asset reads it: prepared bytes plus the coach's confirmation that no child is in it.
export type CoachPhoto = PreparedPhoto & { noChildren: boolean };
// 'progressive': a progressive (or other non-baseline) JPEG, whose coded data this strip cannot walk yet, so it is refused.
export type PhotoResult = { ok: true; photo: PreparedPhoto } | { ok: false; reason: 'unsupported' | 'too_large' | 'corrupt' | 'progressive' };
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // the coach-photos bucket limit (#488)

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);
const tag = (b: Uint8Array, at: number) => String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
const text = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));
const concat = (parts: Uint8Array[]) => { const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out; };
const sized = (p: Omit<PreparedPhoto, 'displayWidth' | 'displayHeight' | 'orientation'>, orientation = 1): PreparedPhoto =>
  ({ ...p, orientation, displayWidth: orientation >= 5 ? p.height : p.width, displayHeight: orientation >= 5 ? p.width : p.height });

// EXIF orientation (tag 0x0112) from an APP1 "Exif\0\0" payload; 1 when absent or unreadable.
function exifOrientation(b: Uint8Array, start: number, end: number): number {
  const t = start + 6; if (end - t < 8) return 1;
  const le = b[t] === 0x49, u16 = (o: number) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
  const u32 = (o: number) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) + b[o + 3] * 2 ** 24 : b[o] * 2 ** 24 + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]));
  const ifd = t + u32(t + 4); if (ifd + 2 > end) return 1;
  const n = u16(ifd);
  for (let i = 0; i < n && ifd + 2 + i * 12 + 12 <= end; i++) { const e = ifd + 2 + i * 12; if (u16(e) === 0x0112) { const v = u16(e + 8); return v >= 1 && v <= 8 ? v : 1; } }
  return 1;
}

// JPEG: rebuilt from an ALLOW-list over the whole file (QA #489 M1): SOI, JFIF APP0, ICC APP2, Adobe APP14 (colour), tables,
// frame, every scan with its entropy data (progressive files have several, with tables in between), EOI. Everything else,
// wherever it sits (APP1 EXIF/XMP, COM, APP13, unknown markers, bytes after EOI), is dropped.
const SOF = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;
function jpeg(b: Uint8Array): PreparedPhoto | 'progressive' | null {
  // Quantisation and Huffman tables are kept per table and only if a scan actually uses them (a crafted unused table can carry text).
  type Table = { bytes: Uint8Array; used: boolean };
  const keep: (Uint8Array | Table)[] = [b.subarray(0, 2)]; let p = 2, orientation = 1, scans = 0, exifSeen = false, restart = 0;
  let frame: Frame | null = null;
  const huff = new Map<number, Huff>(); // key: class * 4 + id
  const huffTable = new Map<number, Table>(), quantTable = new Map<number, Table>(), quantOf = new Map<number, number>(); // quantOf: component id -> table id
  const out = () => concat(keep.filter(k => k instanceof Uint8Array || k.used).map(k => (k instanceof Uint8Array ? k : k.bytes)));
  const segment = (marker: number, payload: Uint8Array) => { const o = new Uint8Array(payload.length + 4); o[0] = 0xff; o[1] = marker; o[2] = (payload.length + 2) >> 8; o[3] = (payload.length + 2) & 255; o.set(payload, 4); return o; };
  while (p + 2 <= b.length) {
    if (b[p] !== 0xff) return null;
    const m = b[p + 1];
    if (m === 0xff) { p++; continue; }
    if (m === 0xd9) { keep.push(b.subarray(p, p + 2)); return frame && scans ? sized({ bytes: out(), mime: 'image/jpeg', ext: 'jpg', width: frame.width, height: frame.height }, orientation) : null; }
    if (p + 4 > b.length) return null;
    const len = (b[p + 2] << 8) | b[p + 3], end = p + 2 + len;
    if (len < 2 || end > b.length) return null;
    if (SOF(m)) {
      if (m !== 0xc0 && m !== 0xc1) return m === 0xc2 || m === 0xc6 || m === 0xca || m === 0xce ? 'progressive' : null;
      const n = b[p + 9], comps: FrameComp[] = [];
      for (let i = 0; i < n; i++) { comps.push({ id: b[p + 10 + i * 3], h: b[p + 11 + i * 3] >> 4, v: b[p + 11 + i * 3] & 15 }); quantOf.set(b[p + 10 + i * 3], b[p + 12 + i * 3] & 3); }
      frame = { height: (b[p + 5] << 8) | b[p + 6], width: (b[p + 7] << 8) | b[p + 8], comps };
      if (!frame.width || !frame.height || comps.some(c => !c.h || !c.v)) return null;
      keep.push(b.subarray(p, end));
    } else if (m === 0xc4) { // Huffman tables (one or more per segment)
      let q = p + 4;
      while (q < end) { const tc = b[q] >> 4, th = b[q] & 15, counts = b.subarray(q + 1, q + 17); const nv = counts.reduce((x, y) => x + y, 0);
        if (q + 17 + nv > end) return null;
        huff.set(tc * 4 + th, buildHuff(counts, b.subarray(q + 17, q + 17 + nv)));
        const t: Table = { bytes: segment(0xc4, b.subarray(q, q + 17 + nv)), used: false }; huffTable.set(tc * 4 + th, t); keep.push(t); q += 17 + nv; }
    } else if (m === 0xdd) { restart = (b[p + 4] << 8) | b[p + 5]; keep.push(b.subarray(p, end)); }
    else if (m === 0xdb) { // quantisation tables (one or more per segment), each kept only if a scan's component uses it
      let q = p + 4;
      while (q < end) { const size = b[q] >> 4 ? 128 : 64; if (q + 1 + size > end) return null;
        const t: Table = { bytes: segment(0xdb, b.subarray(q, q + 1 + size)), used: false }; quantTable.set(b[q] & 15, t); keep.push(t); q += 1 + size; }
    }
    else if (m === 0xe0) {
      // JFIF header rewritten with a 0 × 0 thumbnail (QA #489: the embedded thumbnail could carry the original picture or data).
      if (text(b, p + 4, 5) === 'JFIF\0' && len >= 16) keep.push(Uint8Array.from([0xff, 0xe0, 0, 16, ...b.subarray(p + 4, p + 16), 0, 0]));
    } else if (m === 0xe2 && text(b, p + 4, 12) === 'ICC_PROFILE\0') keep.push(b.subarray(p, end));
    else if (m === 0xee && text(b, p + 4, 5) === 'Adobe') keep.push(b.subarray(p, end));
    else if (m === 0xe1 && !exifSeen && text(b, p + 4, 6) === 'Exif\0\0') { exifSeen = true; orientation = exifOrientation(b, p + 4, end); } // read, then drop
    else if (m === 0xda) {
      if (!frame) return null;
      const ns = b[p + 4], scan: { id: number; dc: Huff; ac: Huff }[] = [];
      for (let i = 0; i < ns; i++) { const sel = b[p + 6 + i * 2], dc = huff.get(sel >> 4), ac = huff.get(4 + (sel & 15)); if (!dc || !ac) return null; scan.push({ id: b[p + 5 + i * 2], dc, ac });
        const q = quantTable.get(quantOf.get(b[p + 5 + i * 2]) ?? -1); if (q) q.used = true;
        const hd = huffTable.get(sel >> 4), ha = huffTable.get(4 + (sel & 15)); if (hd) hd.used = true; if (ha) ha.used = true; }
      keep.push(b.subarray(p, end));
      const stop = walkScan(b, end, frame, scan, restart); // exactly the coded picture, nothing after it
      if (stop === null) return null;
      keep.push(b.subarray(end, stop)); scans++;
      p = stop;
      while (p + 1 < b.length && !(b[p] === 0xff && b[p + 1] !== 0x00 && !(b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7))) p++; // hidden bytes dropped
      if (p + 1 >= b.length) return null;
      continue;
    }
    // everything else (APP1 EXIF/XMP, APP3–APP13, APP15, COM, unknown) is dropped
    p = end;
  }
  return null;
}

// PNG: image and colour chunks only; everything else (text, EXIF, time, private chunks) and anything after IEND dropped.
const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'iCCP', 'sRGB', 'gAMA', 'cHRM']);
function png(b: Uint8Array): PreparedPhoto | null {
  const keep: Uint8Array[] = [b.subarray(0, 8)]; let p = 8, w = 0, h = 0;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  while (p + 12 <= b.length) {
    const len = dv.getUint32(p), type = tag(b, p + 4);
    if (p + 12 + len > b.length) return null;
    if (type === 'IHDR') { w = dv.getUint32(p + 8); h = dv.getUint32(p + 12); }
    if (PNG_KEEP.has(type)) keep.push(b.subarray(p, p + 12 + len));
    p += 12 + len;
    if (type === 'IEND') return w && h ? sized({ bytes: concat(keep), mime: 'image/png', ext: 'png', width: w, height: h }) : null;
  }
  return null;
}

// WebP: parsed only up to the RIFF size; known image chunks only (QA #489 M1); VP8X EXIF/XMP flags cleared.
const WEBP_KEEP = new Set(['VP8X', 'VP8 ', 'VP8L', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);
function webp(b: Uint8Array): PreparedPhoto | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 20) return null;
  const limit = dv.getUint32(4, true) + 8;
  if (limit > b.length) return null;
  const keep: Uint8Array[] = []; let p = 12, w = 0, h = 0, icc = false;
  while (p + 8 <= limit) {
    const id = tag(b, p), len = dv.getUint32(p + 4, true), padded = len + (len & 1);
    if (p + 8 + len > limit) return null;
    if (WEBP_KEEP.has(id)) {
      const c = b.slice(p, Math.min(limit, p + 8 + padded));
      if (id === 'VP8X') { w = 1 + (c[12] | (c[13] << 8) | (c[14] << 16)); h = 1 + (c[15] | (c[16] << 8) | (c[17] << 16)); }
      if (id === 'ICCP') icc = true;
      if (id === 'VP8 ' && !w && len >= 10) { w = (b[p + 14] | (b[p + 15] << 8)) & 0x3fff; h = (b[p + 16] | (b[p + 17] << 8)) & 0x3fff; }
      if (id === 'VP8L' && !w && len >= 5) { const v = b[p + 9] | (b[p + 10] << 8) | (b[p + 11] << 16) | (b[p + 12] << 24); w = (v & 0x3fff) + 1; h = ((v >>> 14) & 0x3fff) + 1; }
      keep.push(c);
    }
    p += 8 + padded;
  }
  const vp8x = keep.find(c => tag(c, 0) === 'VP8X');
  if (vp8x) vp8x[8] = (vp8x[8] & ~0x2c) | (icc ? 0x20 : 0);
  const body = concat(keep), out = new Uint8Array(12 + body.length);
  out.set(b.subarray(0, 12)); out.set(body, 12);
  new DataView(out.buffer).setUint32(4, out.length - 8, true);
  return w && h ? sized({ bytes: out, mime: 'image/webp', ext: 'webp', width: w, height: h }) : null;
}

export function preparePhoto(bytes: Uint8Array): PhotoResult {
  if (!(bytes instanceof Uint8Array)) return { ok: false, reason: 'unsupported' };
  const kind: ((b: Uint8Array) => PreparedPhoto | 'progressive' | null) | null = startsWith(bytes, [0xff, 0xd8, 0xff]) ? jpeg : startsWith(bytes, [137, 80, 78, 71, 13, 10, 26, 10]) ? png
    : bytes.length >= 12 && tag(bytes, 0) === 'RIFF' && tag(bytes, 8) === 'WEBP' ? webp : null;
  if (!kind) return { ok: false, reason: 'unsupported' };
  if (bytes.length > MAX_PHOTO_BYTES) return { ok: false, reason: 'too_large' };
  const photo = kind(bytes);
  if (photo === 'progressive') return { ok: false, reason: 'progressive' };
  return photo ? { ok: true, photo } : { ok: false, reason: 'corrupt' };
}

// QA #489 M2: the copy that is uploaded keeps ONE thing from the EXIF, the orientation, in a minimal APP1 written here (no camera,
// GPS, dates), so browsers show a phone portrait upright. Assets and PDFs use photo.bytes and rotate it themselves.
export function uploadBytes(photo: PreparedPhoto): Uint8Array {
  if (photo.mime !== 'image/jpeg' || photo.orientation === 1) return photo.bytes;
  const tiff = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, photo.orientation, 0, 0, 0, 0, 0, 0];
  const payload = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const app1 = Uint8Array.from([0xff, 0xe1, (payload.length + 2) >> 8, (payload.length + 2) & 255, ...payload]);
  return concat([photo.bytes.subarray(0, 2), app1, photo.bytes.subarray(2)]);
}

// Render/export time: re-strip the bytes (defence in depth) and keep the orientation read when the photo was prepared
// (the stripped bytes no longer carry it). null when the bytes are not a valid image.
// The walk is remembered per byte array (about 0.2 s for a 2 MB photo), so card, picture, poster and brochure walk it once.
const walked = new WeakMap<Uint8Array, PhotoResult>();
export function restrip(photo: CoachPhoto): PreparedPhoto | null {
  let r = walked.get(photo.bytes);
  if (!r) { r = preparePhoto(photo.bytes); walked.set(photo.bytes, r); }
  if (!r.ok) return null;
  const o = r.photo.orientation !== 1 ? r.photo.orientation : Number.isInteger(photo.orientation) && photo.orientation >= 1 && photo.orientation <= 8 ? photo.orientation : 1;
  return sized(r.photo, o);
}

// The one rule for the picker's Save button and its handler: a prepared photo AND the explicit no-children tick.
export const canSavePhoto = (photo: PreparedPhoto | null, noChildren: boolean) => !!photo && noChildren === true;

// Storage path for #488's private coach-photos bucket: <opaque photo folder>/<photo id>.<ext>. The folder is
// get_my_coach_page.photo_folder (a UUID, never the auth user id); the id is 1–60 of A-Z a-z 0-9 _ - as the server's check
// allows. #488's uploadPagePhoto builds the same shape itself; this is for screens that need the path. Anything else → null.
export function photoPath(folder: string, photo: PreparedPhoto, photoId = 'coach-photo'): string | null {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(folder) && /^[A-Za-z0-9_-]{1,60}$/.test(photoId) ? `${folder}/${photoId}.${photo.ext}` : null;
}

// SVG/PDF transform for an EXIF orientation, as (a b c d) in screen coordinates (y down), about the image centre.
export const ORIENT: Record<number, [number, number, number, number]> = { 1: [1, 0, 0, 1], 2: [-1, 0, 0, 1], 3: [-1, 0, 0, -1], 4: [1, 0, 0, -1], 5: [0, 1, 1, 0], 6: [0, 1, -1, 0], 7: [0, -1, -1, 0], 8: [0, -1, 1, 0] };

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function base64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < b.length ? B64[n & 63] : '=');
  }
  return s;
}
