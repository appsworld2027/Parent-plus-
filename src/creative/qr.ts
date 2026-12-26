// QR codes (requirements 9.09 personalised QR, 9.10 branded QR). Encoding uses the free `qrcode` library (MIT);
// rendering to SVG and pixels is our own small code. Pure: no clock, no randomness, no React.
import { create } from 'qrcode';
import { addressError } from '../coachpage';
import { contrastRatio, type CoachTheme } from '../identity';
import type { AssetSnapshot, QrColours, QrStyle } from './types';

export const QUIET_MODULES = 4; // the QR standard's quiet zone
const WHITE = '#FFFFFF';

// 9.09: the module matrix for a URL (true = dark). Error correction M: survives a little print damage.
export function qrMatrix(url: string): boolean[][] {
  const { modules } = create(url, { errorCorrectionLevel: 'M' });
  const n = modules.size;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => modules.get(y, x) === 1));
}

const hex = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
function darken(colour: string, f: number): string {
  const v = parseInt(colour.replace('#', ''), 16);
  return `#${hex(((v >> 16) & 255) * f)}${hex(((v >> 8) & 255) * f)}${hex((v & 255) * f)}`.toUpperCase();
}

// 9.10: plain is the theme's dark base on white. Branded tints the modules with the coach accent, darkened until the
// module contrast against white is at least 4.5:1 (the requirement is >= 4:1; we keep a margin).
export function qrColours(style: QrStyle, theme: CoachTheme): QrColours {
  if (style === 'plain') return { dark: theme.base, light: WHITE };
  let f = 1, dark = darken(theme.accent, f);
  while (contrastRatio(dark, WHITE) < 4.5 && f > 0) { f = Math.round((f - 0.05) * 100) / 100; dark = darken(theme.accent, f); }
  return { dark, light: WHITE };
}

const n2 = (v: number) => Number(v.toFixed(2));

// SVG group for the QR: quiet zone of 4 modules, dark modules drawn as one path of row runs. `size` is the full side.
export function qrSvg(matrix: boolean[][], style: QrStyle, theme: CoachTheme, size: number, at: { x: number; y: number } = { x: 0, y: 0 }) {
  const n = matrix.length, cell = size / (n + 2 * QUIET_MODULES), c = qrColours(style, theme);
  let d = '';
  matrix.forEach((row, y) => {
    let x = 0;
    while (x < n) {
      if (!row[x]) { x++; continue; }
      let run = 0; while (x + run < n && row[x + run]) run++;
      d += `M${n2((x + QUIET_MODULES) * cell)} ${n2((y + QUIET_MODULES) * cell)}h${n2(run * cell)}v${n2(cell)}h${n2(-run * cell)}z`;
      x += run;
    }
  });
  const frame = style === 'branded' ? `<rect x="${n2(-cell)}" y="${n2(-cell)}" width="${n2(size + 2 * cell)}" height="${n2(size + 2 * cell)}" rx="${n2(cell * 2)}" fill="${theme.accent}"/>` : '';
  const svg = `<g data-qr="page" transform="translate(${n2(at.x)} ${n2(at.y)})">${frame}<rect width="${n2(size)}" height="${n2(size)}" rx="${n2(cell)}" fill="${c.light}"/><path d="${d}" fill="${c.dark}"/></g>`;
  return { svg, quietModules: QUIET_MODULES, colours: c };
}

// 9.09 (QA #463 M2, #467): the only address a QR or asset may carry is the published page: https, the app's own origin, path
// /c/<share token>. The share token is exactly 64 lowercase hex characters (two random UUIDs without dashes, the server's
// publish_coach_page; every public RPC checks length 64). So "draft-preview", all-digit IDs (phone numbers) and name-like IDs
// are refused. Readable slugs (D-V4P-03) arrive in W3.1: then a slug must also pass the slug rules and checkPublicText.
// checkPublicText is NOT run on tokens: random hex reads as a phone number in about 6 of 10 real tokens (measured 1255/2000).
const SHARE_TOKEN = /^[0-9a-f]{64}$/;
const isShareToken = (id: string) => SHARE_TOKEN.test(id) && /[a-f]/.test(id);
// W3.1 (D-V4P-03): a readable slug is accepted only when the roster is given (fail closed without it) and the slug passes
// #488's slug rules (shape, reserved words, learner names, phone numbers, public-text claims). The roster may be names or tokens.
export function safePageUrl(url: string, pageOrigin: string, roster?: string[], /** The address the server vouches for as the coach's own name (addressError). */ own?: string | null): string | null {
  try {
    const origin = new URL(pageOrigin), u = new URL(url.trim());
    if (origin.protocol !== 'https:' || u.protocol !== 'https:' || u.origin !== origin.origin) return null;
    if (u.username || u.password || u.search || u.hash || url.includes('?') || url.includes('#')) return null;
    const m = u.pathname.match(/^\/c\/([^/]+)$/);
    if (!m) return null;
    if (isShareToken(m[1]) || (Array.isArray(roster) && addressError(m[1], roster, own) === null && m[1].length >= 3)) return `${u.origin}/c/${m[1]}`;
    return null;
  } catch { return null; }
}

export type PageQr = { ok: true; matrix: boolean[][]; svg: string } | { ok: false; reason: 'not_published' | 'unsafe_link' };

// 9.09: no QR before publish. Reads only the published snapshot's URL, and only if it is the page address.
export function pageQr(snap: AssetSnapshot | null, style: QrStyle, theme: CoachTheme, pageOrigin: string, size = 320, roster?: string[]): PageQr {
  if (!snap || snap.status !== 'published' || !snap.url.trim()) return { ok: false, reason: 'not_published' };
  const url = safePageUrl(snap.url, pageOrigin, roster, snap.ownAddress);
  if (!url) return { ok: false, reason: 'unsafe_link' };
  const matrix = qrMatrix(url);
  return { ok: true, matrix, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${qrSvg(matrix, style, theme, size).svg}</svg>` };
}
