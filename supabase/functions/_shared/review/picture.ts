// A still picture for moment-notes: a JPEG of at most 1080, and only the picture itself. Place, time, telephone, comments and whatever stands behind the picture (a "live photo" is a video) are cut off before it is sent.
import { LIMITS } from './contract.ts';
/** Null: not a JPEG, too large, or broken. */
export function cleanPicture(b: Uint8Array): Uint8Array | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const keep: [number, number][] = [[0, 2]]; let sized = false, drawn = false, at = 2;
  while (at + 1 < b.length) {
    if (b[at] !== 0xff) return null; const marker = b[at + 1]; if (marker === 0xff) { at++; continue; }
    if (marker === 0xd9) { if (!sized || !drawn) return null; keep.push([at, at + 2]); break; }
    const size = (b[at + 2] << 8) | b[at + 3], end = at + 2 + size; if (!(size >= 2) || end > b.length) return null;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) { const high = (b[at + 5] << 8) | b[at + 6], wide = (b[at + 7] << 8) | b[at + 8]; if (sized || !high || !wide || Math.max(high, wide) > LIMITS.pictureSide) return null; sized = true; }
    // Kept of the additions: JFIF (0) and Adobe's note on colours (14).
    if (!((marker > 0xe0 && marker <= 0xef && marker !== 0xee) || marker === 0xfe)) keep.push([at, end]);
    at = end;
    if (marker === 0xda) { const from = at; while (at + 1 < b.length && !(b[at] === 0xff && b[at + 1] !== 0 && !(b[at + 1] >= 0xd0 && b[at + 1] <= 0xd7) && b[at + 1] !== 0xff)) at++; keep.push([from, at]); drawn = true; }
  }
  if (keep[keep.length - 1][1] - keep[keep.length - 1][0] !== 2 || keep.length < 4) return null;
  const last = keep[keep.length - 1]; if (b[last[0]] !== 0xff || b[last[0] + 1] !== 0xd9) return null;
  const out = new Uint8Array(keep.reduce((n, [f, t]) => n + t - f, 0)); let to = 0; for (const [f, t] of keep) { out.set(b.subarray(f, t), to); to += t - f; } return out;
}
