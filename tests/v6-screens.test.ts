import { describe, expect, it } from 'vitest';
import { coachV6Enabled } from '../src/ui/v6/flag';
import { SLIDES, SLIDE_MS, slideTimes } from '../src/onboarding/welcomeSlides';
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
  it('a slide is fully shown before the next one starts, and the last ends with the loop', () => {
    SLIDES.forEach((_, i) => { const [a, b, c, d] = slideTimes(i); expect(a).toBe(i * SLIDE_MS); expect(a < b && b < c && c < d).toBe(true); expect(d).toBeLessThanOrEqual(SLIDES.length * SLIDE_MS); });
  });
});
