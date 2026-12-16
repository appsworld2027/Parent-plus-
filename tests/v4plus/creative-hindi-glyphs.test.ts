// Lane P203 (16.06 + 1.09): Hindi in the image assets (the SVG that the browser turns into a PNG). The PNG is drawn by the device's
// own text engine, so what this repo controls is (a) the font stack names a Devanagari-capable family, (b) Hindi text is tagged
// lang="hi" so the engine picks a Devanagari font, (c) no Hindi text is ever replaced by "?" or boxes before it leaves the engine.
// The PDF path is different: the built-in Helvetica cannot print Devanagari, so it stays fail-closed (reason 'unprintable').
// A pixel check of real glyphs needs a browser: NOT RUN here (report to the orchestrator).
import { describe, expect, it } from 'vitest';
import { V4_THEME } from '../../src/identity';
import { ASSET_KINDS, brochurePdf, renderAsset, welcomeKitPdf } from '../../src/creative';
import { FONT } from '../../src/creative/layout';
import { CTX, publishedSnap } from './creative-fixtures';

const DEV = /[ऀ-ॿ]/;
const DEVANAGARI_FAMILIES = ['Noto Sans Devanagari', 'Nirmala UI', 'Mangal'];

describe('Hindi image assets keep real Devanagari glyph support', () => {
  it('the font stack lists a Devanagari-capable family before the generic fallback', () => {
    const stack = FONT.split(',').map(f => f.trim().replace(/['"]/g, ''));
    const at = DEVANAGARI_FAMILIES.map(f => stack.indexOf(f)).filter(i => i >= 0);
    expect(at.length).toBeGreaterThan(0);
    expect(Math.min(...at)).toBeLessThan(stack.indexOf('sans-serif'));
  });
  it('every Hindi image asset keeps its Devanagari text (no "?" substitution) and tags each Hindi text element lang="hi"', () => {
    let withHindi = 0;
    for (const kind of ASSET_KINDS) {
      const r = renderAsset(kind, publishedSnap(), V4_THEME, { ...CTX, language: 'hi' });
      expect(r.ok, kind).toBe(true); if (!r.ok) continue;
      if (r.asset.texts.some(t => DEV.test(t.text))) withHindi++;
      expect(r.asset.texts.some(t => /\?/.test(t.text) && DEV.test(t.text)), kind).toBe(false);
      const texts = [...r.asset.svg.matchAll(/<text\b[^>]*>[^<]*<\/text>/g)].map(m => m[0]);
      for (const t of texts.filter(t => DEV.test(t))) expect(t, `${kind}: ${t}`).toContain(' lang="hi"');
      for (const t of texts.filter(t => !DEV.test(t))) expect(t, kind).not.toContain('lang="hi"');
    }
    expect(withHindi).toBeGreaterThanOrEqual(3);   // the dp and group icons carry only the coach's own words
  });
  it('the PDFs still refuse Devanagari with a named field instead of printing "?" (embedding a font is a separate decision)', () => {
    const snap = publishedSnap({ about: 'बच्चों के लिए चित्रकला' });
    expect(brochurePdf(snap, V4_THEME, CTX)).toEqual({ ok: false, reason: 'unprintable', field: 'about' });
    expect(welcomeKitPdf(publishedSnap({ area: 'बेंगलुरु' }), V4_THEME, CTX)).toEqual({ ok: false, reason: 'unprintable', field: 'area' });
  });
});
