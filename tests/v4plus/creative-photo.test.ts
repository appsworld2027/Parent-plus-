// Coach's own photo on public assets (D-V4P-13 as decided by the founder 14 Dec: coach photos allowed, children's never; a
// "no children in this photo" confirmation is required; illustrations stay the default). Lane L9, branch v4plus/w3-creative-3.
// Requirements: 9.01 card, 9.02 DP, 9.07 poster (photo optional), 16.06 engine (metadata stripped before upload and export).
// Contract test: imports only src/creative/index.ts. Fictional data and synthetic image bytes only.
import { crc32, inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { V4_THEME } from '../../src/identity';
import { encodePng, MAX_PHOTO_BYTES, photoPath, preparePhoto, renderAsset, type CoachPhoto } from '../../src/creative';
import { ascii, CTX, has, jpegWithExif, publishedSnap } from './creative-fixtures';

const chunk = (type: string, body: number[]) => { const t = Buffer.from(type, 'latin1'), b = Buffer.from(body), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(b.length); crc.writeUInt32BE(crc32(Buffer.concat([t, b]))); return [...len, ...t, ...b, ...crc]; };
function pngWithMetadata(): { png: Uint8Array; pixels: number[] } {
  const pixels = [255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 9, 9, 9, 255];
  const base = encodePng(2, 2, new Uint8Array(pixels));
  const ihdrEnd = 8 + 25;
  const extra = [...chunk('tEXt', [...ascii('Comment'), 0, ...ascii('secret')]), ...chunk('eXIf', ascii('MM GPSLatitude 12.97')), ...chunk('tIME', [7, 234, 12, 14, 9, 0, 0])];
  return { png: Uint8Array.from([...base.slice(0, ihdrEnd), ...extra, ...base.slice(ihdrEnd)]), pixels };
}
const riffChunk = (id: string, body: number[]) => { const len = Buffer.alloc(4); len.writeUInt32LE(body.length); return [...ascii(id), ...len, ...body, ...(body.length % 2 ? [0] : [])]; };
function webpWithMetadata(): Uint8Array {
  const body = [...ascii('WEBP'), ...riffChunk('VP8X', [0x0c, 0, 0, 0, 159, 0, 0, 119, 0, 0]), ...riffChunk('VP8 ', [1, 2, 3, 4, 5]), ...riffChunk('EXIF', ascii('MM GPSLatitude 12.97')), ...riffChunk('XMP ', ascii('<x:xmpmeta>author</x:xmpmeta>'))];
  const size = Buffer.alloc(4); size.writeUInt32LE(body.length);
  return Uint8Array.from([...ascii('RIFF'), ...size, ...body]);
}
const readPngPixels = (png: Uint8Array) => {
  const types: string[] = []; const idat: Buffer[] = []; let p = 8; const b = Buffer.from(png);
  while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8); types.push(type); if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len)); p += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)); return { types, pixels: [...raw.subarray(1, 9), ...raw.subarray(10, 18)] };
};

describe('16.06 photo preparation: format check and metadata stripping (nothing private leaves the device)', () => {
  it('16.06 a JPEG loses EXIF/GPS, comments and Photoshop blocks but keeps the image segments', () => {
    const r = preparePhoto(jpegWithExif());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.photo.mime).toBe('image/jpeg');
    for (const s of ['Exif', 'GPS', 'PhoneCo', 'secret', 'Riya', 'Photoshop', '8BIM']) expect(has(r.photo.bytes, s), s).toBe(false);
    expect([...r.photo.bytes.slice(0, 2)]).toEqual([0xff, 0xd8]);
    expect([...r.photo.bytes.slice(-2)]).toEqual([0xff, 0xd9]);
    expect(has(r.photo.bytes, 'JFIF')).toBe(true);
    expect([...r.photo.bytes.slice(-7)]).toEqual([0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9]); // scan data copied untouched
    expect(r.photo).toMatchObject({ width: 160, height: 120 });
  });
  it('16.06 a PNG keeps only image chunks (text, EXIF and time removed) and the pixels are unchanged', () => {
    const { png, pixels } = pngWithMetadata();
    expect(has(png, 'secret')).toBe(true);
    const r = preparePhoto(png);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const out = readPngPixels(r.photo.bytes);
    expect(out.types).toEqual(['IHDR', 'IDAT', 'IEND']);
    expect(out.pixels).toEqual(pixels);
    expect(has(r.photo.bytes, 'GPS')).toBe(false);
    expect(r.photo).toMatchObject({ mime: 'image/png', width: 2, height: 2 });
  });
  it('16.06 a WebP loses its EXIF and XMP chunks, the VP8X flags are cleared and the RIFF size is right', () => {
    const r = preparePhoto(webpWithMetadata());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const b = Buffer.from(r.photo.bytes);
    expect(has(r.photo.bytes, 'EXIF') || has(r.photo.bytes, 'XMP') || has(r.photo.bytes, 'GPS') || has(r.photo.bytes, 'author')).toBe(false);
    expect(b.readUInt32LE(4)).toBe(b.length - 8);
    expect(b[20] & 0x0c).toBe(0);
    expect(r.photo).toMatchObject({ mime: 'image/webp', width: 160, height: 120 });
  });
  it('16.06 anything that is not a JPEG, PNG or WebP is refused, whatever its name says', () => {
    for (const bytes of [Uint8Array.from(ascii('GIF89a....')), Uint8Array.from(ascii('<svg xmlns="http://www.w3.org/2000/svg"/>')), Uint8Array.from(ascii('<html>')), new Uint8Array(0)])
      expect(preparePhoto(bytes)).toEqual({ ok: false, reason: 'unsupported' });
  });
  it('16.06 a damaged file fails closed (corrupt), a file over 5 MB is too large', () => {
    expect(preparePhoto(jpegWithExif().slice(0, 30))).toEqual({ ok: false, reason: 'corrupt' });
    expect(preparePhoto(Uint8Array.from([...pngWithMetadata().png.slice(0, 20)]))).toEqual({ ok: false, reason: 'corrupt' });
    const big = new Uint8Array(MAX_PHOTO_BYTES + 1); big.set(jpegWithExif());
    expect(preparePhoto(big)).toEqual({ ok: false, reason: 'too_large' });
  });
  it('16.06 the storage path is <user id>/coach-photo.<ext> (bucket coach-photos, #488) and refuses odd user ids', () => {
    const r = preparePhoto(jpegWithExif());
    if (!r.ok) throw new Error('prepare');
    expect(photoPath('5b1d2c3e-4f5a-4b7c-8d9e-0f1a2b3c4d5e', r.photo)).toBe('5b1d2c3e-4f5a-4b7c-8d9e-0f1a2b3c4d5e/coach-photo.jpg');
    for (const uid of ['', '../x', 'a/b', '5b1d2c3e-4f5a-4b7c-8d9e-0f1a2b3c4d5e/..']) expect(photoPath(uid, r.photo)).toBeNull();
  });
});

describe('D-V4P-13: the coach photo on the card, picture and poster', () => {
  const prepared = () => { const r = preparePhoto(jpegWithExif()); if (!r.ok) throw new Error('prepare'); return r.photo; };
  const photo = (noChildren = true): CoachPhoto => ({ ...prepared(), noChildren });
  it('9.01 / 9.02 / 9.07 with a confirmed photo, card, picture and poster carry one clipped image as a data URI, stripped of EXIF', () => {
    for (const k of ['card', 'dp', 'poster'] as const) {
      const r = renderAsset(k, publishedSnap({ photo: photo() }), V4_THEME, CTX);
      if (!r.ok) throw new Error(JSON.stringify(r));
      const imgs = r.asset.svg.match(/<image [^>]*>/g) ?? [];
      expect(imgs.length, k).toBe(1);
      expect(imgs[0]!).toMatch(/href="data:image\/jpeg;base64,[A-Za-z0-9+/=]+"/);
      expect(imgs[0]!).toMatch(/clip-path="url\(#coach-photo-[a-z]+\)"/);
      const b64 = imgs[0]!.match(/base64,([^"]+)/)![1];
      expect(has(Uint8Array.from(Buffer.from(b64, 'base64')), 'Exif')).toBe(false);
      expect(r.asset.svg).not.toMatch(/href="(?!data:image\/(jpeg|png|webp);base64,)/);
    }
  });
  it('9.02 the photo stays inside the circle WhatsApp crops to', () => {
    const r = renderAsset('dp', publishedSnap({ photo: photo() }), V4_THEME, CTX);
    if (!r.ok) throw new Error('dp');
    const c = r.asset.svg.match(/<clipPath id="coach-photo-dp"><circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/)!.slice(1).map(Number);
    expect(Math.hypot(c[0] - 320, c[1] - 320) + c[2]).toBeLessThanOrEqual(300);
  });
  it('D-V4P-13 the group icon, welcome image and Status never show a photo (illustrations only there)', () => {
    for (const k of ['group', 'welcome', 'status'] as const) {
      const r = renderAsset(k, publishedSnap({ photo: photo() }), V4_THEME, CTX);
      if (!r.ok) throw new Error(k);
      expect(r.asset.svg, k).not.toMatch(/<image/);
    }
  });
  it('D-V4P-13 without the "no children in this photo" confirmation nothing renders (fail closed)', () => {
    for (const k of ['card', 'dp', 'poster'] as const)
      expect(renderAsset(k, publishedSnap({ photo: photo(false) }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'photo_unconfirmed' });
    expect(renderAsset('card', publishedSnap({ photo: { ...photo(), noChildren: 'yes' as unknown as boolean } }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'photo_unconfirmed' });
  });
  it('16.06 a photo whose bytes are not a valid image fails closed even if confirmed', () => {
    expect(renderAsset('card', publishedSnap({ photo: { ...photo(), bytes: Uint8Array.from(ascii('<svg onload=x>')) } }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'photo_invalid' });
  });
  it('D-V4P-13 no photo: the default stays illustrations only (no image element)', () => {
    for (const k of ['card', 'dp', 'poster'] as const) {
      const r = renderAsset(k, publishedSnap(), V4_THEME, CTX);
      if (!r.ok) throw new Error(k);
      expect(r.asset.svg).not.toMatch(/<image/);
    }
  });
});
