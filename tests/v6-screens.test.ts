import { describe, expect, it } from 'vitest';
import { coachV6Enabled } from '../src/ui/v6/flag';
import { SLIDES, SLIDE_MS, fadeStops, slideTimes } from '../src/onboarding/welcomeSlides';
import { existsSync, readFileSync } from 'node:fs';
import { PICTURES } from '../src/library';

describe('V6 screens', () => {
  it('are on by default and any unclear value turns them off', () => {
    for (const v of [undefined, null, '', ' ON ', 'true', '1']) expect(coachV6Enabled(v)).toBe(true);
    for (const v of ['off', 'false', '0', 'oof']) expect(coachV6Enabled(v)).toBe(false);
  });
  it('Welcome alternates a coach character with an app screen, each picture once (V6-R-49)', () => {
    expect(SLIDES.map(s => s.screen)).toEqual([false, true, false, true, false, true, false, true]);
    expect(new Set(SLIDES.map(s => s.picture)).size).toBe(8);
    for (const s of SLIDES) expect(PICTURES.some(p => p.id === s.picture)).toBe(true);
  });
  it('the phone app carries every Welcome picture inside it, in the library\'s current version, and needs no website', () => {
    const native = readFileSync('src/onboarding/welcomePictures.native.ts', 'utf8');
    const inside = Object.fromEntries([...native.matchAll(/'([\w/-]+)': require\('\.\.\/\.\.\/public([^']+)'\)/g)].map(m => [m[1], m[2]]));
    expect(inside).toEqual(Object.fromEntries(SLIDES.map(s => [s.picture, PICTURES.find(p => p.id === s.picture)!.files[0].path])));
    for (const f of Object.values(inside)) expect(existsSync(`public${f}`), f).toBe(true);
    expect(readFileSync('src/onboarding/Welcome.tsx', 'utf8')).not.toMatch(/https?:/);
  });
  it('a slide is fully shown before the next one starts, and the last ends with the loop', () => {
    SLIDES.forEach((_, i) => { const [a, b, c, d] = slideTimes(i); expect(a).toBe(i * SLIDE_MS); expect(a < b && b < c && c < d).toBe(true); expect(d).toBeLessThanOrEqual(SLIDES.length * SLIDE_MS); });
  });
  it('the dark part of the fade starts at the headline on every phone; at V6\'s height and above it is V6\'s own (QA-DEF-13550)', () => {
    const v6 = [[0, 0.4], [0.2, 0], [0.42, 0], [0.6, 0.86], [0.74, 1], [1, 1]];
    expect(fadeStops(812)).toEqual(v6); expect(fadeStops(932)).toEqual(v6);
    for (const h of [480, 568, 640, 667, 740, 811]) { const stops = fadeStops(h), dark = stops[3][0] * h, headline = h - 324;
      expect(Math.abs(dark - headline)).toBeLessThanOrEqual(2); expect(stops.every(([x], n) => !n || x >= stops[n - 1][0])).toBe(true); expect(stops.map(x => x[1])).toEqual(v6.map(x => x[1])); }
  });
});
