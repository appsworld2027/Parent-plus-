// Fictional published-page snapshots for the Creative & Asset Engine tests (lane L9). No real people or data.
import type { AssetSnapshot } from '../../src/creative';

export const publishedSnap = (over: Partial<AssetSnapshot> = {}): AssetSnapshot => ({
  status: 'published',
  version: 3,
  url: 'https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e',
  coachName: 'Ananya Rao',
  activity: 'Drawing',
  area: 'Indiranagar, Bengaluru',
  ageGroup: 'Ages 6–10',
  about: 'Small friendly batches where children learn to observe, sketch and colour with confidence.',
  timings: ['Mon, Wed, Fri · 4:00 PM', 'Mon, Wed, Fri · 5:00 PM'],
  groupName: 'Little Strokes',
  ...over,
});

// The render context every caller must pass: the roster's learner names (may be empty) and the app's own page origin.
export const ORIGIN = 'https://coachplus.in';
export const CTX = { learnerTokens: [] as string[], pageOrigin: ORIGIN };

// Image bytes for photo tests (no real photo of anyone).
// Real JPEGs made with Pillow 13 (fictional shapes, 160 × 120; gray 40 × 30): baseline 4:2:0, 4:4:4, with restart markers,
// grayscale, and progressive. Base64 so the tests need no binary files.
export const REAL_JPEG = {
  b420: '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',
  b444: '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',
  prog: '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',
  rst: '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',
  gray: '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//wAALCAAeACgBAREA/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/9oACAEBAAA/AOZqxp//ACEbb/rsn8xXpk0scEbSzOEReSx7VlL4k08y7D5oX++U4/xrWR1dA6MGVhkEdCK8qqxp/wDyEbb/AK7J/MV13i9pBBboM+Wzkt9R0/rXLV1/hVpG0tg+dqyEJ9MD+tcHVjT/APkI23/XZP5ivSL20hvbdoJ1yp5BHUH1FYS+FV835rwmP0Cc/wA637eCK2gSGFdqIMAV5bVjT/8AkI23/XZP5ivTz1oor//Z',
} as const;

export const ascii = (s: string) => [...s].map(c => c.charCodeAt(0));
export const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(Buffer.from(s, 'latin1'));
const seg = (marker: number, payload: number[]) => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 255, ...payload];
export const jpegBytes = (k: keyof typeof REAL_JPEG) => Uint8Array.from(Buffer.from(REAL_JPEG[k], 'base64'));
const afterApp0 = (b: Uint8Array) => 2 + 2 + ((b[4] << 8) | b[5]); // SOI + APP0 (Pillow writes JFIF APP0 first)
const insertAt = (b: Uint8Array, at: number, extra: number[]) => Uint8Array.from([...b.slice(0, at), ...extra, ...b.slice(at)]);
// A real baseline JPEG (160 × 120) with EXIF (GPS), a comment and Photoshop data added after the JFIF header.
export function jpegWithExif(): Uint8Array {
  return insertAt(jpegBytes('b420'), afterApp0(jpegBytes('b420')), [
    ...seg(0xe1, [...ascii('Exif'), 0, 0, ...ascii('MM GPSLatitude 12.97 GPSLongitude 77.59 Make PhoneCo')]),
    ...seg(0xfe, ascii('secret comment: Riya')),
    ...seg(0xed, [...ascii('Photoshop 3.0'), 0, ...ascii('8BIM caption')])]);
}
// Everything from the first SOS to the end: the coded picture, which a strip must leave untouched.
export const scanTail = (b: Uint8Array) => { for (let i = 2; i + 1 < b.length; i++) if (b[i] === 0xff && b[i + 1] === 0xda) return [...b.slice(i)]; return []; };

// A real TIFF/EXIF APP1 with Orientation (0x0112) and Make (0x010F, a string), big-endian.
export function exifApp1(orientation: number): number[] {
  const make = ascii('PhoneCo GPS 12.97,77.59\0');
  const tiff = [...ascii('MM'), 0, 42, 0, 0, 0, 8, 0, 2,
    0x01, 0x0f, 0, 2, 0, 0, 0, make.length, 0, 0, 0, 38,
    0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0,
    0, 0, 0, 0, ...make];
  return seg(0xe1, [...ascii('Exif'), 0, 0, ...tiff]);
}
// Baseline JPEG (160 × 120) whose EXIF says "rotate": orientation 6 = shown 90° clockwise (a phone portrait).
export const jpegWithOrientation = (o: number) => Uint8Array.from([0xff, 0xd8, ...exifApp1(o), ...jpegWithExif().slice(2)]);
// Metadata hidden in every other place: ICC and Adobe colour (kept), a comment and EXIF just before the scan, Photoshop
// data between the coded picture and EOI, and bytes after EOI.
export function jpegWithHiddenMetadata(): Uint8Array {
  const b = jpegBytes('b420'), sos = b.length - scanTail(b).length, eoi = b.length - 2;
  return Uint8Array.from([...b.slice(0, afterApp0(b)),
    ...seg(0xe2, [...ascii('ICC_PROFILE'), 0, 1, 1, ...ascii('icc-colour-data')]),
    ...seg(0xee, [...ascii('Adobe'), 0, 100, 0, 0, 0, 0, 1]),
    ...b.slice(afterApp0(b), sos),
    ...seg(0xfe, ascii('hidden comment GPS 12.97')),
    ...seg(0xe1, [...ascii('Exif'), 0, 0, ...ascii('MM GPSLatitude 12.97 Make PhoneCo')]),
    ...b.slice(sos, eoi),
    ...seg(0xed, [...ascii('Photoshop 3.0'), 0, ...ascii('8BIM caption Riya')]),
    0xff, 0xd9, ...ascii('trailing GPS 12.97 after EOI')]);
}
// QA #489 round 3: bytes with no 0xFF hidden between the coded picture and EOI (they look like picture data).
export function jpegWithJunkBeforeEoi(): Uint8Array {
  const b = jpegBytes('b420');
  return Uint8Array.from([...b.slice(0, b.length - 2), ...ascii('PK Exif GPS 12.97 77.59 PhoneCo'), 0xff, 0xd9]);
}
// QA #489 round 3: a JFIF header that carries its own 2 × 1 thumbnail (6 RGB bytes 'THMGPS').
export function jpegWithThumbnail(): Uint8Array {
  const b = jpegBytes('b420');
  return Uint8Array.from([0xff, 0xd8, ...seg(0xe0, [...ascii('JFIF'), 0, 1, 1, 1, 0, 72, 0, 72, 2, 1, ...ascii('THMGPS')]), ...b.slice(afterApp0(b))]);
}
