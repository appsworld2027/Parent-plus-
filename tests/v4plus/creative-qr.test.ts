// Module 22/23 QR (requirements 9.09 personalised QR, 9.10 branded QR; BUILD-PLAN W3.4, lane L9).
// 9.09: the QR encodes the published page URL; decode round trip with jsqr; no QR before publish.
// 9.10: the branded QR keeps the 4-module quiet zone and >= 4:1 module contrast; it still decodes.
// Contract test: imports only src/creative/index.ts. Fictional data only.
import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { ACCENTS, contrastRatio, themeFor, V4_THEME, type CoachTheme } from '../../src/identity';
import { matrixToRgba, pageQr, qrColours, qrMatrix, qrSvg, renderAsset, safePageUrl } from '../../src/creative';
import { CTX, ORIGIN, publishedSnap } from './creative-fixtures';

const URL = 'https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e';
const decode = (m: boolean[][], colours?: { dark: string; light: string }) => {
  const img = matrixToRgba(m, { scale: 4, ...colours });
  return jsQR(new Uint8ClampedArray(img.data), img.width, img.height)?.data ?? null;
};
const themes: CoachTheme[] = [V4_THEME, ...Object.keys(ACCENTS).map(k => themeFor({ themeKey: k as keyof typeof ACCENTS }))];

describe('9.09 personalised QR', () => {
  it('9.09 qrMatrix encodes the URL and decodes back to exactly that URL (jsqr round trip)', () => {
    const m = qrMatrix(URL);
    expect(m.length).toBeGreaterThanOrEqual(21);
    expect(m.every(r => r.length === m.length)).toBe(true);
    expect(decode(m)).toBe(URL);
  });
  it('9.09 pageQr encodes the published page URL from the snapshot', () => {
    const r = pageQr(publishedSnap(), 'plain', V4_THEME, ORIGIN);
    expect(r.ok).toBe(true);
    if (r.ok) expect(decode(r.matrix)).toBe(publishedSnap().url);
  });
  it('9.09 no QR before publish: a draft or switched-off page gives not_published, never a matrix', () => {
    for (const status of ['draft', 'off'] as const) {
      const r = pageQr(publishedSnap({ status }), 'plain', V4_THEME, ORIGIN);
      expect(r).toEqual({ ok: false, reason: 'not_published' });
    }
    expect(pageQr(null, 'plain', V4_THEME, ORIGIN)).toEqual({ ok: false, reason: 'not_published' });
  });
  it('9.09 a published snapshot without a URL fails closed', () => {
    expect(pageQr(publishedSnap({ url: ' ' }), 'plain', V4_THEME, ORIGIN)).toEqual({ ok: false, reason: 'not_published' });
  });
  it('9.09 the same URL always gives the same matrix (deterministic, idempotent)', () => {
    expect(qrMatrix(URL)).toEqual(qrMatrix(URL));
  });
});

describe('9.10 branded QR', () => {
  it('9.10 branded module colours keep >= 4:1 contrast for every coach theme and still decode', () => {
    for (const t of themes) {
      const c = qrColours('branded', t);
      expect(contrastRatio(c.dark, c.light)).toBeGreaterThanOrEqual(4);
      expect(decode(qrMatrix(URL), c)).toBe(URL);
    }
  });
  it('9.10 the SVG keeps a 4-module quiet zone around the code (plain and branded)', () => {
    for (const style of ['plain', 'branded'] as const) {
      const out = qrSvg(qrMatrix(URL), style, V4_THEME, 200);
      expect(out.quietModules).toBe(4);
      // Coordinates are rounded to 0.01 px. Every dark module sits inside the quiet zone: no module rectangle starts before 4 modules or ends after n+4.
      const n = qrMatrix(URL).length, cell = 200 / (n + 8);
      const xs = [...out.svg.matchAll(/M([\d.]+) ([\d.]+)h/g)].map(m => [Number(m[1]), Number(m[2])]);
      expect(xs.length).toBeGreaterThan(0);
      for (const [x, y] of xs) { expect(x).toBeGreaterThanOrEqual(4 * cell - 0.01); expect(y).toBeGreaterThanOrEqual(4 * cell - 0.01); expect(x).toBeLessThan((n + 4) * cell); }
    }
  });
  it('9.10 branded style uses the coach accent in the frame, plain does not', () => {
    const t = themeFor({ themeKey: 'peach' });
    expect(qrSvg(qrMatrix(URL), 'branded', t, 200).svg).toContain(t.accent);
    expect(qrSvg(qrMatrix(URL), 'plain', t, 200).svg).not.toContain(t.accent);
  });
});

// Rebuilds the module grid from the QR path actually drawn inside an asset SVG, then scans it.
function decodeFromAsset(svg: string): string | null {
  const g = svg.match(/<g data-qr="page"[^>]*>.*?<\/g>/)![0];
  const side = Number(g.match(/<rect width="([\d.]+)"/)![1]);
  const d = g.match(/<path d="([^"]+)"/)![1];
  const runs = [...d.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)/g)].map(m => m.slice(1).map(Number));
  const cell = runs[0][3], n = Math.round(side / cell) - 8;
  const m = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  for (const [x, y, w] of runs) { const r = Math.round(y / cell) - 4, c0 = Math.round(x / cell) - 4; for (let c = c0; c < c0 + Math.round(w / cell); c++) m[r][c] = true; }
  return decode(m);
}

describe('QA #463 M2: QR address allowlist', () => {
  it('9.09 safePageUrl accepts only https://<app origin>/c/<64-hex share token> (readable slugs wait for W3.1)', () => {
    expect(safePageUrl('https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e', ORIGIN)).toBe('https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e');
    // QA #467: no draft or preview words, no all-digit IDs (phone numbers), no name-like IDs; only the share-token format.
    for (const id of ['ananya-rao-drawing', 'draft-preview', '9845012345', 'riya-sharma-98450', '3F9C2A7BE41D4C0F8A6E5B1D2C3E4F5A6B7C8D9E0F1A2B3C4D5E6F7A8B9C0D1E', '3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1', '3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1ee', '0000000000000000000000000000000000000000000000000000000000000000'])
      expect(safePageUrl(`https://coachplus.in/c/${id}`, ORIGIN), id).toBeNull();
    for (const bad of ['https://evil.example/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e', 'javascript:alert(1)', 'tel:9845012345', 'https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e?ref=98450', 'https://coachplus.in/c/draft-preview/x', ' ', 'not a url'])
      expect(safePageUrl(bad, ORIGIN), bad).toBeNull();
    expect(safePageUrl('https://coachplus.in/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e', '')).toBeNull();
  });
  it('9.09 pageQr refuses any other address', () => {
    expect(pageQr(publishedSnap({ url: 'https://evil.example/c/3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e' }), 'plain', V4_THEME, ORIGIN)).toEqual({ ok: false, reason: 'unsafe_link' });
  });
  it('9.09 the QR drawn inside the card, poster and Status scans back to the page URL', () => {
    for (const k of ['card', 'poster', 'status'] as const) {
      const r = renderAsset(k, publishedSnap(), V4_THEME, CTX);
      expect(r.ok).toBe(true);
      if (r.ok) expect(decodeFromAsset(r.asset.svg)).toBe(publishedSnap().url);
    }
  });
});

describe('W3.1 readable page address in the QR (D-V4P-03, #488 SLUG_SHAPE / slugError)', () => {
  const ROSTER = ['Riya Sharma'];
  it('9.09 a valid slug passes when the roster is given and the slug passes #488\'s slug rules', () => {
    expect(safePageUrl('https://coachplus.in/c/ananya-drawing', ORIGIN, ROSTER)).toBe('https://coachplus.in/c/ananya-drawing');
    const r = renderAsset('card', publishedSnap({ url: 'https://coachplus.in/c/ananya-drawing' }), V4_THEME, { ...CTX, learnerTokens: ROSTER });
    expect(r.ok).toBe(true);
  });
  it('9.09 reserved words, learner names, phone numbers and wrong shapes are refused', () => {
    for (const slug of ['draft-preview', 'riya-sharma-98450', 'riya-art', '9845012345', 'Ananya-Drawing', 'ab', 'ananya--drawing', 'top-rated-coach'])
      expect(safePageUrl(`https://coachplus.in/c/${slug}`, ORIGIN, ROSTER), slug).toBeNull();
  });
  it('9.09 without a roster no slug is accepted (fail closed); share tokens still work', () => {
    expect(safePageUrl('https://coachplus.in/c/ananya-drawing', ORIGIN)).toBeNull();
    expect(safePageUrl(`https://coachplus.in/c/${'3f9c2a7be41d4c0f8a6e5b1d2c3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e'}`, ORIGIN)).not.toBeNull();
  });
  it('9.09 pageQr takes the roster for slugs and refuses a slug naming a learner', () => {
    expect(pageQr(publishedSnap({ url: 'https://coachplus.in/c/ananya-drawing' }), 'plain', V4_THEME, ORIGIN, 200, ROSTER).ok).toBe(true);
    expect(pageQr(publishedSnap({ url: 'https://coachplus.in/c/riya-art' }), 'plain', V4_THEME, ORIGIN, 200, ROSTER)).toEqual({ ok: false, reason: 'unsafe_link' });
  });
});
