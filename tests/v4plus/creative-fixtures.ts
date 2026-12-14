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

// Synthetic image bytes for photo tests (no real photo).
export const ascii = (s: string) => [...s].map(c => c.charCodeAt(0));
export const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(Buffer.from(s, 'latin1'));
const seg = (marker: number, payload: number[]) => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 255, ...payload];
// A structurally valid baseline JPEG with EXIF (GPS), a comment and Photoshop data before the frame. 160 × 120, 3 components.
export function jpegWithExif(): Uint8Array {
  return Uint8Array.from([0xff, 0xd8,
    ...seg(0xe0, [...ascii('JFIF'), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...seg(0xe1, [...ascii('Exif'), 0, 0, ...ascii('MM GPSLatitude 12.97 GPSLongitude 77.59 Make PhoneCo')]),
    ...seg(0xfe, ascii('secret comment: Riya')),
    ...seg(0xed, [...ascii('Photoshop 3.0'), 0, ...ascii('8BIM caption')]),
    ...seg(0xdb, [0, ...Array(64).fill(1)]),
    ...seg(0xc0, [8, 0, 120, 0, 160, 3, 1, 0x11, 0, 2, 0x11, 0, 3, 0x11, 0]),
    ...seg(0xc4, [0, ...Array(16).fill(0)]),
    ...seg(0xda, [3, 1, 0, 2, 0x11, 3, 0x11, 0, 63, 0]),
    0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9]);
}
