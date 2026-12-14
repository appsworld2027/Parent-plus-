// Module 22/23 QR (requirements 9.09 personalised QR, 9.10 branded QR; BUILD-PLAN W3.4, lane L9).
// 9.09: the QR encodes the published page URL; decode round trip with jsqr; no QR before publish.
// 9.10: the branded QR keeps the 4-module quiet zone and >= 4:1 module contrast; it still decodes.
// Contract test: imports only src/creative/index.ts. Fictional data only.
import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { ACCENTS, contrastRatio, themeFor, V4_THEME, type CoachTheme } from '../../src/identity';
import { matrixToRgba, pageQr, qrColours, qrMatrix, qrSvg } from '../../src/creative';
import { publishedSnap } from './creative-fixtures';

const URL = 'https://coachplus.in/c/k7Qp2xVb9';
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
    const r = pageQr(publishedSnap(), 'plain', V4_THEME);
    expect(r.ok).toBe(true);
    if (r.ok) expect(decode(r.matrix)).toBe(publishedSnap().url);
  });
  it('9.09 no QR before publish: a draft or switched-off page gives not_published, never a matrix', () => {
    for (const status of ['draft', 'off'] as const) {
      const r = pageQr(publishedSnap({ status }), 'plain', V4_THEME);
      expect(r).toEqual({ ok: false, reason: 'not_published' });
    }
    expect(pageQr(null, 'plain', V4_THEME)).toEqual({ ok: false, reason: 'not_published' });
  });
  it('9.09 a published snapshot without a URL fails closed', () => {
    expect(pageQr(publishedSnap({ url: ' ' }), 'plain', V4_THEME)).toEqual({ ok: false, reason: 'not_published' });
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
