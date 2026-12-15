// Coach's own photo on public assets (D-V4P-13 as decided by the founder 14 Dec: coach photos allowed, children's never; a
// "no children in this photo" confirmation is required; illustrations stay the default). Lane L9, branch v4plus/w3-creative-3.
// Requirements: 9.01 card, 9.02 DP, 9.07 poster (photo optional), 16.06 engine (metadata stripped before upload and export).
// Contract test: imports only src/creative/index.ts. Fictional data and synthetic image bytes only.
import { crc32, inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { V4_THEME } from '../../src/identity';
import { canSavePhoto, encodePng, MAX_PHOTO_BYTES, photoPath, preparePhoto, renderAsset, uploadBytes, type CoachPhoto } from '../../src/creative';
import { ascii, CTX, has, jpegBytes, jpegWithExif, jpegWithHiddenMetadata, jpegWithJunkBeforeEoi, jpegWithOrientation, jpegWithThumbnail, publishedSnap, scanTail } from './creative-fixtures';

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
    expect(scanTail(r.photo.bytes)).toEqual(scanTail(jpegBytes('b420'))); // the coded picture is copied untouched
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
  it('16.06 the storage path is <opaque photo folder>/coach-photo.<ext> (#488 photo_folder, a UUID; never the user id) and refuses odd folders', () => {
    const r = preparePhoto(jpegWithExif());
    if (!r.ok) throw new Error('prepare');
    expect(photoPath('5b1d2c3e-4f5a-4b7c-8d9e-0f1a2b3c4d5e', r.photo)).toBe('5b1d2c3e-4f5a-4b7c-8d9e-0f1a2b3c4d5e/coach-photo.jpg');
    for (const folder of ['', '../x', 'a/b', '5b1d2c3e-4f5a-4b7c-8d9e-0f1a2b3c4d5e/..', 'ananya']) expect(photoPath(folder, r.photo)).toBeNull();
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

describe('QA #489 M1: nothing private survives anywhere in the file', () => {
  it('16.06 JPEG: metadata between scans, before EOI and after EOI is dropped; scans, ICC and Adobe colour data kept', () => {
    const r = preparePhoto(jpegWithHiddenMetadata());
    if (!r.ok) throw new Error(r.reason);
    for (const s of ['GPS', 'Exif', 'PhoneCo', 'hidden', 'Photoshop', '8BIM', 'Riya', 'trailing']) expect(has(r.photo.bytes, s), s).toBe(false);
    for (const s of ['ICC_PROFILE', 'Adobe', 'JFIF']) expect(has(r.photo.bytes, s), s).toBe(true);
    const b = [...r.photo.bytes];
    expect(b.slice(-2)).toEqual([0xff, 0xd9]);
    expect(scanTail(r.photo.bytes)).toEqual(scanTail(jpegBytes('b420'))); // the coded picture is kept exactly
    expect(r.photo).toMatchObject({ width: 160, height: 120 });
  });
  it('16.06 WebP: only known chunks inside the RIFF size are kept (unknown chunks and bytes after it dropped)', () => {
    const body = [...ascii('WEBP'), ...riffChunk('VP8X', [0x2c, 0, 0, 0, 159, 0, 0, 119, 0, 0]), ...riffChunk('ICCP', ascii('icc')), ...riffChunk('VP8 ', [1, 2, 3, 4, 5]), ...riffChunk('ZZZZ', ascii('GPS 12.97 custom'))];
    const size = Buffer.alloc(4); size.writeUInt32LE(body.length);
    const file = Uint8Array.from([...ascii('RIFF'), ...size, ...body, ...riffChunk('EXIF', ascii('GPS after RIFF end'))]);
    const r = preparePhoto(file);
    if (!r.ok) throw new Error(r.reason);
    expect(has(r.photo.bytes, 'GPS') || has(r.photo.bytes, 'ZZZZ') || has(r.photo.bytes, 'EXIF')).toBe(false);
    expect(has(r.photo.bytes, 'ICCP')).toBe(true);
    const b = Buffer.from(r.photo.bytes);
    expect(b.readUInt32LE(4)).toBe(b.length - 8);
    expect(b[20] & 0x0c).toBe(0); expect(b[20] & 0x20).toBe(0x20); // EXIF/XMP flags off, ICC flag kept
  });
  it('16.06 the limit is the storage bucket\'s 2 MB (#488)', () => {
    expect(MAX_PHOTO_BYTES).toBe(2 * 1024 * 1024);
  });
});

describe('QA #489 M2: phone portraits are shown upright (EXIF orientation applied, then dropped)', () => {
  it('16.06 orientation is read before the EXIF is dropped; displayed size swaps for a rotated portrait', () => {
    const r = preparePhoto(jpegWithOrientation(6));
    if (!r.ok) throw new Error(r.reason);
    expect(r.photo.orientation).toBe(6);
    expect(r.photo).toMatchObject({ width: 160, height: 120, displayWidth: 120, displayHeight: 160 });
    expect(has(r.photo.bytes, 'Exif') || has(r.photo.bytes, 'PhoneCo')).toBe(false);
  });
  it('16.06 the uploaded copy keeps ONLY an orientation marker (no camera, no GPS), so browsers show it upright', () => {
    const r = preparePhoto(jpegWithOrientation(6));
    if (!r.ok) throw new Error(r.reason);
    const up = uploadBytes(r.photo);
    expect(has(up, 'PhoneCo') || has(up, 'GPS')).toBe(false);
    const again = preparePhoto(up);
    expect(again.ok && again.photo.orientation).toBe(6);
    const plain = preparePhoto(jpegWithExif());
    if (!plain.ok) throw new Error('plain');
    expect([...uploadBytes(plain.photo)]).toEqual([...plain.photo.bytes]); // orientation 1: nothing added
  });
  it('9.01 / 9.02 / 9.07 the asset rotates the photo about its circle (orientation 6 = 90° clockwise, 8 = 90° anticlockwise, 3 = 180°)', () => {
    const want: Record<number, string> = { 6: 'matrix(0 1 -1 0 0 0)', 8: 'matrix(0 -1 1 0 0 0)', 3: 'matrix(-1 0 0 -1 0 0)', 2: 'matrix(-1 0 0 1 0 0)' };
    for (const [o, m] of Object.entries(want)) {
      const p = preparePhoto(jpegWithOrientation(Number(o))); if (!p.ok) throw new Error('p');
      const r = renderAsset('dp', publishedSnap({ photo: { ...p.photo, noChildren: true } }), V4_THEME, CTX); if (!r.ok) throw new Error('r');
      expect(r.asset.svg, o).toContain(m);
    }
    const p1 = preparePhoto(jpegWithExif()); if (!p1.ok) throw new Error('p1');
    const r1 = renderAsset('dp', publishedSnap({ photo: { ...p1.photo, noChildren: true } }), V4_THEME, CTX); if (!r1.ok) throw new Error('r1');
    expect(r1.asset.svg).not.toContain('matrix(');
  });
});

describe('QA #489 LOWs', () => {
  it('16.06 the photo image has alt text naming the coach (no child)', () => {
    const p = preparePhoto(jpegWithExif()); if (!p.ok) throw new Error('p');
    const r = renderAsset('card', publishedSnap({ photo: { ...p.photo, noChildren: true } }), V4_THEME, CTX); if (!r.ok) throw new Error('r');
    expect(r.asset.svg).toMatch(/<image [^>]*role="img" aria-label="Photo of Ananya Rao"/);
  });
  it('16.06 render time re-strips: a photo handed over unprepared still leaves no EXIF in the asset', () => {
    const raw = jpegWithExif();
    const r = renderAsset('card', publishedSnap({ photo: { bytes: raw, mime: 'image/jpeg', ext: 'jpg', width: 160, height: 120, displayWidth: 160, displayHeight: 120, orientation: 1, noChildren: true } }), V4_THEME, CTX);
    if (!r.ok) throw new Error('r');
    const b64 = r.asset.svg.match(/base64,([^"]+)/)![1];
    const bytes = Uint8Array.from(Buffer.from(b64, 'base64'));
    expect(has(bytes, 'Exif') || has(bytes, 'GPS') || has(bytes, 'secret')).toBe(false);
  });
  it('16.06 canSavePhoto: only a prepared photo with the no-children tick may be saved', () => {
    const p = preparePhoto(jpegWithExif()); if (!p.ok) throw new Error('p');
    expect(canSavePhoto(p.photo, true)).toBe(true);
    expect(canSavePhoto(p.photo, false)).toBe(false);
    expect(canSavePhoto(null, true)).toBe(false);
    expect(canSavePhoto(p.photo, 'yes' as unknown as boolean)).toBe(false);
  });
  it('16.06 photoPath takes the opaque photo id #488 uses (1-60 safe characters) and refuses anything else', () => {
    const p = preparePhoto(jpegWithExif()); if (!p.ok) throw new Error('p');
    const uid = '5b1d2c3e-4f5a-4b7c-8d9e-0f1a2b3c4d5e';
    expect(photoPath(uid, p.photo, 'p_8f2kA9x')).toBe(`${uid}/p_8f2kA9x.jpg`);
    for (const id of ['', '../x', 'a/b', 'x'.repeat(61), 'name with space']) expect(photoPath(uid, p.photo, id), id).toBeNull();
  });
});

describe('QA #489 round 3: the last two hiding places in a JPEG', () => {
  it('16.06 a JFIF thumbnail is removed: APP0 is rewritten with a 0 × 0 thumbnail (density kept)', () => {
    const r = preparePhoto(jpegWithThumbnail());
    if (!r.ok) throw new Error(r.reason);
    expect(has(r.photo.bytes, 'THMGPS')).toBe(false);
    const b = r.photo.bytes;
    expect([...b.slice(2, 20)]).toEqual([0xff, 0xe0, 0, 16, ...ascii('JFIF'), 0, 1, 1, 1, 0, 72, 0, 72, 0, 0]);
  });
  it('16.06 bytes hidden between the end of the coded picture and EOI are dropped (the scan is walked to its last block)', () => {
    const r = preparePhoto(jpegWithJunkBeforeEoi());
    if (!r.ok) throw new Error(r.reason);
    for (const x of ['PK', 'Exif', 'GPS', 'PhoneCo']) expect(has(r.photo.bytes, x), x).toBe(false);
    expect(scanTail(r.photo.bytes)).toEqual(scanTail(jpegBytes('b420')));
  });
  it('16.06 real baseline JPEGs pass through with their picture unchanged: 4:2:0, 4:4:4, restart markers, grayscale', () => {
    for (const k of ['b420', 'b444', 'rst', 'gray'] as const) {
      const r = preparePhoto(jpegBytes(k));
      if (!r.ok) throw new Error(`${k}: ${r.reason}`);
      expect(scanTail(r.photo.bytes), k).toEqual(scanTail(jpegBytes(k)));
    }
  });
  it('16.06 a progressive JPEG is refused for now with its own reason (its coded data cannot be checked yet)', () => {
    expect(preparePhoto(jpegBytes('prog'))).toEqual({ ok: false, reason: 'progressive' });
  });
  it('16.06 a coded picture cut short fails closed', () => {
    const b = jpegBytes('b420');
    expect(preparePhoto(Uint8Array.from([...b.slice(0, b.length - 200), 0xff, 0xd9]))).toEqual({ ok: false, reason: 'corrupt' });
  });
});

describe('QA #489 follow-up: unused quantisation and Huffman tables are dropped (a crafted table can carry text)', () => {
  const seg = (m: number, p: number[]) => [0xff, m, (p.length + 2) >> 8, (p.length + 2) & 255, ...p];
  const text64 = ascii('GPS 12.97 77.59 PhoneCo hidden in a table nobody uses at all....').slice(0, 64);
  it('16.06 an extra DQT (id 3) and DHT (AC id 3) that no frame or scan uses are removed; the picture is unchanged', () => {
    const b = jpegBytes('b420'), at = 2 + 2 + ((b[4] << 8) | b[5]);
    const crafted = Uint8Array.from([...b.slice(0, at), ...seg(0xdb, [3, ...text64]), ...seg(0xc4, [0x13, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 12, ...ascii('GPS 12.97 77')]), ...b.slice(at)]);
    const r = preparePhoto(crafted);
    if (!r.ok) throw new Error(r.reason);
    expect(has(r.photo.bytes, 'GPS') || has(r.photo.bytes, 'PhoneCo')).toBe(false);
    expect(scanTail(r.photo.bytes)).toEqual(scanTail(b));
    expect(preparePhoto(r.photo.bytes).ok).toBe(true); // still a valid JPEG
  });
  it('16.06 a table segment mixing a used and an unused table keeps only the used one', () => {
    const b = jpegBytes('b420'), at = 2 + 2 + ((b[4] << 8) | b[5]);
    const crafted = Uint8Array.from([...b.slice(0, at), ...seg(0xdb, [3, ...text64, 2, ...text64]), ...b.slice(at)]);
    const r = preparePhoto(crafted);
    if (!r.ok) throw new Error(r.reason);
    expect(has(r.photo.bytes, 'GPS')).toBe(false);
    expect(r.photo.bytes.length).toBe(preparePhoto(b).ok ? (preparePhoto(b) as { photo: { bytes: Uint8Array } }).photo.bytes.length : -1);
  });
});
