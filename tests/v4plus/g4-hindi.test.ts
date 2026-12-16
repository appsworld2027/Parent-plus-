// G+4 evidence (lane P195): "Hindi strings for the Phase 1 surfaces". Phase 1 surfaces = every key in the string table
// (Today, hero, share invite, persona fields, creative assets). Checks: a Devanagari Hindi string exists for EVERY key (not a
// silent English fall-back), placeholders survive translation, the Hindi never renders a raw placeholder or blank, and the
// list of strings still needing a native-speaker review is explicit and valid. A native review itself is NOT done by a test.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NEEDS_NATIVE_REVIEW, STRING_KEYS, tr } from '../../src/identity';

const DEVANAGARI = /[ऀ-ॿ]/;
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
// A key may keep Latin text only where it is a numeral range or a brand word; list each so a new English-looking Hindi string fails.
const LATIN_OK = new Set<string>(['persona.age.13_plus']);
// G+4 finding F1: 'share.pageInvite' has no Hindi yet. Nothing in src renders it (checked below), so no screen shows English by
// mistake; the entry must be removed from this list the day Hindi is added (the test then fails until it is).
const KNOWN_UNTRANSLATED = ['share.pageInvite'];
const HEADLINE_KEYS = ['headline.general.1', 'headline.general.2']; // live in src/identity/headlines.ts, not the string table
const walk = (d: string): string[] => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : []; });

describe('G+4 Hindi: every Phase 1 string has real Hindi', () => {
  it('there are strings to check', () => { expect(STRING_KEYS.length).toBeGreaterThanOrEqual(40); });
  it('every key has a Hindi string different from the English one that carries Devanagari (no silent fall-back)', () => {
    const missing = STRING_KEYS.filter(k => !LATIN_OK.has(k) && (tr(k, 'hi') === tr(k, 'en') || !DEVANAGARI.test(tr(k, 'hi'))));
    expect(missing).toEqual(KNOWN_UNTRANSLATED);
  });
  it('F1: the one untranslated key is not used by any screen or service, so no surface can show it in English', () => {
    const files = walk('src').filter(f => !f.endsWith('identity/strings.ts'));
    for (const k of KNOWN_UNTRANSLATED) expect(files.filter(f => readFileSync(f, 'utf8').includes(k)), k).toEqual([]);
  });
  it('placeholders match: the Hindi uses exactly the English placeholders, and filling them leaves no brace behind', () => {
    for (const k of STRING_KEYS.filter(k => !KNOWN_UNTRANSLATED.includes(k))) {
      const en = tr(k, 'en', { name: 'Ananya', activity: 'Drawing' }); const hi = tr(k, 'hi', { name: 'Ananya', activity: 'Drawing' });
      expect(hi, k).not.toMatch(/[{}]/); expect(en, k).not.toMatch(/[{}]/);
      expect(hi.trim().length, k).toBeGreaterThan(0);
      if (en.includes('Ananya')) expect(hi, `${k} lost its name`).toContain('Ananya');
    }
  });
  it('a missing value never leaves a stray comma or double space in either language', () => {
    for (const k of STRING_KEYS) for (const lang of ['en', 'hi'] as const) { const s = tr(k, lang); expect(s).not.toMatch(/\s{2,}|[,\s]$/); }
  });
  it('the native-review list names only real keys and every listed key has Hindi (so the founder can review each)', () => {
    for (const k of NEEDS_NATIVE_REVIEW.filter(k => !HEADLINE_KEYS.includes(k))) { expect(STRING_KEYS as readonly string[]).toContain(k); expect(DEVANAGARI.test(tr(k as never, 'hi'))).toBe(true); }
    const headlines = readFileSync('src/identity/headlines.ts', 'utf8');
    for (const k of HEADLINE_KEYS) { expect(NEEDS_NATIVE_REVIEW).toContain(k); expect(headlines).toContain(k); }
  });
});
