// 1.09 adoption: persona.language reaches pack headlines and the share/status/card images. English stays default and fallback.
// Fictional data only. Lane v4plus/lane-hindi. Every NEW Hindi string is NEEDS NATIVE REVIEW (founder item).
import { describe, expect, it } from 'vitest';
import { getPack } from '../../src/curriculum';
import { V4_THEME, heroCopy, packHeadline, NEEDS_NATIVE_REVIEW, STRING_KEYS, tr } from '../../src/identity';
import { renderAsset } from '../../src/creative/assets';

import type { AssetSnapshot } from '../../src/creative/types';

const DEV = /[ऀ-ॿ]/;
import { CTX as ctx, publishedSnap } from './creative-fixtures';
const snap: AssetSnapshot = publishedSnap();
const theme = V4_THEME;

describe('1.09 pack headlines follow the language', () => {
  it('English and unknown languages return the pack line unchanged', () => {
    const line: [string, string] = ['Little steps.', 'Big progress.'];
    expect(packHeadline(line, 'en')).toEqual(line);
    expect(packHeadline(line, 'zz' as never)).toEqual(line);
  });
  it('a line without a Hindi pair falls back to English, never blank', () => {
    const line: [string, string] = ['An unlisted line.', 'Never translated.'];
    expect(packHeadline(line, 'hi')).toEqual(line);
  });
  it('a general-pack line has a Hindi pair in Devanagari that is flagged for native review', () => {
    const [a, b] = packHeadline(['Little steps.', 'Big progress.'], 'hi');
    expect(a).toMatch(DEV); expect(b).toMatch(DEV);
    expect(NEEDS_NATIVE_REVIEW.length).toBeGreaterThan(0);
  });
  it('heroCopy uses it for Hindi and stays English by default', () => {
    const base = { persona: { displayName: 'Ananya Rao' }, pack: getPack('general'), coachId: 'c1', date: '2026-12-14', hasClasses: true };
    const en = heroCopy(base), hi = heroCopy({ ...base, language: 'hi' });
    expect(hi.headline.join(' ')).toMatch(DEV);
    expect(en.headline.join(' ')).not.toMatch(DEV);
  });
});

describe('1.09 share/status/card images follow the language', () => {
  it('English default is unchanged and has no Devanagari', () => {
    const r = renderAsset('status', snap, theme, ctx);
    expect(r.ok && r.asset.svg).toContain('Scan to see the page');
    expect(r.ok && DEV.test(r.asset.svg)).toBe(false);
    const explicit = renderAsset('status', snap, theme, { ...ctx, language: 'en' });
    expect(explicit).toEqual(r);
  });
  it('Hindi carries Devanagari fixed phrases on card, poster, status and welcome, with the coach name kept', () => {
    for (const k of ['card', 'poster', 'status', 'welcome'] as const) {
      const r = renderAsset(k, snap, theme, { ...ctx, language: 'hi' });
      expect(r.ok).toBe(true);
      if (r.ok) { expect(r.asset.svg).toMatch(DEV); expect(r.asset.svg).toContain('Ananya Rao'); expect(r.asset.hasQr).toBe(k !== 'welcome'); }
    }
  });
  it('an unknown language renders English', () => {
    expect(renderAsset('card', snap, theme, { ...ctx, language: 'zz' as never })).toEqual(renderAsset('card', snap, theme, ctx));
  });
  it('Hindi images still refuse a child name (guard unchanged)', () => {
    const r = renderAsset('poster', publishedSnap({ about: 'Riya is great' }), theme, { learnerTokens: ['Riya'], pageOrigin: ctx.pageOrigin, language: 'hi' });
    expect(r.ok).toBe(false);
  });
});

describe('1.09 new Hindi strings are flagged', () => {
  it('every asset.* key with a Hindi string is listed NEEDS_NATIVE_REVIEW; no contact data', () => {
    for (const k of STRING_KEYS.filter(x => x.startsWith('asset.'))) {
      expect(NEEDS_NATIVE_REVIEW).toContain(k);
      expect(tr(k, 'hi')).toMatch(DEV);
      expect(tr(k, 'hi')).not.toMatch(/\d{5,}|@|https?:/);
    }
  });
});

describe('1.09 empty timings fall back in the coach language', () => {
  it('Hindi shows the Hindi "timings to be confirmed" on card, poster and status; English keeps the English words', () => {
    for (const k of ['card', 'poster', 'status'] as const) {
      const hi = renderAsset(k, publishedSnap({ timings: [] }), theme, { ...ctx, language: 'hi' });
      const en = renderAsset(k, publishedSnap({ timings: [] }), theme, ctx);
      expect(hi.ok && hi.asset.svg).toContain(tr('asset.timingsTbc', 'hi'));
      expect(hi.ok && hi.asset.svg).not.toContain('Timings to be confirmed');
      expect(en.ok && en.asset.svg).toContain('Timings to be confirmed');
    }
  });
});
